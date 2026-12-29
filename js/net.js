/* =========================================================
   환장 온라인 RPG — net.js
   Supabase Realtime(Broadcast + Presence) + REST(players/rankings/world_boss_log)
   · CDN/테이블/네트워크가 없으면 자동으로 로컬 모드(BroadcastChannel)로 폴백
   ========================================================= */
(function () {
  'use strict';
  const HJ = window.HJ;
  const CFG = HJ.CONFIG;

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.crossOrigin = 'anonymous';
      let done = false;
      s.onload = function () { if (!done) { done = true; resolve(); } };
      s.onerror = function () { if (!done) { done = true; reject(new Error('script load failed')); } };
      document.head.appendChild(s);
      setTimeout(function () { if (!done) { done = true; reject(new Error('script timeout')); } }, 5000);
    });
  }

  const Net = (HJ.Net = {
    status: 'idle',        // idle | connecting | online | local
    cloud: 'unknown',      // unknown | ok | missing | error
    online: 1,
    myId: null,
    client: null,
    channel: null,
    bc: null,
    handlers: {},
    _meMeta: null,
    _peers: new Map(),
    _timer: null,
    _connectTimer: null,
    _localTimer: null,
    _retryTimer: null,
    _bcName: CFG.channel + '-local',

    /* ---------- 초기화 ---------- */
    init: function (myId, handlers) {
      this.myId = myId;
      this.handlers = handlers || {};
      this.status = 'connecting';
      this._reportStatus();
      const self = this;
      this._connectTimer = setTimeout(function () {
        if (self.status === 'connecting') self._startLocal();
      }, 5000);
      loadScript(CFG.cdnScript)
        .then(function () {
          if (!window.supabase || !window.supabase.createClient) throw new Error('supabase missing');
          self._startRealtime();
        })
        .catch(function () { self._startLocal(); });
    },

    _startRealtime: function () {
      const self = this;
      try {
        this.client = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
          realtime: { params: { eventsPerSecond: 10 } },
        });
        const ch = this.client.channel(CFG.channel, {
          config: { broadcast: { self: false, ack: false }, presence: { key: this.myId } },
        });
        this.channel = ch;
        ['pos', 'chat', 'atk', 'skill', 'sys', 'bye'].forEach(function (ev) {
          ch.on('broadcast', { event: ev }, function (msg) {
            self._dispatch(ev, msg && msg.payload ? msg.payload : {});
          });
        });
        ch.on('presence', { event: 'sync' }, function () { self._onPresenceSync(); });
        ch.subscribe(function (st) {
          if (st === 'SUBSCRIBED') {
            if (self.status === 'local') return; // 이미 로컬 폴백
            clearTimeout(self._connectTimer);
            self.status = 'online';
            if (self._meMeta) self.track(self._meMeta);
            self._reportStatus();
          } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') {
            if (self.status === 'online') {
              // 잠시 후 재구독 시도, 실패하면 로컬로
              self.status = 'connecting';
              self._reportStatus();
              clearTimeout(self._retryTimer);
              self._retryTimer = setTimeout(function () {
                if (self.status === 'connecting') {
                  try { ch.subscribe(); } catch (e) { self._startLocal(); }
                  setTimeout(function () { if (self.status === 'connecting') self._startLocal(); }, 3500);
                }
              }, 1500);
            } else if (self.status === 'connecting') {
              self._startLocal();
            }
          }
        });
      } catch (e) {
        this._startLocal();
      }
    },

    _onPresenceSync: function () {
      if (!this.channel) return;
      let state = {};
      try { state = this.channel.presenceState() || {}; } catch (e) { state = {}; }
      const keys = Object.keys(state);
      const list = [];
      keys.forEach(function (k) {
        const arr = state[k];
        if (arr && arr[0]) list.push(arr[0]);
      });
      this.online = Math.max(1, keys.length);
      this._reportStatus();
      if (this.handlers.onPresence) this.handlers.onPresence(this.online, list);
    },

    _startLocal: function () {
      if (this.status === 'local' || this.status === 'online') return;
      this.status = 'local';
      clearTimeout(this._connectTimer);
      const self = this;
      try {
        this.bc = new BroadcastChannel(this._bcName);
        this.bc.onmessage = function (ev) {
          const d = ev.data;
          if (!d || d.from === self.myId) return;
          if (d.type === 'here' || d.type === 'bye') {
            if (d.type === 'here') {
              self._peers.set(d.from, { ts: Date.now(), meta: d.payload });
            } else {
              self._peers.delete(d.from);
            }
            self._localPresence();
            return;
          }
          self._dispatch(d.type, d.payload || {});
        };
      } catch (e) { this.bc = null; }
      this._peers = new Map();
      clearInterval(this._localTimer);
      this._localTimer = setInterval(function () { self._localTick(); }, 1500);
      this._localTick();
      this._reportStatus();
    },

    _localTick: function () {
      const now = Date.now();
      this._peers.forEach(function (v, k) { if (now - v.ts > 4500) this._peers.delete(k); }, this);
      const meta = this._meMeta || {};
      this.send('here', { i: this.myId, n: meta.name || '', j: meta.job || 'baesu', l: meta.lv || 1, g: meta.gender || 'm', s: meta.style || null, t: meta.town || 0 });
      this._localPresence();
    },

    _localPresence: function () {
      const list = [];
      this._peers.forEach(function (v, k) { if (v.meta && v.meta.i) list.push({ id: k, name: v.meta.n, job: v.meta.j, lv: v.meta.l, gender: v.meta.g, style: v.meta.s, town: v.meta.t }); });
      const me = this._meMeta || {};
      list.push({ id: this.myId, name: me.name || '', job: me.job || 'baesu', lv: me.lv || 1, gender: me.gender || 'm', style: me.style || null, town: me.town || 0 });
      this.online = list.length;
      this._reportStatus();
      if (this.handlers.onPresence) this.handlers.onPresence(this.online, list);
    },

    _reportStatus: function () {
      if (this.handlers.onStatus) this.handlers.onStatus({ status: this.status, cloud: this.cloud, online: this.online });
    },

    /* ---------- 메시지 ---------- */
    send: function (type, payload) {
      if (this.status === 'online' && this.channel) {
        try { this.channel.send({ type: 'broadcast', event: type, payload: payload }); } catch (e) { /* ignore */ }
      } else if (this.bc) {
        try { this.bc.postMessage({ type: type, payload: payload, from: this.myId }); } catch (e) { /* ignore */ }
      }
    },

    _dispatch: function (type, payload) {
      if (!payload) return;
      if (type === 'pos' && payload.i === this.myId) return;
      if (type === 'chat' && payload.i === this.myId) return;
      const h = this.handlers;
      if (type === 'pos' && h.onPos) h.onPos(payload);
      else if (type === 'chat' && h.onChat) h.onChat(payload);
      else if (type === 'atk' && h.onAtk) h.onAtk(payload);
      else if (type === 'skill' && h.onSkill) h.onSkill(payload);
      else if (type === 'sys' && h.onSys) h.onSys(payload);
      else if (type === 'bye' && h.onBye) h.onBye(payload);
    },

    /* ---------- 프레즌스 ---------- */
    track: function (meta) {
      this._meMeta = meta;
      if (this.status === 'online' && this.channel) {
        try { this.channel.track(meta); } catch (e) { /* ignore */ }
      } else if (this.status === 'local') {
        clearInterval(this._localTimer);
        const self = this;
        this._localTimer = setInterval(function () { self._localTick(); }, 1500);
        this._localTick();
      }
    },

    /* ---------- REST 저장 ---------- */
    _cloudFail: function (err) {
      const msg = (err && (err.message || err.error_description || err.details)) || '';
      const code = err && (err.code || err.status);
      if (code === '42P01' || code === 'PGRST205' || code === 404 || /does not exist|schema cache|not find the table/i.test(String(msg))) {
        this.cloud = 'missing';
      } else {
        this.cloud = 'error';
      }
      this._reportStatus();
    },

    saveCloud: function (row) {
      if (!this.client || this.cloud === 'missing') return;
      const self = this;
      const now = new Date().toISOString();
      const pRow = {
        account_key: row.account_key, nickname: row.nickname, gender: row.gender,
        job: row.job, level: row.level, exp: row.exp, coins: row.coins, kills: row.kills || 0,
        state: row.state || null, updated_at: now,
      };
      // rankings.exp 는 레벨 우선 정렬용 점수(level*100000 + exp)
      const rRow = { account_key: row.account_key, nickname: row.nickname, job: row.job, level: row.level, exp: row.level * 100000 + row.exp, updated_at: now };
      try {
        Promise.all([
          this.client.from('players').upsert(pRow, { onConflict: 'account_key' }),
          this.client.from('rankings').upsert(rRow, { onConflict: 'account_key' }),
        ]).then(function (res) {
          const err = (res[0] && res[0].error) || (res[1] && res[1].error);
          if (err) { self._cloudFail(err); return; }
          if (self.cloud !== 'ok') { self.cloud = 'ok'; self._reportStatus(); }
        }).catch(function (e) { self._cloudFail(e); });
      } catch (e) { self._cloudFail(e); }
    },

    fetchCloudPlayer: function (accountKey) {
      if (!this.client || this.cloud === 'missing') return Promise.resolve(null);
      const self = this;
      try {
        return this.client.from('players').select('*').eq('account_key', accountKey).limit(1)
          .then(function (res) {
            if (res.error) { self._cloudFail(res.error); return null; }
            return (res.data && res.data[0]) || null;
          }).catch(function (e) { self._cloudFail(e); return null; });
      } catch (e) { this._cloudFail(e); return Promise.resolve(null); }
    },

    fetchRankings: function () {
      if (!this.client || this.cloud === 'missing') return Promise.resolve(null);
      const self = this;
      try {
        return this.client.from('rankings').select('*').order('exp', { ascending: false }).order('level', { ascending: false }).limit(20)
          .then(function (res) {
            if (res.error) { self._cloudFail(res.error); return null; }
            return res.data || null;
          }).catch(function (e) { self._cloudFail(e); return null; });
      } catch (e) { this._cloudFail(e); return Promise.resolve(null); }
    },

    logBoss: function (entry) {
      if (!this.client || this.cloud === 'missing') return;
      const self = this;
      try {
        this.client.from('world_boss_log').insert({
          killer_key: entry.killer_key, killer_nick: entry.killer_nick, damage: entry.damage || 0,
        }).then(function (res) { if (res && res.error) self._cloudFail(res.error); }).catch(function () { /* ignore */ });
      } catch (e) { /* ignore */ }
    },

    disconnect: function () {
      try { this.send('bye', { i: this.myId }); } catch (e) { /* ignore */ }
      clearInterval(this._localTimer);
      clearTimeout(this._retryTimer);
      clearTimeout(this._connectTimer);
      try { if (this.channel && this.status === 'online') this.channel.untrack(); } catch (e) { /* ignore */ }
      try { if (this.bc) this.bc.close(); } catch (e) { /* ignore */ }
      this.bc = null;
    },
  });
})();
