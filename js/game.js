/* =========================================================
   환장 온라인 RPG v1.1.0 — game.js
   상태 · 저장 · 월드 · 전투 · 스킬 · 퀘스트 · 렌더 루프
   (UI · 모달 · 상점 · 낚시 · 미용실 · 버스 · 네트워크는 파일后半)
   ========================================================= */
(function () {
  'use strict';
  const HJ = window.HJ;
  const U = HJ.U;
  const CFG = HJ.CONFIG;
  const W = HJ.WORLD;
  const TAU = Math.PI * 2;
  const Art = HJ.Art;

  const $ = function (id) { return document.getElementById(id); };
  const canvas = $('game');
  const ctx = canvas.getContext('2d', { alpha: false });

  /* =========================================================
     STATE
     ========================================================= */
  const state = {
    phase: 'boot',              // boot | onboarding | play
    modal: null,                // 열린 모달 정보 (truthy면 게임 일시정지)
    t: 0,
    lastFrame: 0,
    player: null,
    monsters: [],
    pickups: [],
    fx: [],
    floats: [],
    projectiles: [],
    pending: [],
    remote: new Map(),
    npcs: [],
    townNpcs: [],
    decor: [],
    rects: [],
    circles: [],
    halls: [],
    roamer: { x: 1620, y: 1170, facing: 1, walkT: 0 },
    roamerStock: { minute: -1, offers: [] },
    bus: { x: 0, y: 0, ang: 0 },
    fishing: { state: 'idle', t: 0, wait: 0, x: 0, y: 0, bx: 0, by: 0, dur: 0, expire: 0 },
    near: null,
    talkTarget: null,
    rider: null,
    keys: {},
    joy: { active: false, dx: 0, dy: 0 },
    ptr: null,
    moveTarget: null,
    stuckT: 0,
    autoBattle: true,
    settings: { sound: true },
    camera: { x: W.cx, y: W.cy, zoom: 1.12 },
    view: { w: 0, h: 0 },
    dpr: 1,
    shake: 0,
    lastSave: 0, lastCloud: 0, lastPosSent: 0, lastHeartbeat: 0,
    cloudDirty: false,
    net: { status: 'idle', cloud: 'unknown', online: 1 },
    chatOpen: false,
    chat: [],
    chatUnread: 0,
    chatBurst: [],
    accountKey: null,
    floor: null,
    room: [],                   // 모달 등 임시 데이터
    shopTab: 'buy',
    beautyDraft: null,
    rankRows: null,
    rankLoading: false,
    fishLegendary: false,
    activeHunt: 1,              // ⛰️ 활성 산 속 사냥터 (1..25)
  };

  /* =========================================================
     SMALL HELPERS
     ========================================================= */
  function angDiff(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
  function onPier(x, y) {
    const pr = HJ.POND.pier;
    return x >= pr.x1 - 6 && x <= pr.x2 + 2 && Math.abs(y - pr.y) <= pr.hh - 6;
  }
  function inEllipse(x, y, cx, cy, rx, ry, k) {
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    return dx * dx + dy * dy <= (k || 1);
  }
  function collides(x, y, r) {
    r = r || 0;
    if (x < 70 + r || x > W.w - 70 - r || y < 130 + r || y > W.h - 70 - r) return true;
    const D = HJ.POND;
    if (inEllipse(x, y, D.x, D.y, D.rx + 8, D.ry + 6, 1) && !onPier(x, y)) {
      // 부두 가장자리 허용 (부두 위 또는 흙 둑)
      if (!(x >= D.pier.x1 - 24 && x <= D.pier.x2 && Math.abs(y - D.pier.y) <= D.pier.hh - 2)) {
        if (!inEllipse(x, y, D.x, D.y, D.rx + 26, D.ry + 16, 1) || !onPier(x, y)) {
          if (!(x >= D.pier.x1 - 24 && x <= D.pier.x2 && Math.abs(y - D.pier.y) <= D.pier.hh - 2)) return true;
        }
      }
    }
    for (let i = 0; i < state.rects.length; i++) {
      const q = state.rects[i];
      if (x > q.x1 - r && x < q.x2 + r && y > q.y1 - r && y < q.y2 + r) return true;
    }
    for (let i = 0; i < state.circles.length; i++) {
      const c = state.circles[i];
      if (Math.hypot(x - c.x, y - c.y) < c.r + r) return true;
    }
    return false;
  }

  /* =========================================================
     PLAYER DEFAULT / STATS
     ========================================================= */
  const BOARD = { x: 1786, y: 1128, r: 82 };

  function defaultPlayer() {
    return {
      id: U.uid(),
      name: '백수',
      gender: 'm',
      style: U.defaultStyle(),
      job: 'baesu',
      lv: 1,
      exp: 0,
      coins: 0,
      hp: 90, maxHp: 90, atk: 8, spd: 172, crit: 0.05, critMult: 1.7, range: 1, skillCdMax: 5, expMult: 1.1,
      x: W.cx, y: W.cy + 120, facing: 1,
      town: 0,
      quest: null,          // { hallId, n, count, kind, target, ready }
      mainQuest: { idx: 0, n: 0, ready: false, visited1: false }, // 📜 시작의 마을 이장 메인 퀘스트
      huntZone: 1,          // ⛰️ 마지막으로 입장한 산 속 사냥터 번호
      cleared: {},          // jobId -> true
      inv: {},              // itemId -> count
      caught: {},           // fishId -> count (도감)
      gear: { weapon: 0, armor: 0, rod: 0 },
      chips: 0,
      freeMakeover: true,
      flags: { bossHit: false },
      stats: { kills: 0, deaths: 0, bossKills: 0, fishCaught: 0, maxFish: 0, playTime: 0, makeovers: 0, totalSold: 0 },
      createdAt: Date.now(),
      /* --- 순간 상태 --- */
      moving: false, walkT: 0, seed: Math.random() * 10, attackCd: 0, attackT: 0, attackP: -1, skillCd: 0, skillT: 0,
      flash: 0, invuln: 0, hurtT: 0, lastHurt: -99, dead: false, respawnAt: 0,
      buffUntil: 0, expUntil: 0, spdUntil: 0,
      bubble: null,
      idleT: 0,
    };
  }

  function jobMods(p) {
    const job = HJ.JOBS[p.job] || HJ.JOBS.baesu;
    return job.mods;
  }
  function calcStats(fill) {
    const p = state.player;
    if (!p) return;
    const m = jobMods(p);
    const w = HJ.GEAR.weapon[p.gear.weapon] || HJ.GEAR.weapon[0];
    const a = HJ.GEAR.armor[p.gear.armor] || HJ.GEAR.armor[0];
    const chipAtk = (p.chips || 0) * 3;
    const prevMax = p.maxHp;
    p.maxHp = Math.round((90 + (p.lv - 1) * 20) * m.hp + a.hp);
    p.atk = Math.round((8 + (p.lv - 1) * 2.2) * m.atk + w.atk + chipAtk);
    p.spd = Math.round(172 * m.spd);
    p.crit = m.crit;
    p.critMult = m.critMult;
    p.range = m.range;
    p.expMult = m.exp;
    p.skillCdMax = (HJ.JOBS[p.job] || HJ.JOBS.baesu).skill.cd * m.cd;
    if (fill) p.hp = p.maxHp;
    else if (p.hp > p.maxHp) p.hp = p.maxHp;
    if (p.maxHp !== prevMax && fill && prevMax) p.hp = p.maxHp;
  }
  function moveSpeed() {
    const p = state.player;
    return p.spd * (state.t < p.spdUntil ? 1.6 : 1);
  }
  function buffAtkMult() { return state.t < state.player.buffUntil ? 1.3 : 1; }

  /* =========================================================
     WORLD BUILD
     ========================================================= */
  function buildColliders() {
    state.rects = [];
    state.circles = [];
    state.halls = HJ.HALLS.map(function (h) {
      const hh = h.hw * 0.5;
      state.rects.push({ x1: h.x - h.hw * 0.8, x2: h.x + h.hw * 0.8, y1: h.y - hh * 0.48, y2: h.y + hh * 0.86 });
      return h;
    });
    // 미용실
    const S = HJ.SALON, shh = S.hw * 0.5;
    state.rects.push({ x1: S.x - S.hw * 0.8, x2: S.x + S.hw * 0.8, y1: S.y - shh * 0.48, y2: S.y + shh * 0.86 });
    // 만물상 노점
    const M = HJ.MERCHANT_STALL, mhh = M.hw * 0.5;
    state.rects.push({ x1: M.x - M.hw * 0.84, x2: M.x + M.hw * 0.84, y1: M.y - mhh * 0.7, y2: M.y + mhh * 1.15 });
    // 화톳불
    state.circles.push({ x: HJ.CAMPFIRE.x, y: HJ.CAMPFIRE.y, r: 30 });
    // 게시판 · 버스 정류장
    state.circles.push({ x: BOARD.x, y: BOARD.y, r: 16 });
    state.circles.push({ x: HJ.BUS_STOP.x, y: HJ.BUS_STOP.y, r: 14 });
    // 낚시꾼 김씨는 충돌 없음
  }

  function buildDecor() {
    const D = [];
    const rnd = U.mulberry(515151);
    // 가로등 (광장 주변 4개)
    [45, 135, 225, 315].forEach(function (deg) {
      const a = deg * Math.PI / 180;
      const x = HJ.PLAZA.x + Math.cos(a) * HJ.PLAZA.rx * 1.14;
      const y = HJ.PLAZA.y + Math.sin(a) * HJ.PLAZA.ry * 1.14;
      if (!inEllipse(x, y, HJ.SALON.x, HJ.SALON.y, 150, 100, 1)) {
        D.push({ type: 'lamp', x: Math.round(x), y: Math.round(y), seed: deg });
        state.circles.push({ x: Math.round(x), y: Math.round(y), r: 11 });
      }
    });
    // 나무 (외곽 위주)
    const tryPlace = function (type, n, cond, r) {
      let placed = 0, tries = 0;
      while (placed < n && tries < 600) {
        tries++;
        const x = 150 + rnd() * (W.w - 300), y = 190 + rnd() * (W.h - 330);
        if (!cond(x, y)) continue;
        let ok = true;
        for (let i = 0; i < D.length; i++) if (Math.hypot(D[i].x - x, D[i].y - y) < 96) { ok = false; break; }
        if (!ok) continue;
        if (type === 'tree' && nearZones(x, y, 1.18)) continue;
        if (type === 'tree' && nearPaths(x, y, 52)) continue;
        D.push({ type: type, x: Math.round(x), y: Math.round(y), seed: Math.floor(rnd() * 100), s: type === 'tree' ? 0.9 + rnd() * 0.35 : 1 });
        if (r > 0) state.circles.push({ x: Math.round(x), y: Math.round(y), r: r });
        placed++;
      }
    };
    tryPlace('tree', 26, function (x, y) {
      if (inEllipse(x, y, HJ.PLAZA.x, HJ.PLAZA.y, HJ.PLAZA.rx + 20, HJ.PLAZA.ry + 10, 1.5)) return false;
      if (collides(x, y, 26)) return false;
      // 외곽이거나 사냥터/길 사이 여백
      return true;
    }, 13);
    tryPlace('bush', 18, function (x, y) {
      return inEllipse(x, y, HJ.PLAZA.x, HJ.PLAZA.y, HJ.PLAZA.rx, HJ.PLAZA.ry, 1.55) && !inEllipse(x, y, HJ.PLAZA.x, HJ.PLAZA.y, HJ.PLAZA.rx, HJ.PLAZA.ry, 1.08) && !collides(x, y, 22) && !nearPaths(x, y, 34);
    }, 0);
    tryPlace('rock', 14, function (x, y) { return !collides(x, y, 18); }, 14);
    // 연못 갈대
    const PD = HJ.POND;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + 0.3;
      const rx = PD.rx + 34, ry = PD.ry + 22;
      D.push({ type: 'reed', x: Math.round(PD.x + Math.cos(a) * rx), y: Math.round(PD.y + Math.sin(a) * ry), seed: i });
    }
    // 안내판들
    D.push({ type: 'sign', x: 1470, y: 1402, text: '⛰️ 사냥터 25', bg: '#0c4a6e', arrow: true });
    D.push({ type: 'sign', x: 2420, y: 1352, text: '고블린 골목', bg: '#4c1d95', arrow: true });
    D.push({ type: 'sign', x: 1716, y: 1592, text: '환장 보스 아레나', bg: '#7c2d12', arrow: true });
    D.push({ type: 'sign', x: 2886, y: 1478, text: '환장 낚시터', bg: '#0c4a6e', arrow: true });
    // 게시판
    D.push({ type: 'board', x: BOARD.x, y: BOARD.y });
    state.decor = D;
  }

  /* 길 중심선 (나무 배치 회피용) */
  const PATH_LINES = (function () {
    const lines = [];
    const cx = W.cx, cy = W.cy;
    HJ.HALLS.forEach(function (h) { lines.push([cx, cy, U.lerp(cx, h.x, 0.55), U.lerp(cy, h.y + h.hw * 0.5, 0.55)]); lines.push([U.lerp(cx, h.x, 0.55), U.lerp(cy, h.y + h.hw * 0.5, 0.55), h.x, h.y + h.hw * 0.5 + 22]); });
    lines.push([1690, 1080, 1560, 1300]); lines.push([1560, 1300, 1470, 1420]); lines.push([1470, 1420, 1470, 1540]);
    lines.push([2110, 1080, 2300, 1250]); lines.push([2300, 1250, 2420, 1400]); lines.push([2420, 1400, 2420, 1500]);
    lines.push([1730, 1150, 1670, 1300]); lines.push([1670, 1300, 1700, 1480]); lines.push([1700, 1480, 1810, 1590]); lines.push([1810, 1590, 1900, 1650]);
    lines.push([2420, 1510, 2700, 1570]); lines.push([2700, 1570, 2900, 1600]); lines.push([2900, 1600, 2930, 1600]);
    return lines;
  })();
  function nearPaths(x, y, d) {
    for (let i = 0; i < PATH_LINES.length; i++) {
      const s = PATH_LINES[i];
      const dx = s[2] - s[0], dy = s[3] - s[1];
      const len2 = dx * dx + dy * dy || 1;
      const tt = U.clamp(((x - s[0]) * dx + (y - s[1]) * dy) / len2, 0, 1);
      if (Math.hypot(x - (s[0] + dx * tt), y - (s[1] + dy * tt)) < d) return true;
    }
    return false;
  }
  function nearZones(x, y, k) {
    let hit = false;
    Object.keys(HJ.ZONES).forEach(function (id) {
      const z = HJ.ZONES[id];
      if (inEllipse(x, y, z.x, z.y, z.rx + 30, z.ry + 20, k || 1)) hit = true;
    });
    return hit;
  }

  function makeMonster(kind, x, y, hx, hy, extra, defOverride) {
    const def = defOverride || HJ.MONSTERS[kind];
    const m = {
      id: 'm' + (state.monsters.length + 1) + '_' + Math.random().toString(36).slice(2, 6),
      kind: kind, def: def,
      x: x, y: y, hx: hx, hy: hy, wx: x, wy: y, wt: U.rand(1, 4),
      hp: def.hp, maxHp: def.hp, state: 'idle', windupT: 0, atkCd: 0, summonCd: 8, jumpCd: 4,
      flash: 0, stun: 0, kx: 0, ky: 0, walkT: 0, moving: false, dead: false, respawnAt: 0,
      seed: Math.floor(Math.random() * 1000), minion: false, leap: null,
    };
    if (extra) Object.assign(m, extra);
    if (def.boss) { m.maxHp = 1500 + 250 * Math.max(0, state.net.online - 1); m.hp = m.maxHp; }
    return m;
  }

  function buildMonsters() {
    state.monsters = [];
    const rnd = U.mulberry(77123);
    HJ.SPAWNS.forEach(function (sp) {
      const z = HJ.ZONES[sp.zone];
      let placed = 0, tries = 0;
      while (placed < sp.n && tries < 400) {
        tries++;
        const a = rnd() * TAU, d = Math.sqrt(rnd()) * 0.84;
        const x = z.x + Math.cos(a) * z.rx * d, y = z.y + Math.sin(a) * z.ry * d;
        if (collides(x, y, 14)) continue;
        if (sp.kind === 'bugslime' && sp.zone === 'slime' && placed > 1) { /* allow */ }
        state.monsters.push(makeMonster(sp.kind, x, y, x, y));
        placed++;
      }
    });
    const ar = HJ.ZONES.arena;
    const boss = makeMonster('boss', ar.x, ar.y - 6, ar.x, ar.y - 6);
    state.monsters.push(boss);
    spawnHuntMonsters();
  }

  /* ⛰️ 활성 산 속 사냥터 몬스터 12마리 새로 스폰 (이름·레벨·HP·ATK·EXP·코인 전부 스케일) */
  function spawnHuntMonsters() {
    const p = state.player;
    const hz = HJ.huntZoneOf(state.activeHunt);
    const tz = HJ.ZONES.slime;
    state.monsters = state.monsters.filter(function (m) { return !m.hunt; });
    const def = HJ.huntDef(hz);
    const rnd = U.mulberry(77123 + hz.id * 131);
    let placed = 0, tries = 0;
    while (placed < 12 && tries < 400) {
      tries++;
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * 0.82;
      const x = tz.x + Math.cos(a) * tz.rx * d, y = tz.y + Math.sin(a) * tz.ry * d;
      if (collides(x, y, 14)) continue;
      if (p && Math.hypot(x - p.x, y - p.y) < 64) continue;
      const kind = hz.id % 3 === 1 ? 'slime' : hz.id % 3 === 2 ? 'bugslime' : 'goblin';
      const m = makeMonster(kind, x, y, x, y, { hunt: true, huntZone: hz.id }, def);
      m.hunt = true; m.huntZone = hz.id; m.huntName = hz.mob;
      state.monsters.push(m);
      placed++;
    }
    return placed;
  }

  /* =========================================================
     SAVE / LOAD (localStorage · account_key 기반)
     ========================================================= */
  function serializePlayer() {
    const p = state.player;
    return {
      v: 1, name: p.name, gender: p.gender, style: p.style, job: p.job, lv: p.lv, exp: p.exp, coins: p.coins,
      hp: Math.round(p.hp),
      x: Math.round(p.x), y: Math.round(p.y), facing: p.facing, town: p.town,
      quest: p.quest, mainQuest: p.mainQuest, huntZone: p.huntZone || 1, cleared: p.cleared, inv: p.inv, caught: p.caught, gear: p.gear, chips: p.chips,
      freeMakeover: p.freeMakeover, flags: p.flags, stats: p.stats, createdAt: p.createdAt,
      savedAt: Date.now(),
    };
  }
  function applySave(d) {
    const p = defaultPlayer();
    if (!d || typeof d !== 'object') return p;
    p.name = String(d.name || '백수').slice(0, 12);
    p.gender = d.gender === 'f' ? 'f' : 'm';
    p.style = U.normStyle(d.style);
    p.job = HJ.JOBS[d.job] ? d.job : 'baesu';
    p.lv = U.clamp(Math.floor(d.lv || 1), 1, HJ.MAX_LEVEL);
    p.exp = Math.max(0, Math.floor(d.exp || 0));
    p.coins = Math.max(0, Math.floor(d.coins || 0));
    p.town = U.clamp(Math.floor(d.town || 0), 0, HJ.CLUSTERS.length - 1);
    p.x = Number.isFinite(d.x) ? d.x : W.cx;
    p.y = Number.isFinite(d.y) ? d.y : W.cy + 120;
    p.facing = d.facing < 0 ? -1 : 1;
    p.quest = d.quest && typeof d.quest === 'object' && d.quest.hallId ? d.quest : null;
    const dmq = d.mainQuest && typeof d.mainQuest === 'object' ? d.mainQuest : {};
    p.mainQuest = { idx: U.clamp(Math.floor(dmq.idx || 0), 0, HJ.MAIN_QUESTS.length - 1), n: Math.max(0, Math.floor(dmq.n || 0)), ready: !!dmq.ready, visited1: !!dmq.visited1 };
    p.huntZone = U.clamp(Math.floor(d.huntZone || 1), 1, HJ.HUNT_ZONES.length);
    p.cleared = d.cleared && typeof d.cleared === 'object' ? d.cleared : {};
    p.inv = d.inv && typeof d.inv === 'object' ? d.inv : {};
    p.caught = d.caught && typeof d.caught === 'object' ? d.caught : {};
    p.gear = { weapon: 0, armor: 0, rod: 0 };
    if (d.gear && typeof d.gear === 'object') {
      p.gear.weapon = U.clamp(Math.floor(d.gear.weapon || 0), 0, HJ.GEAR.weapon.length - 1);
      p.gear.armor = U.clamp(Math.floor(d.gear.armor || 0), 0, HJ.GEAR.armor.length - 1);
      p.gear.rod = U.clamp(Math.floor(d.gear.rod || 0), 0, HJ.GEAR.rod.length - 1);
    }
    p.chips = U.clamp(Math.floor(d.chips || 0), 0, 10);
    p.freeMakeover = d.freeMakeover !== false;
    p.flags = Object.assign({ bossHit: false }, d.flags || {});
    p.stats = Object.assign(p.stats, d.stats || {});
    p.createdAt = d.createdAt || Date.now();
    p.hp = Number.isFinite(d.hp) ? d.hp : p.maxHp;
    if (p.x < 0 || p.x > W.w || p.y < 0 || p.y > W.h || collides(p.x, p.y, 14)) { p.x = W.cx; p.y = W.cy + 120; }
    return p;
  }
  function setPlayer(p) {
    // 최신 meta 병합 후 stats 재계산
    const fresh = defaultPlayer();
    Object.keys(p).forEach(function (k) { fresh[k] = p[k]; });
    state.player = fresh;
    calcStats(false);
    if (!Number.isFinite(fresh.hp) || fresh.hp <= 0) fresh.hp = fresh.maxHp;
    state.camera.x = fresh.x; state.camera.y = fresh.y - 20;
  }

  /* =========================================================
     WORLD INIT (state.player 확정 후)
     ========================================================= */
  function initWorldForPlayer() {
    const p = state.player;
    state.townNpcs = HJ.buildTownNpcs(p.town, function (x, y) { return !collides(x, y, 20) && !onPier(x, y); });
    state.roamer = Object.assign({ walkT: 0 }, roamerPosAt());
    state.pickups = [];
    state.fx = [];
    state.floats = [];
    state.projectiles = [];
    state.pending = [];
    state.remote.clear();
    state.fishing.state = 'idle';
    state.talkTarget = null;
    state.moveTarget = null;
    state.activeHunt = U.clamp(Math.floor(p.huntZone || 1), 1, HJ.HUNT_ZONES.length);
    spawnHuntMonsters();
    calcStats(false);
  }

  /* =========================================================
     EFFECTS / FLOATS
     ========================================================= */
  function addFloat(x, y, text, color, size, dur) {
    if (state.floats.length > 46) state.floats.shift();
    state.floats.push({ x: x, y: y, text: String(text), color: color || '#ffffff', size: size || 15, t: 0, dur: dur || 0.85, vy: -52 });
  }
  function addFx(e) {
    if (state.fx.length > 140) state.fx.splice(0, 20);
    e.t = 0;
    if (!e.dur) e.dur = 0.3;
    state.fx.push(e);
    return e;
  }
  function burst(x, y, n, color, spd) {
    spd = spd || 130;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = spd * (0.35 + Math.random() * 0.9);
      addFx({ type: 'part', layer: 'air', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, size: 3 + Math.random() * 4, color: color, dur: 0.32 + Math.random() * 0.3 });
    }
  }
  function schedule(delay, fn) {
    state.pending.push({ at: state.t + delay, fn: fn });
  }
  function addShake(v) { state.shake = Math.min(14, Math.max(state.shake, v)); }

  /* =========================================================
     COMBAT — MONSTERS
     ========================================================= */
  function aliveMonsters() {
    const out = [];
    for (let i = 0; i < state.monsters.length; i++) if (!state.monsters[i].dead) out.push(state.monsters[i]);
    return out;
  }
  function nearestMonster(x, y, r) {
    let best = null, bd = r;
    for (let i = 0; i < state.monsters.length; i++) {
      const m = state.monsters[i];
      if (m.dead) continue;
      const d = Math.hypot(m.x - x, (m.y - m.def.radius * 0.5) - (y - 6)) - m.def.radius * 0.35;
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  }
  function nearestMonsters(x, y, r, n) {
    const arr = [];
    for (let i = 0; i < state.monsters.length; i++) {
      const m = state.monsters[i];
      if (m.dead) continue;
      const d = Math.hypot(m.x - x, m.y - y) - m.def.radius * 0.5;
      if (d < r) arr.push({ m: m, d: d });
    }
    arr.sort(function (a, b) { return a.d - b.d; });
    return arr.slice(0, n).map(function (o) { return o.m; });
  }

  function damageMonster(m, dmg, opts) {
    if (!m || m.dead) return;
    opts = opts || {};
    dmg = Math.max(1, Math.round(dmg));
    m.hp -= dmg;
    m.flash = 0.14;
    if (m.def.boss) {
      const p = state.player;
      if (!p.flags.bossHit) { p.flags.bossHit = true; onBossHit(); }
    }
    if (opts.kb) {
      const p = state.player;
      const ox = opts.fromX != null ? opts.fromX : p.x, oy = opts.fromY != null ? opts.fromY : p.y;
      const ang = Math.atan2(m.y - oy, m.x - ox);
      const k = Math.min(230, opts.kb);
      m.kx += Math.cos(ang) * k; m.ky += Math.sin(ang) * k * 0.6;
    }
    if (opts.stun) m.stun = Math.max(m.stun, opts.stun);
    addFloat(m.x + U.rand(-10, 10), m.y - m.def.radius * 1.5 - 28, (opts.crit ? '💥' : '') + dmg, opts.crit ? '#fde047' : '#ffffff', opts.crit ? 20 : 15);
    addFx({ type: 'hit', layer: 'air', x: m.x, y: m.y - m.def.radius * 0.8, ang: Math.random() * TAU, color: opts.color || '#fde047', dur: 0.2 });
    if (m.hp <= 0) killMonster(m);
  }

  function killMonster(m) {
    if (m.dead) return;
    const p = state.player;
    const def = m.def;
    m.dead = true; m.hp = 0; m.state = 'idle'; m.stun = 0; m.kx = 0; m.ky = 0; m.leap = null;
    m.respawnAt = m.minion ? 1e9 : state.t + def.respawn;
    p.stats.kills++;
    if (def.boss) p.stats.bossKills++;
    // 경험치 · 코인
    addExp(def.exp);
    addCoins(def.coins);
    addFloat(m.x, m.y - def.radius * 1.6 - 44, '+' + Math.max(1, Math.round(def.exp * p.expMult * (state.t < p.expUntil ? 2 : 1))) + ' EXP', '#7dd3fc', 13);
    if (def.boss) {
      addFloat(m.x, m.y - 120, '+' + def.coins + ' 🪙', '#fde047', 18);
    }
    // 드롭
    spawnDrops(m);
    burst(m.x, m.y - 18, def.boss ? 34 : 10, m.kind === 'goblin' ? '#c4b5fd' : m.kind === 'bugslime' ? '#67e8f9' : '#86efac', def.boss ? 260 : 130);
    // 이펙트
    if (def.boss) {
      addFx({ type: 'boom', layer: 'ground', x: m.x, y: m.y, r: 210, dur: 0.5, fill: 'rgba(251,146,60,0.5)', color: 'rgba(254,240,138,0.85)' });
      addFx({ type: 'ring', layer: 'ground', x: m.x, y: m.y, r0: 40, r1: 250, dur: 0.6, color: '#fde047', lw: 8 });
      addShake(10);
      HJ.Audio.play('boom');
      onBossDefeated(m);
    } else {
      HJ.Audio.play('die');
    }
    onMonsterKilled(m);
    progressMainQuest(m);
    state.cloudDirty = true;
  }

  function addCoins(n) {
    const p = state.player;
    p.coins += n;
    state.cloudDirty = true;
  }

  function spawnDrops(m) {
    const p = state.player;
    const def = m.def;
    const drops = [];
    if (m.kind === 'slime') { if (Math.random() < 0.6) drops.push('jelly'); }
    else if (m.kind === 'goblin') { if (Math.random() < 0.6) drops.push('potshard'); }
    else if (m.kind === 'bugslime') { if (Math.random() < 0.6) drops.push('bugshard'); }
    else if (def.boss) { drops.push('jelly', 'potshard', 'bugshard', 'ember', 'crispy'); }
    // 활성 수집 퀘스트 아이템
    const q = p.quest;
    if (q && q.kind === 'collect') {
      let chance = 0.45;
      if (def.boss) chance = 1;
      if (Math.random() < chance || q.pity >= 2) { drops.push(q.target); q.pity = 0; }
      else q.pity = (q.pity || 0) + 1;
    }
    const cnt = def.boss ? drops.length : (drops.length ? 1 : 0);
    for (let i = 0; i < cnt; i++) spawnPickup(drops[i], m.x, m.y - 10);
  }

  function spawnPickup(kind, x, y) {
    const a = Math.random() * TAU, s = 30 + Math.random() * 70;
    state.pickups.push({
      id: 'pk' + Math.random().toString(36).slice(2, 8),
      kind: kind, x: x, y: y, z: 18, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6, vz: 120 + Math.random() * 60,
      seed: Math.random() * 10, t: 0, magnet: false, life: 60,
    });
    if (state.pickups.length > 80) state.pickups.shift();
  }

  function collectPickup(pk) {
    const p = state.player;
    if (pk.kind === 'coin') { addCoins(1); }
    else if (pk.kind === 'exp') { addExp(2); }
    else {
      p.inv[pk.kind] = (p.inv[pk.kind] || 0) + 1;
      const meta = HJ.getItemMeta(pk.kind);
      addFloat(p.x, p.y - 66, '+ ' + (meta ? meta.name : pk.kind), '#fde68a', 14);
      const q = p.quest;
      if (q && q.kind === 'collect' && q.target === pk.kind) {
        q.n = Math.min(q.count, q.n + 1);
        checkQuestDone();
      }
    }
    HJ.Audio.play('pickup');
    state.cloudDirty = true;
  }

  function updatePickups(dt) {
    const p = state.player;
    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const pk = state.pickups[i];
      pk.t += dt; pk.life -= dt;
      const dx = p.x - pk.x, dy = p.y - 10 - pk.y;
      const d = Math.hypot(dx, dy);
      if (pk.life <= 0) { state.pickups.splice(i, 1); continue; }
      if (pk.z > 0 || pk.vz > 0) {
        pk.x += pk.vx * dt; pk.y += pk.vy * dt; pk.vx *= 0.92; pk.vy *= 0.92;
        pk.z += pk.vz * dt; pk.vz -= 480 * dt;
        if (pk.z <= 0) { pk.z = 0; if (Math.abs(pk.vz) > 60) pk.vz = -pk.vz * 0.38; else pk.vz = 0; }
      } else if (!p.dead && d < 150) {
        pk.magnet = true;
      }
      if (pk.magnet && !p.dead) {
        const sp = 420 * dt;
        if (d < 26) { collectPickup(pk); state.pickups.splice(i, 1); continue; }
        pk.x += dx / d * sp; pk.y += dy / d * sp;
      }
    }
  }

  /* ---------- 몬스터 AI ---------- */
  function moveMonster(m, dx, dy, hx, hy, leash) {
    const nx = m.x + dx, ny = m.y + dy;
    if (leash && Math.hypot(nx - hx, ny - hy) > leash) return;
    if (m.def.boss) {
      m.x = nx; m.y = ny;
      return;
    }
    if (!collides(nx, m.y, m.def.radius * 0.6)) m.x = nx;
    if (!collides(m.x, ny, m.def.radius * 0.6)) m.y = ny;
  }

  function updateMonsters(dt) {
    const p = state.player;
    for (let i = 0; i < state.monsters.length; i++) {
      const m = state.monsters[i];
      if (m.dead) {
        if (state.t >= m.respawnAt) reviveMonster(m);
        continue;
      }
      if (m.flash > 0) m.flash -= dt;
      if (m.stun > 0) m.stun -= dt;
      // 넉백
      if (Math.abs(m.kx) > 2 || Math.abs(m.ky) > 2) {
        moveMonster(m, m.kx * dt, m.ky * dt, m.hx, m.hy, m.def.boss ? 520 : 320);
        const decay = Math.pow(0.0004, dt);
        m.kx *= decay; m.ky *= decay;
      }
      if (m.stun > 0) continue;
      m.atkCd -= dt;
      if (m.def.boss) { updateBoss(m, dt); continue; }
      const dx = p.x - m.x, dy = p.y - m.y;
      const d = Math.hypot(dx, dy);
      if (m.state === 'windup') {
        m.windupT -= dt;
        if (m.windupT <= 0) {
          m.state = 'idle';
          if (!p.dead && Math.hypot(p.x - m.x, p.y - m.y) < m.def.range + 26) hitPlayer(m.def.atk, m);
          m.atkCd = 1.25;
        }
        continue;
      }
      const chase = !p.dead && d < m.def.aggro && !state.rider;
      if (chase) {
        if (d > m.def.range * 0.72) {
          const sp = m.def.speed;
          moveMonster(m, dx / d * sp * dt, dy / d * sp * dt, m.hx, m.hy, m.minion ? 520 : 300);
          m.moving = true; m.walkT += dt;
        } else { m.moving = false; }
        if (d < m.def.range + m.def.radius * 0.35 && m.atkCd <= 0) { m.state = 'windup'; m.windupT = 0.36; }
      } else {
        m.wt -= dt;
        if (m.wt <= 0) {
          m.wt = U.rand(2.2, 4.6);
          const a = Math.random() * TAU, r = Math.random() * 86;
          m.wx = m.hx + Math.cos(a) * r; m.wy = m.hy + Math.sin(a) * r * 0.55;
        }
        const wx = m.wx - m.x, wy = m.wy - m.y, wd = Math.hypot(wx, wy);
        if (wd > 6) {
          moveMonster(m, wx / wd * m.def.speed * 0.45 * dt, wy / wd * m.def.speed * 0.45 * dt, m.hx, m.hy, 320);
          m.moving = true; m.walkT += dt;
        } else m.moving = false;
      }
    }
  }

  function reviveMonster(m) {
    m.dead = false; m.hp = m.maxHp; m.x = m.hx; m.y = m.hy; m.state = 'idle'; m.atkCd = 0.8; m.flash = 0; m.stun = 0; m.kx = m.ky = 0;
    if (m.def.boss) {
      m.maxHp = 1500 + 250 * Math.max(0, state.net.online - 1); m.hp = m.maxHp;
      m.summonCd = 8; m.jumpCd = 4; m.atkCd = 2.5;
      // 미니언 정리
      state.monsters = state.monsters.filter(function (x) { return !x.minion; });
    }
  }

  function spawnMinion(boss) {
    const a = Math.random() * TAU;
    const x = boss.x + Math.cos(a) * 110, y = boss.y + Math.sin(a) * 56;
    const m = makeMonster('slime', x, y, boss.hx, boss.hy, { minion: true });
    m.wt = 2;
    state.monsters.push(m);
    addFx({ type: 'ring', layer: 'ground', x: x, y: y, r0: 8, r1: 46, dur: 0.35, color: '#86efac', lw: 4 });
  }

  function updateBoss(m, dt) {
    const p = state.player;
    // 도약 이동 처리
    if (m.leap) {
      const L = m.leap; L.t += dt;
      const k = U.clamp(L.t / L.dur, 0, 1);
      m.x = U.lerp(L.sx, L.tx, k); m.y = U.lerp(L.sy, L.ty, k);
      if (k >= 1) { m.leap = null; m.state = 'idle'; }
      return;
    }
    m.summonCd -= dt; m.jumpCd -= dt;
    if (m.state === 'windup') { return; }
    const dx = p.x - m.x, dy = p.y - m.y; const d = Math.hypot(dx, dy);
    const engaged = !p.dead && d < 430 && !state.rider;
    if (!engaged) {
      const hx = m.hx - m.x, hy = m.hy - m.y, hd = Math.hypot(hx, hy);
      if (hd > 10) moveMonster(m, hx / hd * 42 * dt, hy / hd * 42 * dt, m.hx, m.hy, 520);
      m.moving = hd > 10;
      return;
    }
    if (d > 120) {
      moveMonster(m, dx / d * m.def.speed * dt, dy / d * m.def.speed * dt, m.hx, m.hy, 520);
      m.moving = true; m.walkT += dt;
    } else m.moving = false;
    if (m.atkCd <= 0 && d < 205) {
      // 내려찍기
      m.atkCd = 3.6; m.state = 'windup'; m.windupT = 0.85;
      const tx = m.x, ty = m.y, r = 155;
      addFx({ type: 'ring', layer: 'ground', x: tx, y: ty, r0: r, r1: r, dur: 0.85, color: '#ef4444', alpha: 0.95, lw: 5 });
      addFx({ type: 'ring', layer: 'ground', x: tx, y: ty, r0: 20, r1: r, dur: 0.85, color: 'rgba(239,68,68,0.5)', lw: 3 });
      schedule(0.85, function () {
        m.state = 'idle';
        addFx({ type: 'boom', layer: 'ground', x: tx, y: ty, r: r * 1.2, dur: 0.36 });
        HJ.Audio.play('boom'); addShake(8);
        if (!p.dead && Math.hypot(p.x - tx, p.y - ty) < r) hitPlayer(m.def.atk, m);
      });
    } else if (m.jumpCd <= 0 && d >= 205) {
      m.jumpCd = 6.5;
      const tx = p.x, ty = p.y, r = 108;
      addFx({ type: 'ring', layer: 'ground', x: tx, y: ty, r0: r, r1: r, dur: 0.75, color: '#fb923c', alpha: 0.95, lw: 5 });
      m.state = 'windup'; m.windupT = 0.75;
      m.leap = { sx: m.x, sy: m.y, tx: tx, ty: ty, t: 0, dur: 0.75 };
      schedule(0.75, function () {
        addFx({ type: 'boom', layer: 'ground', x: tx, y: ty, r: r * 1.3, dur: 0.34 });
        HJ.Audio.play('boom'); addShake(7);
        if (!p.dead && Math.hypot(p.x - tx, p.y - ty) < r) hitPlayer(m.def.atk - 4, m);
      });
    }
    if (m.summonCd <= 0) {
      m.summonCd = 15;
      const adds = state.monsters.filter(function (x) { return x.minion && !x.dead; }).length;
      if (adds < 3) {
        spawnMinion(m); spawnMinion(m);
        addFloat(m.x, m.y - 120, '슬라임 소환!', '#fdba74', 17);
        HJ.Audio.play('cast');
      }
    }
  }

  /* ---------- 플레이어 피격 ---------- */
  function hitPlayer(dmg, src) {
    const p = state.player;
    if (p.dead || state.t < p.invuln || state.rider) return;
    const armor = p.gear.armor || 0;
    const reduced = Math.max(1, Math.round(dmg * (1 - armor * 0.05)));
    p.hp -= reduced;
    p.invuln = state.t + 0.45;
    p.hurtT = 0.28;
    p.lastHurt = state.t;
    addShake(4);
    addFloat(p.x, p.y - 68, '-' + reduced, '#f87171', 17);
    HJ.Audio.play('hurt');
    if (src) {
      const ang = Math.atan2(p.y - src.y, p.x - src.x);
      if (!collides(p.x + Math.cos(ang) * 14, p.y, 12)) p.x += Math.cos(ang) * 14;
      if (!collides(p.x, p.y + Math.sin(ang) * 8, 12)) p.y += Math.sin(ang) * 8;
    }
    if (p.hp <= 0) playerDie();
  }

  function playerDie() {
    const p = state.player;
    p.hp = 0; p.dead = true; p.respawnAt = state.t + 2.4;
    p.stats.deaths++;
    cancelFishing(true);
    HJ.Audio.play('die');
    banner('💀 기절!', '<small>잠시 후 환장 광장에서 다시 일어납니다...</small>', 'red');
    state.cloudDirty = true;
  }

  function respawnPlayer() {
    const p = state.player;
    p.dead = false; p.hp = p.maxHp; p.x = W.cx; p.y = W.cy + 125; p.invuln = state.t + 1.0;
    addFx({ type: 'pillar', layer: 'air', x: p.x, y: p.y, color: 'rgba(125,211,252,0.8)', dur: 0.7 });
    toast('환장 광장에서 다시 일어났다!', 'good');
  }

  /* =========================================================
     PLAYER ATTACK · SKILLS
     ========================================================= */
  function attackAngle() {
    const p = state.player;
    const m = nearestMonster(p.x, p.y, 300 * p.range);
    if (m) {
      p.facing = m.x < p.x ? -1 : 1;
      return Math.atan2((m.y - m.def.radius * 0.4) - (p.y - 10), m.x - p.x);
    }
    return p.facing > 0 ? 0 : Math.PI;
  }

  function playerAttack() {
    const p = state.player;
    if (!p || p.dead || p.attackCd > 0 || state.rider) return;
    const ang = attackAngle();
    p.attackDir = ang;
    p.attackCd = 0.5;
    p.attackT = 0.22;
    HJ.Audio.play('swing');
    const job = HJ.JOBS[p.job] || HJ.JOBS.baesu;
    addFx({ type: 'slash', layer: 'air', x: p.x, y: p.y - 6, ang: ang, r: 66 * p.range, spread: 1.15, color: job.color, lw: 11, dur: 0.2 });
    sendNet('atk', { i: state.sessionId, x: Math.round(p.x), y: Math.round(p.y), f: p.facing, j: p.job, a: ang });
    schedule(0.05, function () { doPlayerHit(ang, 84 * p.range, 1.3, 1.0, { kb: 34 }); });
  }

  function doPlayerHit(ang, range, halfArc, dmgMult, opts) {
    opts = opts || {};
    const p = state.player;
    const base = p.atk * buffAtkMult() * dmgMult;
    let hits = 0;
    for (let i = 0; i < state.monsters.length; i++) {
      const m = state.monsters[i];
      if (m.dead) continue;
      const dx = m.x - p.x, dy = (m.y - 14) - (p.y - 10);
      const d = Math.hypot(dx, dy);
      if (d > range + m.def.radius * 0.6) continue;
      const da = Math.abs(angDiff(Math.atan2(dy, dx), ang));
      if (d > 30 && da > halfArc) continue;
      const crit = Math.random() < p.crit;
      const dmg = base * U.rand(0.92, 1.08) * (crit ? p.critMult : 1);
      damageMonster(m, dmg, { crit: crit, kb: opts.kb, stun: opts.stun, fromX: p.x, fromY: p.y, color: opts.color });
      hits++;
    }
    if (hits > 0) { HJ.Audio.play('hit'); addShake(2.5); }
    return hits;
  }

  function aoeHit(x, y, r, dmgMult, opts) {
    opts = opts || {};
    const p = state.player;
    const base = p.atk * buffAtkMult() * dmgMult;
    let hits = 0;
    for (let i = 0; i < state.monsters.length; i++) {
      const m = state.monsters[i];
      if (m.dead) continue;
      if (Math.hypot(m.x - x, (m.y - m.def.radius * 0.4) - y) > r + m.def.radius * 0.5) continue;
      const crit = Math.random() < p.crit;
      damageMonster(m, base * U.rand(0.94, 1.06) * (crit ? p.critMult : 1), { crit: crit, kb: opts.kb, stun: opts.stun, fromX: opts.fromX != null ? opts.fromX : x, fromY: opts.fromY != null ? opts.fromY : y, color: opts.color });
      hits++;
    }
    if (hits > 0) addShake(opts.shake || 3);
    return hits;
  }

  function castSkill() {
    const p = state.player;
    if (!p || p.dead || state.rider) return;
    if (p.skillCd > 0) {
      HJ.Audio.play('error');
      return;
    }
    const job = HJ.JOBS[p.job] || HJ.JOBS.baesu;
    const id = job.skill.id;
    const rm = p.range;
    p.skillCd = p.skillCdMax;
    p.skillT = 0.35;
    HJ.Audio.play('skill');
    sendNet('skill', { i: state.sessionId, j: p.job, x: Math.round(p.x), y: Math.round(p.y), f: p.facing });
    const ang = attackAngle();
    p.attackT = 0.22;
    switch (id) {
      case 'punch': {
        for (let k = 0; k < 3; k++) {
          schedule(k * 0.1, function () {
            addFx({ type: 'slash', layer: 'air', x: p.x, y: p.y - 6, ang: ang + (k - 1) * 0.18, r: 62 * rm, spread: 1.0, color: '#fef3c7', lw: 12, dur: 0.18 });
            doPlayerHit(ang + (k - 1) * 0.15, 96 * rm, 1.35, 0.75, { kb: 20 });
          });
        }
        break;
      }
      case 'slash3': {
        for (let k = 0; k < 3; k++) {
          schedule(k * 0.11, function () {
            addFx({ type: 'slash', layer: 'air', x: p.x, y: p.y - 6, ang: ang, r: (90 + k * 26) * rm, spread: 0.72, color: k === 2 ? '#ffffff' : '#ff6b6b', lw: 15, dur: 0.2 });
            doPlayerHit(ang, (140 + k * 14) * rm, 0.78, 1.1, { kb: 46 });
          });
        }
        break;
      }
      case 'deadlift': {
        schedule(0.08, function () {
          addFx({ type: 'ring', layer: 'ground', x: p.x, y: p.y, r0: 20, r1: 165 * rm, dur: 0.42, color: '#fb923c', lw: 9 });
          addFx({ type: 'boom', layer: 'ground', x: p.x, y: p.y, r: 120 * rm, dur: 0.36, fill: 'rgba(251,146,60,0.4)' });
          aoeHit(p.x, p.y, 158 * rm, 2.4, { kb: 170, stun: 0.6, shake: 8 });
          HJ.Audio.play('boom');
        });
        break;
      }
      case 'fireball5': {
        for (let k = 0; k < 5; k++) {
          const a = ang + (k - 2) * 0.24;
          state.projectiles.push({ kind: 'fireball', x: p.x + Math.cos(a) * 20, y: p.y - 26, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560 * 0.85, r: 24, life: 0.62, t: 0, ang: a, mult: 1.2, color: '#fb923c' });
        }
        HJ.Audio.play('cast');
        break;
      }
      case 'pot3': {
        const tgt = nearestMonster(p.x, p.y, 230 * rm);
        let tx = p.x + Math.cos(ang) * 95 * rm, ty = p.y + Math.sin(ang) * 50 * rm;
        if (tgt) { tx = tgt.x; ty = tgt.y - 12; }
        for (let k = 0; k < 3; k++) {
          schedule(k * 0.24, function () {
            addFx({ type: 'ring', layer: 'ground', x: tx, y: ty, r0: 16, r1: 125 * rm, dur: 0.38, color: k === 2 ? '#fde047' : '#fb923c', lw: 8 });
            addFx({ type: 'boom', layer: 'ground', x: tx, y: ty, r: 112 * rm, dur: 0.34, fill: 'rgba(251,146,60,0.48)' });
            aoeHit(tx, ty, 122 * rm, 1.15, { kb: 60 + k * 30, fromX: tx, fromY: ty, shake: 5 });
            HJ.Audio.play('boom');
          });
        }
        break;
      }
      case 'dashdeliver': {
        p.invuln = state.t + 0.6;
        const sx = p.x, sy = p.y, dist = 230;
        const steps = 5;
        for (let k = 0; k < steps; k++) {
          schedule(k * 0.03, function () {
            const nx = sx + Math.cos(ang) * dist * ((k + 1) / steps), ny = sy + Math.sin(ang) * dist * ((k + 1) / steps) * 0.7;
            if (!collides(nx, ny, 12)) { p.x = nx; p.y = ny; }
            addFx({ type: 'after', layer: 'ground', x: p.x, y: p.y, color: '#22c55e', dur: 0.28 });
            aoeHit(p.x, p.y, 62 * rm, 0.72, { kb: 30, fromX: sx, fromY: sy, shake: 2 });
          });
        }
        HJ.Audio.play('swing');
        break;
      }
      case 'homerun': {
        schedule(0.08, function () {
          addFx({ type: 'slash', layer: 'air', x: p.x, y: p.y - 6, ang: ang, r: 190 * rm, spread: 1.05, color: '#93c5fd', lw: 22, dur: 0.3 });
          addFx({ type: 'slash', layer: 'air', x: p.x, y: p.y - 6, ang: ang, r: 150 * rm, spread: 0.9, color: '#ffffff', lw: 8, dur: 0.24 });
          doPlayerHit(ang, 190 * rm, 1.15, 2.8, { kb: 210, color: '#93c5fd' });
          addShake(7);
          HJ.Audio.play('crit');
        });
        break;
      }
      case 'chickenraid': {
        const tgt = nearestMonster(p.x, p.y, 270 * rm);
        const cx = tgt ? tgt.x : p.x + Math.cos(ang) * 90 * rm, cy = tgt ? tgt.y - 10 : p.y + Math.sin(ang) * 50 * rm;
        for (let k = 0; k < 6; k++) {
          const ox = k === 0 ? 0 : U.rand(-96, 96) * rm, oy = k === 0 ? 0 : U.rand(-52, 52) * rm;
          const tx = cx + ox, ty = cy + oy;
          const delay = 0.22 + k * 0.09;
          addFx({ type: 'meteor', layer: 'air', x: tx, y: ty, r: 66 * rm, dur: delay + 0.02, delay: delay, color: '#d97706' });
          schedule(delay, function () {
            addFx({ type: 'boom', layer: 'ground', x: tx, y: ty, r: 72 * rm, dur: 0.3, fill: 'rgba(250,204,21,0.5)', color: 'rgba(254,243,199,0.9)' });
            aoeHit(tx, ty, 68 * rm, 1.25, { kb: 50, fromX: tx, fromY: ty, shake: 4 });
            HJ.Audio.play('boom');
          });
        }
        break;
      }
      case 'clickfrenzy': {
        for (let k = 0; k < 12; k++) {
          schedule(k * 0.055, function () {
            const ms = nearestMonsters(p.x, p.y, 235 * rm, 6);
            if (!ms.length) return;
            const m = U.pick(ms);
            const crit = Math.random() < p.crit;
            damageMonster(m, p.atk * buffAtkMult() * 0.8 * (crit ? p.critMult : 1), { crit: crit, color: '#22d3ee', kb: 10, fromX: p.x, fromY: p.y });
            if (k % 2 === 0) HJ.Audio.play('hit');
          });
        }
        break;
      }
      case 'slidedash': {
        schedule(0.05, function () {
          addFx({ type: 'ring', layer: 'ground', x: p.x, y: p.y, r0: 20, r1: 168 * rm, dur: 0.42, color: '#5eead4', lw: 9 });
          for (let k = 0; k < 14; k++) {
            const a = Math.random() * TAU, s = 90 + Math.random() * 160;
            addFx({ type: 'paper', layer: 'air', x: p.x + U.rand(-20, 20), y: p.y - 20, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.5 - 60, seed: Math.random() * 10, color: k % 3 ? '#f8fafc' : '#fde68a', dur: 0.55 });
          }
          aoeHit(p.x, p.y, 162 * rm, 2.2, { kb: 70, shake: 5 });
          p.spdUntil = state.t + 3.2;
          addFloat(p.x, p.y - 76, '칼퇴!!', '#5eead4', 20);
          HJ.Audio.play('swing');
        });
        break;
      }
      case 'alldebug': {
        const ms = nearestMonsters(p.x, p.y, 285 * rm, 6);
        ms.forEach(function (m, idx) {
          schedule(idx * 0.07, function () {
            if (m.dead) return;
            addFx({ type: 'lightning', layer: 'air', x: m.x, y: m.y, r: 40, dur: 0.28, color: '#67e8f9' });
            const crit = Math.random() < p.crit;
            damageMonster(m, p.atk * buffAtkMult() * 2.6 * (crit ? p.critMult : 1), { crit: crit, stun: 0.8, color: '#67e8f9' });
            HJ.Audio.play('zap');
          });
        });
        if (!ms.length) {
          addFloat(p.x, p.y - 76, '디버깅할 대상 없음', '#94a3b8', 14);
        }
        break;
      }
      case 'heroslash': {
        schedule(0.08, function () {
          addFx({ type: 'pillar', layer: 'air', x: p.x, y: p.y, color: 'rgba(253,224,71,0.8)', w: 34, dur: 0.6 });
          addFx({ type: 'ring', layer: 'ground', x: p.x, y: p.y, r0: 30, r1: 235 * rm, dur: 0.5, color: '#fde047', lw: 12 });
          addFx({ type: 'boom', layer: 'ground', x: p.x, y: p.y, r: 180 * rm, dur: 0.42, fill: 'rgba(253,224,71,0.38)', color: 'rgba(255,255,255,0.85)' });
          addFx({ type: 'slash', layer: 'air', x: p.x, y: p.y - 6, ang: ang, r: 225 * rm, spread: 1.5, color: '#fde047', lw: 22, dur: 0.34 });
          addFx({ type: 'slash', layer: 'air', x: p.x, y: p.y - 6, ang: ang + Math.PI, r: 225 * rm, spread: 1.5, color: '#fef3c7', lw: 16, dur: 0.34 });
          aoeHit(p.x, p.y, 232 * rm, 4.0, { kb: 190, shake: 9 });
          HJ.Audio.play('crit'); HJ.Audio.play('boom');
        });
        break;
      }
      case 'hwangcross': {
        const cols = ['#ff5da2', '#ffb84d', '#ffe95c', '#7cf07c', '#5cd8ff'];
        for (let k = 0; k < 5; k++) {
          schedule(k * 0.18, function () {
            addFx({ type: 'ring', layer: 'ground', x: p.x, y: p.y, r0: 30, r1: 325 * rm, dur: 0.45, color: cols[k], lw: 14 });
            addFx({ type: 'slash', layer: 'air', x: p.x, y: p.y - 6, ang: k * 1.26, r: 260 * rm, spread: 1.5, color: cols[k], lw: 20, dur: 0.3 });
            addFx({ type: 'boom', layer: 'ground', x: p.x, y: p.y, r: 250 * rm, dur: 0.4, fill: 'rgba(232,121,249,0.25)', color: cols[k] });
            aoeHit(p.x, p.y, 320 * rm, 1.9, { kb: 80, shake: 8 });
            HJ.Audio.play('skill');
          });
        }
        break;
      }
      default: break;
    }
    state.cloudDirty = true;
  }

  function updateProjectiles(dt) {
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      pr.t += dt; pr.life -= dt;
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      let hit = null;
      for (let k = 0; k < state.monsters.length; k++) {
        const m = state.monsters[k];
        if (m.dead) continue;
        if (Math.hypot(m.x - pr.x, (m.y - m.def.radius * 0.4) - (pr.y + 10)) < pr.r * 0.7 + m.def.radius * 0.5) { hit = m; break; }
      }
      const dead = collides(pr.x, pr.y, 4) && !onPier(pr.x, pr.y);
      if (hit || dead || pr.life <= 0) {
        if (hit) {
          addFx({ type: 'boom', layer: 'ground', x: pr.x, y: pr.y + 12, r: 76, dur: 0.3, fill: 'rgba(251,146,60,0.55)', color: 'rgba(254,240,138,0.9)' });
          aoeHit(pr.x, pr.y + 12, 74 * state.player.range, pr.mult, { kb: 40, fromX: pr.x, fromY: pr.y, shake: 3 });
          HJ.Audio.play('boom');
        }
        state.projectiles.splice(i, 1);
      }
    }
  }

  /* =========================================================
     PROGRESSION
     ========================================================= */
  function addExp(n) {
    const p = state.player;
    if (!p || p.lv >= HJ.MAX_LEVEL) return;
    const mult = p.expMult * (state.t < p.expUntil ? 2 : 1);
    p.exp += Math.max(1, Math.round(n * mult));
    let ups = 0;
    while (p.lv < HJ.MAX_LEVEL && p.exp >= HJ.expNeed(p.lv)) {
      p.exp -= HJ.expNeed(p.lv);
      p.lv++;
      ups++;
    }
    if (p.lv >= HJ.MAX_LEVEL) { p.lv = HJ.MAX_LEVEL; p.exp = 0; }
    if (ups > 0) onLevelUp(ups);
    state.cloudDirty = true;
  }

  function onLevelUp(ups) {
    const p = state.player;
    calcStats(true);
    HJ.Audio.play('levelup');
    addFx({ type: 'pillar', layer: 'air', x: p.x, y: p.y, color: 'rgba(253,224,71,0.85)', w: 30, dur: 0.8 });
    addFx({ type: 'ring', layer: 'ground', x: p.x, y: p.y, r0: 16, r1: 110, dur: 0.5, color: '#fde047', lw: 7 });
    burst(p.x, p.y - 40, 16, '#fde047', 190);
    if (p.lv >= HJ.MAX_LEVEL) {
      banner('👑 MAX LEVEL 100!', '<small>환장의 극치에 도달했습니다!</small>', 'gold');
      HJ.Audio.play('maxlvl');
      sendNet('sys', { text: '👑 ' + p.name + '님이 MAX LEVEL 100을 달성했습니다!', tone: 'gold' });
      addChat({ sys: true, text: '👑 ' + p.name + '님이 MAX LEVEL 100을 달성했습니다!' });
    } else {
      banner('LEVEL UP!', '<small>Lv.' + p.lv + ' / ' + HJ.MAX_LEVEL + (ups > 1 ? ' (+' + ups + ')' : '') + '</small>', 'gold');
    }
    save(true);
    refreshSkillButton();
  }

  /* =========================================================
     QUESTS
     ========================================================= */
  function questOfHall(hall) {
    const q = state.player.quest;
    if (!q || q.hallId !== hall.id) return null;
    return q;
  }
  function makeQuest(hall) {
    const hq = hall.quest;
    return { hallId: hall.id, kind: hq.kind, target: hq.target || hq.item || 'any', count: hq.count, n: 0, ready: false, pity: 0 };
  }
  function acceptQuest(hall) {
    const p = state.player;
    p.quest = makeQuest(hall);
    const hq = hall.quest;
    HJ.Audio.play('quest');
    toast('📜 퀘스트 수령: ' + hq.title, 'good');
    addFloat(p.x, p.y - 76, '퀘스트 수령!', '#6ee7b7', 17);
    checkQuestDone();
    save(true);
  }
  function onMonsterKilled(m) {
    const p = state.player;
    const q = p.quest;
    if (!q || q.ready) return;
    if (q.kind === 'kill') {
      if (q.target === 'any' || q.target === m.kind) { q.n = Math.min(q.count, q.n + 1); checkQuestDone(); }
    } else if (q.kind === 'killorboss') {
      q.n = Math.min(q.count, q.n + 1); checkQuestDone();
    }
  }
  function onBossHit() {
    const q = state.player.quest;
    if (q && q.kind === 'killorboss' && !q.ready) {
      q.n = q.count;
      toast('💥 월드 보스 참전 확인! (퀘스트 완료)', 'gold');
      checkQuestDone();
    }
  }
  function checkQuestDone() {
    const p = state.player, q = p.quest;
    if (!q || q.ready) return;
    if (q.n >= q.count) {
      q.ready = true;
      const hall = HJ.hallOf(q.hallId);
      HJ.Audio.play('quest');
      banner('퀘스트 완료!', '<small>' + hall.name + ' · ' + hall.npcName + '에게 돌아가자!</small>', 'blue');
      addFloat(p.x, p.y - 80, '완료! → ' + hall.name, '#fde047', 17);
      save(true);
    }
  }
  function turnInQuest(hall) {
    const p = state.player, q = p.quest;
    if (!q || q.hallId !== hall.id || !q.ready) return;
    const job = HJ.JOBS[hall.jobId];
    const wasNew = !p.cleared[hall.jobId];
    p.cleared[hall.jobId] = true;
    p.job = hall.jobId;
    p.quest = null;
    // 보상
    p.coins += hall.reward.coins;
    calcStats(true);
    addExp(hall.reward.exp);
    state.cloudDirty = true;
    save(true);
    progressMainQuest(null, 'job');
    onJobChanged(job, hall, wasNew);
  }

  /* =========================================================
     ROAMER · BUS (위치 계산)
     ========================================================= */
  function roamerPosAt() {
    const path = HJ.ROAMER_PATH;
    const segs = [];
    let total = 0;
    for (let i = 0; i < path.length; i++) {
      const a = path[i], b = path[(i + 1) % path.length];
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      segs.push({ a: a, b: b, d: d, start: total });
      total += d;
    }
    const tt = (Date.now() / 1000 * HJ.ROAMER.speed) % total;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (tt >= s.start && tt < s.start + s.d) {
        const k = (tt - s.start) / s.d;
        return { x: U.lerp(s.a.x, s.b.x, k), y: U.lerp(s.a.y, s.b.y, k), facing: s.b.x >= s.a.x ? 1 : -1 };
      }
    }
    return { x: path[0].x, y: path[0].y, facing: 1 };
  }
  function updateRoamer(dt) {
    const rp = roamerPosAt();
    const r = state.roamer;
    r.facing = rp.facing;
    r.walkT += dt;
    if (Math.hypot(rp.x - r.x, rp.y - r.y) > 120) { r.x = rp.x; r.y = rp.y; }
    else { r.x = U.lerp(r.x, rp.x, Math.min(1, dt * 6)); r.y = U.lerp(r.y, rp.y, Math.min(1, dt * 6)); }
    // 떠돌이 상인 재고 갱신
    const minute = Math.floor(Date.now() / 60000);
    if (state.roamerStock.minute !== minute) {
      const parsed = HJ.roamerOffers();
      if (state.roamerStock.minute !== parsed.minute) {
        state.roamerStock = { minute: parsed.minute, offers: parsed.offers };
      }
    }
  }
  function updateBus() {
    const a = (state.t * 0.17 + 1.2) % TAU;
    state.bus.x = W.cx + Math.cos(a) * 478;
    state.bus.y = W.cy - 16 + Math.sin(a) * 214;
    state.bus.ang = a;
  }

  /* =========================================================
     PLAYER UPDATE
     ========================================================= */
  function updatePlayer(dt) {
    const p = state.player;
    if (p.flash > 0) p.flash -= dt;
    if (p.hurtT > 0) p.hurtT -= dt;
    if (p.attackCd > 0) p.attackCd -= dt;
    if (p.skillCd > 0) p.skillCd = Math.max(0, p.skillCd - dt);
    if (p.attackT > 0) p.attackT -= dt;
    p.stats.playTime += dt;
    if (p.dead) {
      p.attackP = -1; p.moving = false;
      if (state.t >= p.respawnAt) respawnPlayer();
      return;
    }
    if (state.rider) { p.moving = false; p.attackP = -1; return; }
    let mx = 0, my = 0;
    const K = state.keys;
    if (K.up) my -= 1; if (K.down) my += 1; if (K.left) mx -= 1; if (K.right) mx += 1;
    if (state.joy.active) { mx += state.joy.dx; my += state.joy.dy; }
    const locked = state.fishing.state !== 'idle';
    if (locked) { mx = 0; my = 0; }
    if (Math.abs(mx) > 0.05 || Math.abs(my) > 0.05) { state.moveTarget = null; state.talkTarget = null; }
    else if (state.moveTarget) {
      const dx = state.moveTarget.x - p.x, dy = state.moveTarget.y - p.y, d = Math.hypot(dx, dy);
      if (d < 12) { state.moveTarget = null; }
      else { mx = dx / d; my = dy / d; }
    }
    const len = Math.hypot(mx, my);
    if (len > 0.08 && !locked) {
      const k = len > 1 ? 1 / len : 1;
      const sp = moveSpeed();
      const vx = mx * k * sp * dt, vy = my * k * sp * dt;
      const ox = p.x, oy = p.y;
      if (!collides(p.x + vx, p.y, 12)) p.x += vx;
      if (!collides(p.x, p.y + vy, 12)) p.y += vy;
      if (Math.abs(mx) > 0.18) p.facing = mx > 0 ? 1 : -1;
      const moved = Math.hypot(p.x - ox, p.y - oy);
      if (moved < 0.3 && state.moveTarget) {
        state.stuckT += dt;
        if (state.stuckT > 0.5) { state.moveTarget = null; state.stuckT = 0; }
      } else { state.stuckT = 0; }
      p.moving = true; p.walkT += dt;
    } else {
      p.moving = false;
    }
    // 말 걸 목표 도착 체크
    if (state.talkTarget) {
      const n = state.talkTarget;
      if (Math.hypot(n.x - p.x, n.y - p.y) < 78) {
        const tgt = n; state.talkTarget = null;
        interactNpc(tgt);
      }
    }
    if (p.attackT > 0) p.attackP = 1 - p.attackT / 0.22; else p.attackP = -1;
    if (p.skillT > 0) p.skillT -= dt;
    // 자동 전투
    if (state.autoBattle && !locked && !state.rider && p.attackCd <= 0) {
      const m = nearestMonster(p.x, p.y, 86 * p.range);
      if (m) playerAttack();
    }
    // 말풍선 만료
    if (p.bubble && p.bubble.until < state.t) p.bubble = null;
  }

  function updateCamera(dt) {
    const p = state.player, cam = state.camera, V = state.view, zoom = cam.zoom;
    let tx = p.x, ty = p.y - 24;
    const hw = V.w / 2 / zoom, hh = V.h / 2 / zoom;
    if (W.w > hw * 2) tx = U.clamp(tx, hw, W.w - hw); else tx = W.w / 2;
    if (W.h > hh * 2) ty = U.clamp(ty, hh, W.h - hh); else ty = W.h / 2;
    const k = 1 - Math.pow(0.0009, dt);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }

  /* =========================================================
     RENDER
     ========================================================= */
  function inView(x, y, m) {
    const cam = state.camera, V = state.view, z = cam.zoom;
    const hw = V.w / 2 / z + (m || 60), hh = V.h / 2 / z + (m || 60);
    return Math.abs(x - cam.x) < hw && Math.abs(y - cam.y) < hh + 80;
  }

  function hallMarkerFor(hall) {
    const p = state.player;
    const q = p.quest;
    if (p.cleared[hall.jobId] && p.job === hall.jobId) return null;
    if (q && q.hallId === hall.id) return q.ready ? '?' : null;
    if (q) return null;
    if (p.lv >= hall.reqLv) return '!';
    return 'lock';
  }

  function render() {
    const p = state.player;
    if (!p) return;
    const t = state.t, V = state.view, cam = state.camera, dpr = state.dpr, zoom = cam.zoom;
    const scale = zoom * dpr;
    const shx = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const shy = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const tx = (V.w / 2 - cam.x * zoom) * dpr + shx * dpr;
    const ty = (V.h / 2 - cam.y * zoom) * dpr + shy * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0f231a';
    ctx.fillRect(0, 0, V.w, V.h);
    ctx.setTransform(scale, 0, 0, scale, tx, ty);

    const vx = cam.x - V.w / 2 / zoom - 10, vy = cam.y - V.h / 2 / zoom - 10, vw = V.w / zoom + 20, vh = V.h / zoom + 20;

    // 1) 바닥 캐시 (서브렉트)
    if (state.floor) {
      const sx = U.clamp(Math.floor(vx), 0, W.w), sy = U.clamp(Math.floor(vy), 0, W.h);
      const ex = U.clamp(Math.ceil(vx + vw), 0, W.w), ey = U.clamp(Math.ceil(vy + vh), 0, W.h);
      if (ex > sx && ey > sy) ctx.drawImage(state.floor, sx, sy, ex - sx, ey - sy, sx, sy, ex - sx, ey - sy);
    }
    // 2) 마을 테마 틴트
    const cl = HJ.CLUSTERS[p.town] || HJ.CLUSTERS[0];
    ctx.fillStyle = cl.tint;
    ctx.fillRect(vx, vy, vw, vh);

    // 3) 연못 반짝임
    if (inView(HJ.POND.x, HJ.POND.y, 420)) Art.drawPondShimmer(ctx, t);

    // 4) 바닥 이펙트
    for (let i = 0; i < state.fx.length; i++) {
      const e = state.fx[i];
      if (e.layer === 'ground') Art.drawFx(ctx, e, t);
    }
    drawHuntZoneLabel(ctx, t);

    // 5) 깊이 정렬 엔티티
    const vis = [];
    const halls = state.halls;
    for (let i = 0; i < halls.length; i++) {
      const h = halls[i];
      if (inView(h.x, h.y - 30, 190)) vis.push({ y: h.y + h.hw * 0.5 + 4, kind: 'hall', r: h });
    }
    const S = HJ.SALON;
    if (inView(S.x, S.y, 190)) vis.push({ y: S.y + S.hw * 0.5 + 4, kind: 'salon' });
    const M = HJ.MERCHANT_STALL;
    if (inView(M.x, M.y, 140)) vis.push({ y: M.y + M.hw * 0.5 + 4, kind: 'stall' });
    if (inView(HJ.CAMPFIRE.x, HJ.CAMPFIRE.y, 100)) vis.push({ y: HJ.CAMPFIRE.y + 16, kind: 'fire' });
    if (inView(HJ.BUS_STOP.x, HJ.BUS_STOP.y, 140)) vis.push({ y: HJ.BUS_STOP.y, kind: 'busstop' });
    for (let i = 0; i < state.decor.length; i++) {
      const d = state.decor[i];
      if (inView(d.x, d.y, 90)) vis.push({ y: d.y, kind: 'decor', r: d });
    }
    for (let i = 0; i < state.npcs.length; i++) {
      const n = state.npcs[i];
      if (inView(n.x, n.y, 90)) vis.push({ y: n.y, kind: 'npc', r: n });
    }
    for (let i = 0; i < state.townNpcs.length; i++) {
      const n = state.townNpcs[i];
      if (inView(n.x, n.y, 60)) vis.push({ y: n.y, kind: 'tnpc', r: n });
    }
    if (inView(state.bus.x, state.bus.y, 120)) vis.push({ y: state.bus.y + 6, kind: 'bus' });
    if (inView(state.roamer.x, state.roamer.y, 100)) vis.push({ y: state.roamer.y, kind: 'roamer' });
    for (let i = 0; i < state.monsters.length; i++) {
      const m = state.monsters[i];
      if (m.dead) continue;
      if (inView(m.x, m.y - 30, m.def.boss ? 140 : 80)) vis.push({ y: m.y, kind: 'mon', r: m });
    }
    for (let i = 0; i < state.pickups.length; i++) {
      const pk = state.pickups[i];
      if (inView(pk.x, pk.y, 40)) vis.push({ y: pk.y, kind: 'pickup', r: pk });
    }
    state.remote.forEach(function (rp) {
      if (rp.town === p.town && inView(rp.x, rp.y, 70)) vis.push({ y: rp.y, kind: 'rplayer', r: rp });
    });
    vis.push({ y: p.y, kind: 'player' });
    vis.sort(function (a, b) { return a.y - b.y; });

    for (let i = 0; i < vis.length; i++) {
      const v = vis[i];
      switch (v.kind) {
        case 'hall': Art.drawHall(ctx, v.r, t); break;
        case 'salon': Art.drawSalon(ctx, t); break;
        case 'stall': Art.drawStall(ctx, t); break;
        case 'fire': Art.drawFire(ctx, t); break;
        case 'busstop': Art.drawBusStop(ctx, t); break;
        case 'decor': Art.drawDecor(ctx, v.r, t); break;
        case 'npc': {
          const n = v.r;
          Art.drawNpc(ctx, n, t);
          drawNpcName(ctx, n, t);
          if (n.type === 'hall') {
            const hall = HJ.hallOf(n.hallId);
            Art.drawNpcMarker(ctx, n, t, hallMarkerFor(hall));
          } else if (n.type === 'salon') {
            Art.drawNpcMarker(ctx, n, t, '✂️');
          } else if (n.type === 'angler') {
            Art.drawNpcMarker(ctx, n, t, '🎣');
          } else if (n.type === 'shop') {
            Art.drawNpcMarker(ctx, n, t, '🏪');
          } else if (n.type === 'chief') {
            Art.drawNpcMarker(ctx, n, t, (p.mainQuest && p.mainQuest.ready) ? '?' : '!');
          }
          break;
        }
        case 'tnpc': {
          const n = v.r;
          Art.drawNpc(ctx, n, t);
          drawTownNpcName(ctx, n, t);
          break;
        }
        case 'bus': Art.drawBus(ctx, state.bus, t); break;
        case 'roamer': {
          Art.drawRoamer(ctx, state.roamer, t);
          drawRoamerTag(ctx, t);
          break;
        }
        case 'mon': Art.drawMonster(ctx, v.r, t); break;
        case 'pickup': Art.drawPickup(ctx, v.r, t); break;
        case 'rplayer': {
          const rp = v.r;
          Art.drawChar(ctx, {
            x: rp.x, y: rp.y, facing: rp.facing, moving: rp.moving, walkT: rp.walkT, gender: rp.gender,
            jobId: rp.job, style: rp.style, attackP: rp.attackAt ? U.clamp((t - rp.attackAt) / 0.22, 0, 1) : -1,
            seed: rp.seed, flash: 0, dead: false,
          }, t);
          if (rp.bubble && rp.bubble.until > t) {
            // 말풍선은 이름표 위에
          }
          Art.drawNameTag(ctx, { x: rp.x, y: rp.y, name: rp.name, lv: rp.lv, jobId: rp.job, bubble: rp.bubble, isSelf: false }, t);
          break;
        }
        case 'player': {
          Art.drawChar(ctx, {
            x: p.x, y: p.y, facing: p.facing, moving: p.moving, walkT: p.walkT, gender: p.gender,
            jobId: p.job, style: p.style, attackP: p.attackP, seed: p.seed,
            flash: p.hurtT > 0 ? 1 : 0, dead: p.dead,
          }, t);
          Art.drawNameTag(ctx, { x: p.x, y: p.y, name: p.name, lv: p.lv, jobId: p.job, bubble: p.bubble, isSelf: true }, t);
          break;
        }
        default: break;
      }
    }

    // 6) 낚시 줄 · 찌
    drawFishing(ctx);

    // 7) 공중 이펙트
    for (let i = 0; i < state.fx.length; i++) {
      const e = state.fx[i];
      if (e.layer !== 'ground') Art.drawFx(ctx, e, t);
    }
    // 8) 프로젝타일
    for (let i = 0; i < state.projectiles.length; i++) {
      const pr = state.projectiles[i];
      Art.helpers.glowCircle(ctx, pr.x, pr.y, 34, 'rgba(255,240,170,0.9)', 'rgba(255,140,40,0.35)');
      Art.helpers.ellipse(ctx, pr.x, pr.y, 11, 11, '#fb923c', '#9a3412', 2);
      Art.helpers.ellipse(ctx, pr.x - 3, pr.y - 3, 4, 4, '#fef08a');
    }
    // 9) 부동 텍스트
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < state.floats.length; i++) {
      const f = state.floats[i];
      const a = U.clamp((f.dur - f.t) / (f.dur * 0.45), 0, 1);
      ctx.globalAlpha = a;
      ctx.font = '700 ' + f.size + 'px ' + Art.FONT;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(10,14,26,0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.globalAlpha = 1;
    }
  }

  function drawNpcName(g, n, t) {
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 12.5px ' + Art.FONT;
    g.lineWidth = 3.5; g.strokeStyle = 'rgba(10,14,26,0.85)';
    const y = n.y - 80;
    g.strokeText(n.icon + ' ' + n.name, n.x, y);
    g.fillStyle = '#fde68a';
    g.fillText(n.icon + ' ' + n.name, n.x, y);
    g.restore();
  }
  function drawTownNpcName(g, n, t) {
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 11.5px ' + Art.FONT;
    g.lineWidth = 3; g.strokeStyle = 'rgba(10,14,26,0.8)';
    const y = n.y - 78;
    g.strokeText(n.name, n.x, y);
    g.fillStyle = '#ffffff';
    g.fillText(n.name, n.x, y);
    g.font = '400 9.5px ' + Art.FONT;
    g.strokeText(n.job, n.x, y + 11);
    g.fillStyle = '#c4b5fd';
    g.fillText(n.job, n.x, y + 11);
    g.restore();
  }
  function drawRoamerTag(g, t) {
    const r = state.roamer;
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const y = r.y - 96 + Math.sin(t * 3) * 3;
    g.font = '700 20px ' + Art.FONT;
    g.fillText('🧳', r.x, y - 10);
    g.font = '700 12px ' + Art.FONT;
    g.lineWidth = 3.5; g.strokeStyle = 'rgba(10,14,26,0.85)';
    g.strokeText('수상한 보따리상', r.x, y + 14);
    g.fillStyle = '#fde047';
    g.fillText('수상한 보따리상', r.x, y + 14);
    g.restore();
  }

  function drawHuntZoneLabel(g, t) {
    const z = HJ.ZONES.slime;
    if (!inView(z.x, z.y - z.ry, 140)) return;
    const p = state.player; if (!p) return;
    const hz = HJ.huntZoneOf(state.activeHunt);
    const fit = HJ.huntFit(hz, p.lv);
    const col = fit === 'good' ? '#86efac' : fit === 'warn' ? '#fdba74' : '#fca5a5';
    const cx = z.x, cy = z.y - z.ry - 34;
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 25px ' + Art.HEAVY;
    g.lineWidth = 6; g.strokeStyle = 'rgba(10,14,26,0.92)';
    const l1 = '⛰️ #' + hz.id + ' ' + hz.name;
    g.strokeText(l1, cx, cy);
    g.fillStyle = col; g.fillText(l1, cx, cy);
    g.font = '700 15px ' + Art.FONT;
    g.lineWidth = 4;
    const l2 = 'Lv.' + hz.lvMin + '~' + hz.lvMax + ' · ' + hz.mob + ' · ' + (fit === 'good' ? '적합' : fit === 'warn' ? '주의' : '고위험');
    g.strokeText(l2, cx, cy + 25);
    g.fillStyle = '#e2e8f0'; g.fillText(l2, cx, cy + 25);
    g.restore();
  }

  function drawFishing(g) {
    const f = state.fishing, p = state.player;
    if (f.state === 'idle') return;
    const rod = HJ.GEAR.rod[p.gear.rod] || HJ.GEAR.rod[0];
    const hx = p.x + p.facing * 12, hy = p.y - 36;
    const tipX = p.x + p.facing * 30, tipY = p.y - 62;
    // 낚싯대
    g.strokeStyle = rod.t >= 2 ? '#fbbf24' : '#8b5a2b';
    g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(hx, hy); g.lineTo(tipX, tipY); g.stroke();
    const bx = f.bx, by = f.by;
    if (f.state === 'cast') {
      const k = U.clamp(f.t / f.dur, 0, 1);
      const cx = U.lerp(tipX, bx, k), cy = U.lerp(tipY, by, k) - Math.sin(k * Math.PI) * 60;
      g.strokeStyle = 'rgba(248,250,252,0.85)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(tipX, tipY); g.lineTo(cx, cy); g.stroke();
      Art.helpers.ellipse(g, cx, cy, 5, 5, '#ef4444', '#7f1d1d', 1.2);
      return;
    }
    const bidx = f.state === 'bite' ? Math.sin(state.t * 28) * 3 + 4 : Math.sin(state.t * 4) * 2;
    // 낚싯줄
    g.strokeStyle = 'rgba(248,250,252,0.85)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(tipX, tipY); g.quadraticCurveTo((tipX + bx) / 2, Math.min(tipY, by) - 24, bx, by + bidx); g.stroke();
    // 찌
    Art.helpers.ellipse(g, bx, by + bidx, 10, 5, 'rgba(10,60,90,0.3)');
    Art.helpers.ellipse(g, bx, by + bidx, 6, 6, '#ef4444', '#7f1d1d', 1.5);
    Art.helpers.ellipse(g, bx, by + bidx - 5, 3, 3, '#ffffff');
    if (f.state === 'bite') {
      const yy = by - 40 + Math.sin(state.t * 18) * 3;
      g.font = '900 30px ' + Art.HEAVY; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 5; g.strokeStyle = 'rgba(10,14,26,0.9)';
      g.strokeText('!', bx, yy);
      g.fillStyle = '#fde047';
      g.fillText('!', bx, yy);
      // 남은 시간 링
      const rem = U.clamp(f.expire - state.t, 0, 1.8) / 1.8;
      g.strokeStyle = '#fff'; g.lineWidth = 3;
      g.beginPath(); g.ellipse(bx, by + 4, 20, 10, 0, 0, TAU * rem); g.stroke();
    }
  }

  /* =========================================================
     PART B — HUD · 채팅 · 모달 · 상점 · 미용실 · 낚시 · 버스 · 네트워크
     ========================================================= */
  const hudCache = {};
  function setText(id, v) {
    if (hudCache['t_' + id] === v) return;
    hudCache['t_' + id] = v;
    const el = $(id); if (el) el.textContent = v;
  }
  function sendNet(type, payload) { try { HJ.Net.send(type, payload); } catch (e) { /* ignore */ } }

  /* ---------- 토스트 · 배너 ---------- */
  function toast(text, kind) {
    const layer = $('toastLayer');
    while (layer.children.length >= 4) layer.removeChild(layer.firstChild);
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = text;
    layer.appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 2000);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2400);
  }
  function banner(title, sub, cls) {
    const layer = $('bannerLayer');
    while (layer.children.length >= 2) layer.removeChild(layer.firstChild);
    const el = document.createElement('div');
    el.className = 'banner ' + (cls || '');
    el.innerHTML = title + (sub || '');
    layer.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2350);
  }

  /* ---------- 채팅 ---------- */
  function addChat(msg) {
    state.chat.push(msg);
    if (state.chat.length > 40) state.chat.shift();
    renderChat();
  }
  function renderChat() {
    const log = $('chatLog');
    log.textContent = '';
    const frag = document.createDocumentFragment();
    state.chat.forEach(function (m) {
      const d = document.createElement('div');
      if (m.sys) { d.className = 'chat-msg chat-sys'; d.textContent = m.text; }
      else {
        d.className = 'chat-msg' + (m.me ? ' chat-me' : '');
        const n = document.createElement('span'); n.className = 'cn'; n.style.color = m.me ? '#86efac' : (m.color || '#93c5fd'); n.textContent = m.name;
        const j = document.createElement('span'); j.className = 'cj'; j.style.color = m.jobColor || '#cbd5e1'; j.textContent = m.jobName || '';
        const tx = document.createElement('span'); tx.textContent = ' ' + m.text;
        d.appendChild(n); d.appendChild(j); d.appendChild(tx);
      }
      frag.appendChild(d);
    });
    log.appendChild(frag);
    log.scrollTop = log.scrollHeight;
  }
  function toggleChat(force) {
    const panel = $('chatPanel');
    const open = force === undefined ? !state.chatOpen : !!force;
    state.chatOpen = open;
    panel.classList.toggle('open', open);
    panel.classList.toggle('collapsed', !open);
    if (open) { state.chatUnread = 0; $('chatUnread').hidden = true; }
    if (force === undefined) HJ.Audio.play('click');
  }
  function focusChat() {
    toggleChat(true);
    setTimeout(function () { const i = $('chatInput'); if (i) i.focus(); }, 30);
  }
  function onChatSubmit(e) {
    e.preventDefault();
    const inp = $('chatInput');
    const text = inp.value.trim().slice(0, 60);
    if (!text || !state.player) return;
    const now = performance.now();
    state.chatBurst = state.chatBurst.filter(function (t) { return now - t < 4000; });
    if (state.chatBurst.length >= 4) { toast('채팅이 너무 빨라요! 잠깐 쉬어가요 😅', 'bad'); return; }
    state.chatBurst.push(now);
    const p = state.player; const job = HJ.JOBS[p.job];
    inp.value = '';
    addChat({ name: p.name, jobName: job.name, jobColor: job.color, text: text, me: true });
    p.bubble = { text: text, until: state.t + 5 };
    sendNet('chat', { i: state.sessionId, n: p.name, j: p.job, l: p.lv, g: p.gender, m: text });
    HJ.Audio.play('chat');
    if (window.innerWidth <= 760) toggleChat(false);
    inp.blur();
  }
  function onIncomingChat() {
    if (!state.chatOpen) { state.chatUnread++; const u = $('chatUnread'); if (u) u.hidden = false; }
  }

  /* ---------- HUD ---------- */
  function townKm() {
    const p = state.player; const cl = HJ.CLUSTERS[p.town] || HJ.CLUSTERS[0];
    const kx = U.clamp(cl.km[0] + ((p.x - W.cx) / W.cx) * 1.5, 0, HJ.WORLD_KM);
    const ky = U.clamp(cl.km[1] + ((p.y - W.cy) / W.cy) * 1.5, 0, HJ.WORLD_KM);
    return [kx, ky];
  }
  function potionCount() {
    const p = state.player; if (!p) return 0;
    return (p.inv.potion_red || 0) + (p.inv.potion_gukbap || 0);
  }
  function refreshSkillButton() {
    const p = state.player; if (!p) return;
    const job = HJ.JOBS[p.job] || HJ.JOBS.baesu;
    $('skillIcon').textContent = job.skill.icon;
    $('skillName').textContent = job.skill.name;
    $('skillBtn').style.borderColor = job.color;
    hudCache.skillCd = null;
  }
  function updateQuestPill() {
    const p = state.player; const q = p.quest; const pill = $('questPill');
    let title, sub, ready = false;
    if (!q) {
      const mq = p.mainQuest || { idx: 0, n: 0, ready: false };
      const mqCount = HJ.MAIN_QUESTS.length - 1;
      const mqd = HJ.MAIN_QUESTS[Math.min(mq.idx || 0, HJ.MAIN_QUESTS.length - 1)] || HJ.MAIN_QUESTS[0];
      ready = !!mq.ready;
      const isLoop = !!mqd.loop;
      title = (ready ? '🎉 완료! ' : '📜 [이장] ') + mqd.title;
      sub = ready ? '시작의 마을 이장에게 돌아가 보상 받기!' : (Math.min(mq.n || 0, mqd.count)) + ' / ' + mqd.count + (isLoop ? ' · 무한 심부름' : ' · 메인 퀘스트 ' + ((mq.idx || 0) + 1) + '/' + mqCount) + ' · 시작의 마을 이장';
    } else {
      const hall = HJ.hallOf(q.hallId);
      ready = !!q.ready;
      title = (ready ? '🎉 완료! ' : '📜 ') + hall.quest.title;
      sub = ready ? hall.name + ' · ' + hall.npcName + '에게 돌아가기!' : HJ.questLabel(hall, q.n) + ' · ' + hall.name;
    }
    const key = title + '|' + sub + '|' + ready;
    if (hudCache.quest === key) return;
    hudCache.quest = key;
    pill.hidden = false;
    pill.classList.toggle('ready', ready);
    $('questTitle').textContent = title;
    $('questSub').textContent = sub;
  }
  function updateBossBar() {
    const p = state.player; const bar = $('bossBar');
    let boss = null;
    for (let i = 0; i < state.monsters.length; i++) if (state.monsters[i].def.boss) { boss = state.monsters[i]; break; }
    const show = !!boss && !boss.dead && Math.hypot(boss.x - p.x, boss.y - p.y) < 560;
    if (bar.hidden === show) bar.hidden = !show;
    if (show) {
      const pct = Math.round(Math.max(0, boss.hp / boss.maxHp) * 100);
      if (hudCache.bossHp !== pct) { hudCache.bossHp = pct; $('bossHpFill').style.width = pct + '%'; }
    }
  }
  function updateNetDot() {
    const dot = $('netDot'); const s = state.net.status;
    const cls = 'dot ' + (s === 'online' ? 'online' : s === 'local' ? 'local' : 'connecting');
    if (dot.className !== cls) dot.className = cls;
    let title = '연결 중...';
    if (s === 'online') {
      title = '실시간 연결됨 (Supabase Realtime)' + (state.net.cloud === 'ok' ? ' · ☁️ 클라우드 저장 중' : state.net.cloud === 'missing' ? ' · 클라우드 테이블 준비 전(로컬 저장)' : '');
    } else if (s === 'local') {
      title = '로컬 모드 (오프라인/폴백) · 같은 기기 탭끼리 연결' + (state.net.cloud === 'missing' ? ' · 클라우드 테이블 준비 전' : '');
    }
    if ($('onlineChip').title !== title) $('onlineChip').title = title;
  }
  function syncHud() {
    const p = state.player; if (!p) return;
    const job = HJ.JOBS[p.job] || HJ.JOBS.baesu;
    setText('pName', p.name);
    setText('pJob', job.name);
    setText('avatarIcon', job.icon);
    setText('pLv', String(p.lv));
    setText('pCoins', '🪙 ' + U.fmt(p.coins));
    $('maxBadge').hidden = p.lv < HJ.MAX_LEVEL;
    const hpPct = U.clamp(Math.round(p.hp / p.maxHp * 100), 0, 100);
    if (hudCache.hp !== hpPct) { hudCache.hp = hpPct; $('hpFill').style.width = hpPct + '%'; }
    setText('hpText', Math.max(0, Math.ceil(p.hp)) + ' / ' + p.maxHp);
    const need = HJ.expNeed(p.lv);
    const expPct = p.lv >= HJ.MAX_LEVEL ? 100 : U.clamp(Math.round(p.exp / need * 100), 0, 100);
    if (hudCache.exp !== expPct) { hudCache.exp = expPct; $('expFill').style.width = expPct + '%'; }
    setText('expText', p.lv >= HJ.MAX_LEVEL ? 'MAX LEVEL 100' : U.fmt(p.exp) + ' / ' + U.fmt(need));
    // 스킬 쿨다운
    const cdPct = p.skillCd > 0 ? Math.min(100, (p.skillCd / p.skillCdMax) * 100) : 0;
    const cdKey = Math.round(cdPct);
    if (hudCache.skillCd !== cdKey) {
      hudCache.skillCd = cdKey;
      $('skillMask').style.height = cdPct + '%';
      $('skillCdText').textContent = p.skillCd > 0.05 ? (p.skillCd >= 10 ? String(Math.ceil(p.skillCd)) : p.skillCd.toFixed(1)) : '';
      $('skillBtn').classList.toggle('cool', p.skillCd > 0.05);
    }
    // 마을 · km
    const cl = HJ.CLUSTERS[p.town] || HJ.CLUSTERS[0];
    setText('townEmoji', cl.emoji);
    setText('townName', cl.name);
    const km = townKm();
    setText('kmText', km[0].toFixed(1) + ', ' + km[1].toFixed(1) + ' km');
    // 온라인
    setText('onlineN', String(state.net.online));
    updateNetDot();
    updateBossBar();
    const hurt = p.hurtT > 0;
    $('hurtFlash').classList.toggle('on', hurt);
    setText('potionCount', String(potionCount()));
    updateQuestPill();
    const hzNow = HJ.huntZoneOf(state.activeHunt);
    const huntTxt = '#' + hzNow.id + ' ' + hzNow.name + ' Lv.' + hzNow.lvMin + '~' + hzNow.lvMax;
    if (hudCache.huntNow !== huntTxt) { hudCache.huntNow = huntTxt; const hn = $('huntNow'); if (hn) hn.textContent = huntTxt; }
    const auto = $('autoBtn');
    if (hudCache.auto !== state.autoBattle) { hudCache.auto = state.autoBattle; auto.classList.toggle('on', state.autoBattle); auto.textContent = state.autoBattle ? '자동 ON' : '자동 OFF'; }
  }

  /* =========================================================
     MODAL FRAMEWORK
     ========================================================= */
  function openModal(html, opts) {
    opts = opts || {};
    const root = $('modalRoot'), card = $('modalCard');
    if (state.modal && state.modal.kind === 'beauty' && opts.kind !== 'beauty') stopBeautyPreview();
    card.innerHTML = html;
    root.hidden = false;
    card.scrollTop = 0;
    state.modal = { kind: opts.kind || 'generic', closable: opts.closable !== false, onClose: opts.onClose || null };
    card.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', function () { closeModal(); });
    });
    if (opts.onMount) { try { opts.onMount(card); } catch (e) { console.error(e); } }
    updateCtxButton();
  }
  function closeModal(silent) {
    const m = state.modal; if (!m) return;
    if (m.kind === 'beauty') stopBeautyPreview();
    state.modal = null;
    $('modalRoot').hidden = true;
    $('modalCard').innerHTML = '';
    state.lastFrame = performance.now();
    if (m.onClose) { try { m.onClose(); } catch (e) { /* ignore */ } }
    if (!silent) HJ.Audio.play('close');
    updateCtxButton();
  }
  function mHead(icon, title, sub, closable) {
    return '<div class="m-head"><div><div class="m-title"><span class="em">' + icon + '</span>' + title + '</div>' +
      (sub ? '<div class="m-sub">' + sub + '</div>' : '') + '</div>' +
      (closable === false ? '' : '<button class="m-close" data-close aria-label="닫기">✕</button>') + '</div>';
  }

  /* =========================================================
     ACCOUNT (실명 + 닉네임 + 성별 → SHA-256 account_key)
     ========================================================= */
  function hashFallback(str) {
    let h1 = 0x811c9dc5, h2 = 0x9747b28c, h3 = 0x1b873593, h4 = 0xcc9e2d51;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
      h2 = Math.imul(h2 ^ c, 2246822519) >>> 0;
      h3 = Math.imul(h3 ^ c, 3266489917) >>> 0;
      h4 = Math.imul(h4 ^ c, 668265263) >>> 0;
    }
    return [h1, h2, h3, h4].map(function (x) { return (x >>> 0).toString(16).padStart(8, '0'); }).join('');
  }
  async function accountKeyFor(realName, nickname, gender) {
    // 실명은 절대 외부로 전송/브로드캐스트하지 않는다. 로컬에서 해시 계산에만 사용.
    const input = realName.trim().toLowerCase() + '|' + nickname.trim().toLowerCase() + '|' + gender;
    try {
      if (window.crypto && window.crypto.subtle && window.crypto.subtle.digest) {
        const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
        return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
      }
    } catch (e) { /* secure context 아님 → 폴백 */ }
    return 'h_' + hashFallback(input);
  }
  function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise(function (res) { setTimeout(function () { res(null); }, ms); })]);
  }
  function saveKeyOf(key) { return 'hwanjang_rpg_save_' + key; }

  function openOnboarding(errMsg) {
    state.phase = 'onboarding';
    if (state.floor) renderAttract();
    const html =
      '<div class="ob-logo"><div class="big">환장 온라인 RPG</div><div class="small">v' + CFG.version + ' · 2.5D 멀티 온라인 RPG · 50×50km 환장 월드</div></div>' +
      '<div class="m-body" style="text-align:center;color:#d8d4f5;font-size:13.5px">세 가지만 입력하면 바로 <b style="color:#fde047">환장 광장</b>으로 입장!</div>' +
      '<div class="field"><label for="obReal">실명</label><input id="obReal" class="f-input" maxlength="12" placeholder="예) 홍길동" autocomplete="off" autocapitalize="off" spellcheck="false"></div>' +
      '<div class="field"><label for="obNick">닉네임 <span style="color:#9b9ec9;font-weight:400">(게임·멀티에서 보여지는 이름)</span></label><input id="obNick" class="f-input" maxlength="10" placeholder="예) 환장하는홍길동" autocomplete="off" autocapitalize="off" spellcheck="false"></div>' +
      '<div class="field"><label>성별</label><div class="seg"><button type="button" id="obM" class="on male">♂ 남</button><button type="button" id="obF">♀ 여</button></div></div>' +
      '<div class="note">🔒 실명은 다른 유저에게 보이지 않으며, 기기 이동용 암호화 키로만 사용됩니다.<br>다른 기기에서 같은 실명·닉네임·성별을 입력하면 이어서 플레이할 수 있어요.</div>' +
      '<div class="err" id="obErr">' + (errMsg ? U.esc(errMsg) : '') + '</div>' +
      '<div class="m-actions"><button type="button" class="btn wide" id="obStart">환장 광장으로 입장!</button></div>';
    openModal(html, { kind: 'onboarding', closable: false, onMount: function (card) {
      let gender = 'm';
      const bm = card.querySelector('#obM'), bf = card.querySelector('#obF');
      bm.addEventListener('click', function () { gender = 'm'; bm.classList.add('on', 'male'); bf.classList.remove('on'); HJ.Audio.play('click'); });
      bf.addEventListener('click', function () { gender = 'f'; bf.classList.add('on'); bm.classList.remove('on', 'male'); HJ.Audio.play('click'); });
      const realIn = card.querySelector('#obReal'), nickIn = card.querySelector('#obNick');
      const go = async function () {
        const err = card.querySelector('#obErr');
        const real = realIn.value.trim(), nick = nickIn.value.trim();
        err.textContent = '';
        if (real.length < 2) { err.textContent = '실명을 2글자 이상 입력해 주세요.'; realIn.focus(); return; }
        if (nick.length < 2 || nick.length > 10) { err.textContent = '닉네임은 2~10글자로 입력해 주세요.'; nickIn.focus(); return; }
        if (!/^[가-힣a-zA-Z0-9_]+$/.test(nick)) { err.textContent = '닉네임은 한글·영문·숫자·_ 만 사용할 수 있어요.'; nickIn.focus(); return; }
        const btn = card.querySelector('#obStart');
        btn.disabled = true; btn.textContent = '계정 확인 중...';
        try {
          const key = await accountKeyFor(real, nick, gender);
          await enterAccount(key, nick, gender);
        } catch (e) {
          console.error(e);
          btn.disabled = false; btn.textContent = '환장 광장으로 입장!';
          err.textContent = '입장 중 문제가 생겼어요. 다시 시도해 주세요.';
        }
      };
      card.querySelector('#obStart').addEventListener('click', go);
      [realIn, nickIn].forEach(function (inp) { inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } }); });
      setTimeout(function () { try { realIn.focus(); } catch (e) {} }, 60);
    } });
  }

  function tryAutoLogin() {
    let key = null, saved = null;
    try {
      key = localStorage.getItem('hwanjang_rpg_last_key');
      const raw = key && localStorage.getItem(saveKeyOf(key));
      if (raw) saved = JSON.parse(raw);
    } catch (e) { /* ignore */ }
    if (key && saved) { enterAccount(key, saved.name, saved.gender === 'f' ? 'f' : 'm'); return true; }
    return false;
  }

  async function enterAccount(accountKey, nickname, gender) {
    state.accountKey = accountKey;
    let local = null;
    try { const raw = localStorage.getItem(saveKeyOf(accountKey)); if (raw) local = JSON.parse(raw); } catch (e) { /* ignore */ }
    let cloud = null;
    try { cloud = await withTimeout(HJ.Net.fetchCloudPlayer(accountKey), 2400); } catch (e) { cloud = null; }
    let data = local, fromCloud = false;
    if (cloud && cloud.state && typeof cloud.state === 'object') {
      const cs = cloud.state.savedAt || 0;
      if (!local || cs > (local.savedAt || 0)) { data = cloud.state; fromCloud = true; }
    }
    const p = applySave(data);
    p.name = String(nickname).slice(0, 10) || p.name;
    p.gender = gender === 'f' ? 'f' : 'm';
    setPlayer(p);
    try { localStorage.setItem('hwanjang_rpg_last_key', accountKey); } catch (e) { /* ignore */ }
    state.phase = 'play';
    closeModal(true);
    initWorldForPlayer();
    ensureNet();
    syncNetMeta();
    refreshSkillButton();
    broadcastPos(true);
    const fresh = !local && !cloud;
    if (fresh) {
      banner('환장 온라인 RPG', '<small>전직관에게 말을 걸어 첫 직업을 얻어보자!</small>', 'blue');
      toast('🎉 환장 광장에 오신 걸 환영합니다, ' + p.name + '님!', 'good');
    } else {
      toast((fromCloud ? '☁️ 클라우드에서 불러왔어요! ' : '💾 저장된 기록으로 입장! ') + p.name + '님, 다시 오신 걸 환영합니다!', 'good');
    }
    save(true);
    pushCloud();
    updateCtxButton();
  }

  function save(force) {
    if (!state.player || !state.accountKey || state.phase !== 'play') return;
    try {
      localStorage.setItem(saveKeyOf(state.accountKey), JSON.stringify(serializePlayer()));
      localStorage.setItem('hwanjang_rpg_last_key', state.accountKey);
    } catch (e) { /* 용량 초과 등 무시 */ }
    if (force) state.cloudDirty = true;
  }
  function pushCloud() {
    if (!state.player || !state.accountKey) return;
    const p = state.player;
    state.cloudDirty = false;
    HJ.Net.saveCloud({
      account_key: state.accountKey, nickname: p.name, gender: p.gender, job: p.job, level: p.lv, exp: p.exp, coins: p.coins,
      kills: p.stats.kills, state: serializePlayer(),
    });
  }

  /* =========================================================
     NPC 대화 · 전직
     ========================================================= */
  function interact() {
    if (state.modal || state.phase !== 'play' || state.rider) return;
    if (state.fishing.state !== 'idle') { fishingAction(); return; }
    const near = state.near;
    if (!near) return;
    if (near.kind === 'npc') interactNpc(near.ref);
    else if (near.kind === 'tnpc') talkTownNpc(near.ref);
    else if (near.kind === 'roamer') { HJ.Audio.play('open'); openShop('roamer'); }
    else if (near.kind === 'bus') { HJ.Audio.play('open'); openBus(); }
    else if (near.kind === 'board') { HJ.Audio.play('open'); openHelp(); }
    else if (near.kind === 'pier') startFishing();
  }
  function interactNpc(npc) {
    if (!npc || state.modal) return;
    HJ.Audio.play('open');
    if (npc.type === 'hall') openHallDialog(HJ.hallOf(npc.hallId));
    else if (npc.type === 'salon') openBeauty();
    else if (npc.type === 'angler') openAngler();
    else if (npc.type === 'shop') openShop('village');
    else if (npc.type === 'bus') openBus();
    else if (npc.type === 'chief') openChiefDialog();
  }

  function openHallDialog(hall) {
    if (!hall) return;
    const p = state.player, job = HJ.JOBS[hall.jobId], q = p.quest, hq = hall.quest, L = hall.lines;
    let mode, line;
    if (p.job === hall.jobId) { mode = 'already'; line = L.done; }
    else if (q && q.hallId === hall.id) { mode = q.ready ? 'complete' : 'progress'; line = q.ready ? L.complete : L.progress.replace('{n}', String(q.n)).replace('{c}', String(q.count)); }
    else if (q) { mode = 'busy'; line = L.busy; }
    else if (p.lv < hall.reqLv) { mode = 'locked'; line = L.locked.replace('{lv}', String(hall.reqLv)); }
    else { mode = 'offer'; line = U.pick(L.hello); }

    const tierName = job.tier === 0 ? '초보자' : job.tier === 1 ? '1차 직업' : '2차 · 히든';
    let questBox = '';
    if (mode === 'offer') {
      questBox = '<div class="quest-box"><b>📜 의뢰: ' + hq.title + '</b><br>' + hq.desc + ' (' + hq.count + ')<br>' +
        '<span style="color:#86efac">보상: ' + hall.reward.exp + ' EXP · ₩' + U.fmt(hall.reward.coins) + ' · ' + job.icon + ' ' + job.name + ' 전직!</span></div>';
    } else if (mode === 'progress') {
      const pct = Math.round(q.n / q.count * 100);
      questBox = '<div class="quest-box"><b>📜 ' + hq.title + '</b> — ' + HJ.questLabel(hall, q.n) + '<div class="q-progress"><i style="width:' + pct + '%"></i></div></div>';
    } else if (mode === 'complete') {
      questBox = '<div class="quest-box"><b>✅ 의뢰 완료!</b> 전직하면 <b>' + job.icon + ' ' + job.name + '</b> (' + tierName + ') 이 된다!<br>보상: ' + hall.reward.exp + ' EXP · ₩' + U.fmt(hall.reward.coins) + '</div>';
    } else if (mode === 'locked') {
      questBox = '<div class="quest-box">🔒 필요 레벨: <b>Lv.' + hall.reqLv + ' / ' + HJ.MAX_LEVEL + '</b> (현재 Lv.' + p.lv + ')</div>';
    }
    let actions = '<button class="btn sec" data-close>나중에</button>';
    if (mode === 'offer') actions = '<button class="btn sec" data-close>나중에</button><button class="btn" id="npcAccept">📜 퀘스트 수락</button>';
    else if (mode === 'complete') actions = '<button class="btn sec" data-close>잠깐만</button><button class="btn pink" id="npcTurnIn">🎉 전직하기!</button>';
    else actions = '<button class="btn" data-close>알겠어!</button>';

    const html = mHead('💬', U.esc(hall.npcName), U.esc(hall.name) + ' · → ' + job.icon + ' ' + job.name + ' (' + tierName + ' · Lv.' + hall.reqLv + '+)') +
      '<div class="npc-top"><div class="npc-face">' + hall.npcIcon + '</div><div><div class="npc-name">' + U.esc(hall.npcName) + '</div><div class="npc-hall">' + U.esc(hall.name) + '</div></div></div>' +
      '<div class="bubble">"' + U.esc(line) + '"</div>' + questBox +
      '<div class="m-actions">' + actions + '</div>';
    openModal(html, { kind: 'npc', onMount: function (card) {
      const acc = card.querySelector('#npcAccept');
      if (acc) acc.addEventListener('click', function () { acceptQuest(hall); closeModal(); });
      const tin = card.querySelector('#npcTurnIn');
      if (tin) tin.addEventListener('click', function () { closeModal(true); turnInQuest(hall); });
    } });
  }

  /* =========================================================
     📜 시작의 마을 이장 — 메인 퀘스트 체인
     ========================================================= */
  function ensureMQ() {
    const p = state.player;
    if (!p.mainQuest || typeof p.mainQuest !== 'object') p.mainQuest = { idx: 0, n: 0, ready: false, visited1: false };
    const mq = p.mainQuest;
    mq.idx = U.clamp(Math.floor(mq.idx || 0), 0, HJ.MAIN_QUESTS.length - 1);
    mq.n = Math.max(0, Math.floor(mq.n || 0));
    mq.ready = !!mq.ready;
    return mq;
  }
  function mainQuestCur() {
    const mq = ensureMQ();
    return { mq: mq, q: HJ.MAIN_QUESTS[mq.idx] || HJ.MAIN_QUESTS[0] };
  }
  function syncMainQuestAuto() {
    const p = state.player; if (!p) return;
    const st = mainQuestCur(); const mq = st.mq, q = st.q;
    if (mq.ready) return;
    if (q.kind === 'job' && p.job && p.job !== 'baesu') { mq.n = q.count; mq.ready = true; }
    else if (q.kind === 'fish' && (p.stats.fishCaught || 0) > 0) { mq.n = q.count; mq.ready = true; }
  }
  function progressMainQuest(m, ev) {
    const p = state.player; if (!p) return;
    syncMainQuestAuto();
    const st = mainQuestCur(); const mq = st.mq, q = st.q;
    if (mq.ready) return;
    let add = 0;
    if (ev === 'job' && q.kind === 'job') add = 1;
    else if (ev === 'fish' && q.kind === 'fish') add = 1;
    else if (m && !m.minion) {
      if (q.kind === 'killAny') add = 1;
      else if (q.kind === 'huntAny' && m.hunt) add = 1;
      else if (q.kind === 'hunt1' && m.hunt && m.huntZone === 1) { mq.visited1 = true; add = 1; }
    }
    if (!add) return;
    mq.n = Math.min(q.count, mq.n + add);
    if (mq.n >= q.count) {
      mq.ready = true;
      HJ.Audio.play('quest');
      banner('📜 이장 퀘스트 완료!', '<small>시작의 마을 이장에게 돌아가 보상 받기!</small>', 'gold');
      addFloat(p.x, p.y - 84, '완료! → 시작의 마을 이장', '#fde047', 16);
    }
    state.cloudDirty = true;
    save(true);
  }
  function claimMainQuest() {
    const st = mainQuestCur(); const mq = st.mq, q = st.q;
    if (!mq.ready) return;
    const p = state.player;
    p.coins += q.reward.coins;
    HJ.Audio.play('quest');
    toast('🎁 이장 보상: 🪙 ' + U.fmt(q.reward.coins) + ' · +' + U.fmt(q.reward.exp) + ' EXP', 'gold');
    addFloat(p.x, p.y - 88, '보상 획득!', '#fde047', 18);
    addFx({ type: 'ring', layer: 'ground', x: p.x, y: p.y, r0: 12, r1: 90, dur: 0.5, color: '#fde047', lw: 5 });
    if (q.loop) { mq.n = 0; mq.ready = false; }
    else { mq.idx = Math.min(HJ.MAIN_QUESTS.length - 1, mq.idx + 1); mq.n = 0; mq.ready = false; }
    addExp(q.reward.exp);
    state.cloudDirty = true;
    save(true);
    syncHud();
  }
  function openChiefDialog() {
    const p = state.player; if (!p) return;
    syncMainQuestAuto();
    const st = mainQuestCur(); const mq = st.mq, q = st.q;
    const alias = HJ.distortName(p.name, (mq.idx || 0) + (mq.ready ? 1 : 0));
    const lines = [
      '어허, ' + alias + '! 드디어 왔구나! 내가 이 마을 이장이오. 자네 이름... ' + alias + '라 했지? 음, 정감 가는 이름이군!',
      '여어, ' + alias + '! 오늘도 산이 자네를 부르는구먼. ' + alias + ' 말야, 내 말 좀 들어보게.',
      '아이고, ' + alias + ' 왔나! 자네 이름은 볼 때마다 새로워. ' + alias + '... 참 환장하는 이름이지!',
      '자, ' + alias + '! ' + (p.name !== alias ? '원래 이름은 ' + U.esc(p.name) + '라던가? 뭐, ' + alias + '가 더 정답지!' : '이장이 보기에 자네는 오늘도 환장 각이야!'),
    ];
    const line = lines[(mq.idx || 0) % lines.length];
    const pct = Math.round(Math.min(1, (mq.n || 0) / q.count) * 100);
    const cleared = mq.idx >= HJ.MAIN_QUESTS.length - 1 ? '🎉 메인 퀘스트 5단계 완주! 이제는 무한 심부름만 남았소.' : '메인 퀘스트 ' + (mq.idx + 1) + ' / ' + (HJ.MAIN_QUESTS.length - 1) + '단계';
    let box;
    if (mq.ready) {
      box = '<div class="quest-box"><b>✅ 완료! ' + U.esc(q.title) + '</b><br>보상: <span style="color:#86efac">' + U.fmt(q.reward.exp) + ' EXP · 🪙 ' + U.fmt(q.reward.coins) + '</span></div>';
    } else {
      box = '<div class="quest-box"><b>📜 ' + U.esc(q.title) + '</b><br>' + U.esc(q.desc) + ' (' + Math.min(mq.n, q.count) + ' / ' + q.count + ')' +
        '<div class="q-progress"><i style="width:' + pct + '%"></i></div>' +
        '<span style="color:#86efac">보상: ' + U.fmt(q.reward.exp) + ' EXP · 🪙 ' + U.fmt(q.reward.coins) + '</span></div>';
    }
    let actions = mq.ready
      ? '<button class="btn sec" data-close>잠깐만</button><button class="btn pink" id="chiefClaim">🎁 보상 받기!</button>'
      : '<button class="btn sec" data-close>알겠소!</button><button class="btn blue" id="chiefHunt">⛰️ 사냥터 25 보기</button>';
    const html = mHead('📜', '시작의 마을 이장', '환장 광장 · ' + cleared + ' · 현재 Lv.' + p.lv) +
      '<div class="npc-top"><div class="npc-face">📜</div><div><div class="npc-name">시작의 마을 이장</div><div class="npc-hall">환장 광장 · 메인 퀘스트 ' + (mq.idx + 1 <= HJ.MAIN_QUESTS.length - 1 ? (mq.idx + 1) + '/' + (HJ.MAIN_QUESTS.length - 1) : '무한 심부름') + '</div></div></div>' +
      '<div class="bubble">"' + line + '"</div>' + box +
      '<div class="m-actions">' + actions + '</div>';
    openModal(html, { kind: 'chief', onMount: function (card) {
      const cl = card.querySelector('#chiefClaim');
      if (cl) cl.addEventListener('click', function () { claimMainQuest(); openChiefDialog(); });
      const hu = card.querySelector('#chiefHunt');
      if (hu) hu.addEventListener('click', function () { openHuntZones(); });
    } });
  }

  /* =========================================================
     ⛰️ 산 속 사냥터 25 — 목록 · 입장
     ========================================================= */
  function openHuntZones() {
    const p = state.player; if (!p) return;
    HJ.Audio.play('open');
    const cur = state.activeHunt;
    let rows = '';
    HJ.HUNT_ZONES.forEach(function (z) {
      const fit = HJ.huntFit(z, p.lv);
      const fitTxt = fit === 'good' ? '적합' : fit === 'warn' ? '주의' : '고위험';
      const isCur = z.id === cur;
      const def = HJ.huntDef(z);
      rows += '<div class="hunt-row' + (isCur ? ' cur' : '') + '">' +
        '<span class="hunt-no">' + z.id + '</span>' +
        '<span class="hunt-info"><b>' + z.icon + ' ' + U.esc(z.name) + (isCur ? ' <span class="hunt-cur-tag">사냥 중</span>' : '') + '</b>' +
        '<small>' + U.esc(z.mob) + ' · HP ' + U.fmt(def.hp) + ' · EXP ' + U.fmt(def.exp) + ' · 🪙 ' + U.fmt(def.coins) + '</small></span>' +
        '<span class="hunt-lv ' + fit + '">Lv.' + z.lvMin + '~' + z.lvMax + ' · ' + fitTxt + '</span>' +
        '<button class="btn ' + (isCur ? 'sec' : 'green') + ' sm hunt-go" data-hunt="' + z.id + '">' + (isCur ? '재입장' : '입장') + '</button>' +
        '</div>';
    });
    const hz = HJ.huntZoneOf(cur);
    const fitCur = HJ.huntFit(hz, p.lv);
    const fitCurTxt = fitCur === 'good' ? '적합' : fitCur === 'warn' ? '주의' : '고위험';
    const html = mHead('⛰️', '사냥터 25', '산 속 사냥터 25군데 · Lv.1~6 → Lv.95~100 · 현재 Lv.' + p.lv) +
      '<div class="hunt-head"><span>지금 사냥 중: <b>#' + hz.id + ' ' + U.esc(hz.name) + '</b> (Lv.' + hz.lvMin + '~' + hz.lvMax + ')</span><span class="hunt-lv ' + fitCur + '">' + fitCurTxt + '</span></div>' +
      '<div class="note">입장하면 몬스터 이름·레벨·HP·공격력·EXP·코인이 전부 바뀌고 새 몬스터 12마리가 즉시 출현합니다! 색: 초록=적합 · 주황=주의 · 빨강=고위험</div>' +
      '<div class="hunt-list">' + rows + '</div>' +
      '<div class="m-actions"><button class="btn sec" data-close>닫기</button></div>';
    openModal(html, { kind: 'hunt', onMount: function (card) {
      card.querySelectorAll('[data-hunt]').forEach(function (b) {
        b.addEventListener('click', function () { enterHuntZone(Number(b.dataset.hunt)); });
      });
    } });
  }
  function enterHuntZone(id) {
    const p = state.player; if (!p) return;
    const z = HJ.huntZoneOf(id);
    state.activeHunt = z.id;
    p.huntZone = z.id;
    const mq = ensureMQ();
    if (z.id === 1) mq.visited1 = true;
    const placed = spawnHuntMonsters();
    const tz = HJ.ZONES.slime;
    p.x = tz.x; p.y = tz.y + tz.ry * 0.68;
    state.camera.x = p.x; state.camera.y = p.y - 24;
    state.moveTarget = null; state.talkTarget = null;
    state.fishing.state = 'idle';
    closeModal(true);
    HJ.Audio.play('quest');
    banner('⛰️ #' + z.id + ' ' + z.name, '<small>Lv.' + z.lvMin + '~' + z.lvMax + ' · ' + U.esc(z.mob) + ' ' + placed + '마리 출현!</small>', 'blue');
    toast('⛰️ #' + z.id + ' ' + z.name + ' 입장! (Lv.' + z.lvMin + '~' + z.lvMax + ')', 'good');
    addFx({ type: 'ring', layer: 'ground', x: p.x, y: p.y, r0: 16, r1: 150, dur: 0.55, color: '#7dd3fc', lw: 7 });
    addFx({ type: 'pillar', layer: 'air', x: p.x, y: p.y, color: 'rgba(125,211,252,0.8)', w: 30, dur: 0.7 });
    state.cloudDirty = true;
    save(true);
    syncHud();
  }

  function onJobChanged(job, hall, wasNew) {
    const p = state.player;
    calcStats(true);
    refreshSkillButton();
    HJ.Audio.play('job');
    const cl = HJ.CLUSTERS[p.town];
    banner('전직 완료!', '<small>' + U.esc(p.name) + ' → ' + job.icon + ' ' + job.name + ' (' + job.subtitle + ')</small>', 'gold');
    addFx({ type: 'pillar', layer: 'air', x: p.x, y: p.y, color: 'rgba(253,224,71,0.85)', w: 32, dur: 0.8 });
    addFx({ type: 'ring', layer: 'ground', x: p.x, y: p.y, r0: 16, r1: 140, dur: 0.55, color: job.color, lw: 8 });
    burst(p.x, p.y - 40, 24, job.color, 220);
    const sysText = '🎉 ' + p.name + '님이 ' + job.icon + ' ' + job.name + '로 전직했습니다!';
    sendNet('sys', { text: sysText, tone: 'gold' });
    addChat({ sys: true, text: sysText });
    syncNetMeta();
    broadcastPos(true);
    pushCloud();
    openJobUp(job, hall);
  }

  function openJobUp(job, hall) {
    const p = state.player;
    const tierName = job.tier === 0 ? '초보자' : job.tier === 1 ? '1차 직업' : '2차 · 히든';
    const html = mHead('🎉', '전직 완료!', U.esc(hall ? hall.npcName + ' : ' + hall.lines.complete : '')) +
      '<div class="job-hero"><div class="ji">' + job.icon + '</div><div><div class="jn" style="color:' + job.color + '">' + job.name + ' <span class="mini-tag">' + tierName + '</span></div><div class="jd">' + U.esc(job.desc) + '</div></div></div>' +
      '<div class="job-skill">' +
      '<div class="skill-line"><b>' + job.skill.icon + ' ' + job.skill.name + '</b> <span class="mini-tag">Q · 쿨 ' + job.skill.cd + '초</span><br>' + U.esc(job.skill.desc) + '</div>' +
      '<div class="skill-line"><b>패시브 — ' + U.esc(job.passive.name) + '</b><br>' + U.esc(job.passive.desc) + '</div>' +
      '<div class="skill-line">현재 스탯: 공격력 <b>' + p.atk + '</b> · 최대 HP <b>' + p.maxHp + '</b> · 이동속도 <b>' + p.spd + '</b> · 치명타 <b>' + Math.round(p.crit * 100) + '%</b></div>' +
      '</div>' +
      '<div class="m-actions"><button class="btn" data-close>좋아, 나가자!</button></div>';
    openModal(html, { kind: 'jobup' });
  }

  function talkTownNpc(n) {
    const p = state.player;
    const line = Math.random() < 0.65 ? n.quip : n.quip2;
    HJ.Audio.play('open');
    const html = mHead('💬', U.esc(n.name), U.esc(n.job) + ' · ' + U.esc(n.town) + (n.townType === 'sat' ? ' (위성 마을)' : ' (허브 마을)')) +
      '<div class="npc-top"><div class="npc-face">🙂</div><div><div class="npc-name">' + U.esc(n.name) + '</div><div class="npc-hall">' + U.esc(n.job) + '</div></div></div>' +
      '<div class="bubble">"' + U.esc(line) + '"</div>' +
      '<div class="m-actions"><button class="btn" data-close>ㅋㅋㅋ</button></div>';
    openModal(html, { kind: 'tnpc' });
  }

  /* =========================================================
     직업 도감 · 랭킹 · 설정 · 도움말
     ========================================================= */
  function openCodex() {
    const p = state.player;
    let cards = '';
    HJ.JOB_ORDER.forEach(function (jid) {
      const j = HJ.JOBS[jid];
      const hall = HJ.hallByJob(jid);
      const cur = p.job === jid, done = !!p.cleared[jid];
      const locked = !cur && !done && hall && p.lv < hall.reqLv;
      const tierName = j.tier === 0 ? '초보자' : j.tier === 1 ? '1차' : '2차·히든';
      let st = cur ? '⭐ 현재 직업' : done ? '✅ 해금됨' : locked ? '🔒 Lv.' + hall.reqLv + ' 필요' : (hall ? '🟡 도전 가능' : '🔒 잠김');
      cards += '<button class="codex-card ' + (cur ? 'cur' : done ? 'done' : locked ? 'locked' : '') + '" data-job="' + jid + '">' +
        '<div class="cc-top"><span class="cc-ico">' + j.icon + '</span><span class="cc-name" style="color:' + j.color + '">' + j.name + '</span></div>' +
        '<div class="cc-meta">' + tierName + (hall ? ' · ' + hall.name + ' (Lv.' + hall.reqLv + '+)' : ' · 시작 직업') + '<br>' + j.skill.icon + ' ' + j.skill.name + '</div>' +
        '<div class="cc-state">' + st + '</div></button>';
    });
    const html = mHead('📖', '직업 도감', '총 ' + HJ.JOB_ORDER.length + '개 직업 · 해금 ' + (Object.keys(p.cleared).filter(function (k) { return p.cleared[k]; }).length) + ' / ' + HJ.HALLS.length + ' 전직소') +
      '<div class="codex-grid">' + cards + '</div>' +
      '<div class="m-actions"><button class="btn" data-close>닫기</button></div>';
    openModal(html, { kind: 'codex', onMount: function (card) {
      card.querySelectorAll('[data-job]').forEach(function (el) {
        el.addEventListener('click', function () { const j = HJ.JOBS[el.dataset.job]; toast(j.icon + ' ' + j.name + ' — ' + j.skill.name + ' / ' + j.passive.name + ' (' + j.passive.desc + ')', 'gold'); });
      });
    } });
  }

  function openRank() {
    const p = state.player;
    state.rankLoading = true;
    const html = mHead('🏆', '환장 랭킹', '레벨·경험치 순위 · 실시간 접속 ' + state.net.online + '명') +
      '<div id="rankBody"><div class="empty-note">랭킹 불러오는 중...</div></div>' +
      '<div class="m-actions"><button class="btn sec" id="rankRefresh">🔄 새로고침</button><button class="btn" data-close>닫기</button></div>';
    openModal(html, { kind: 'rank', onMount: function (card) {
      card.querySelector('#rankRefresh').addEventListener('click', function () { fillRank(); });
      fillRank();
    } });
  }
  function fillRank() {
    const p = state.player;
    const body = $('rankBody'); if (!body) return;
    const score = function (lv, exp) { return lv * 100000 + exp; };
    const render = function (rows, cloudOk) {
      let html = '';
      if (!cloudOk) html += '<div class="empty-note" style="padding:4px 0 8px">☁️ 클라우드 랭킹은 아직 준비 중이에요 (로컬 기록만 표시)</div>';
      const list = rows.slice(0, 20);
      if (!list.length) html += '<div class="empty-note">아직 랭킹이 비어 있어요!</div>';
      list.forEach(function (r, i) {
        const job = HJ.JOBS[r.job] || HJ.JOBS.baesu;
        const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1);
        html += '<div class="rank-row ' + (r.me ? 'me' : '') + '"><span class="rank-no">' + medal + '</span><span class="rank-name">' + U.esc(r.name) + ' <span class="mini-tag" style="color:' + job.color + ';border-color:' + job.color + '">' + job.icon + ' ' + job.name + '</span></span>' +
          '<span class="rank-exp">Lv.' + r.lv + ' / ' + HJ.MAX_LEVEL + ' · ' + U.fmt(r.exp) + ' EXP</span></div>';
      });
      body.innerHTML = html;
    };
    const meRow = { me: true, name: p.name, job: p.job, lv: p.lv, exp: p.exp, score: score(p.lv, p.exp) };
    HJ.Net.fetchRankings().then(function (rows) {
      const b = $('rankBody'); if (!b) return;
      if (!rows) {
        render([meRow], false);
        return;
      }
      const list = rows.map(function (r) {
        return { name: r.nickname || '???', job: r.job || 'baesu', lv: r.level || 1, exp: r.exp || 0, score: score(r.level || 1, (r.exp || 0) % 100000), key: r.account_key, me: r.account_key === state.accountKey };
      });
      const mine = list.find(function (r) { return r.me; });
      if (!mine) list.push(meRow);
      list.sort(function (a, b2) { return b2.score - a.score; });
      render(list, true);
    });
  }

  function saveSettings() {
    try { localStorage.setItem(CFG.settingsKey, JSON.stringify(state.settings)); } catch (e) { /* ignore */ }
  }
  function openSettings() {
    const p = state.player; const job = HJ.JOBS[p.job];
    const mins = Math.floor(p.stats.playTime / 60);
    const statusTxt = state.net.status === 'online' ? '🟢 실시간 연결됨 (Supabase Realtime)' : state.net.status === 'local' ? '🟡 로컬 모드 (BroadcastChannel 폴백)' : '⚪ 연결 중...';
    const cloudTxt = state.net.cloud === 'ok' ? '☁️ 클라우드 저장 중' : state.net.cloud === 'missing' ? '💾 로컬 저장 (SQL 테이블 준비 전)' : state.net.cloud === 'error' ? '⚠️ 클라우드 오류 (로컬 저장)' : '—';
    const html = mHead('⚙️', '설정', '환장 온라인 RPG v' + CFG.version) +
      '<div class="set-row"><div>🔊 효과음<small>버튼 · 전투 · 낚시 사운드</small></div><button class="switch ' + (state.settings.sound ? 'on' : '') + '" id="setSound" aria-label="소리"></button></div>' +
      '<div class="set-row"><div>💬 자동 전투<small>근처 몬스터를 자동으로 공격</small></div><button class="switch ' + (state.autoBattle ? 'on' : '') + '" id="setAuto" aria-label="자동 전투"></button></div>' +
      '<div class="section-label">내 정보</div>' +
      '<div class="kv"><div>닉네임<b>' + U.esc(p.name) + '</b></div><div>직업<b style="color:' + job.color + '">' + job.icon + ' ' + job.name + '</b></div>' +
      '<div>레벨<b>Lv.' + p.lv + ' / ' + HJ.MAX_LEVEL + '</b></div><div>코인<b>🪙 ' + U.fmt(p.coins) + '</b></div>' +
      '<div>처치한 몬스터<b>' + U.fmt(p.stats.kills) + '마리</b></div><div>낚은 물고기<b>' + U.fmt(p.stats.fishCaught) + '마리</b></div>' +
      '<div>플레이 시간<b>' + mins + '분</b></div><div>계정 키<b style="font-size:10px">' + String(state.accountKey || '').slice(0, 16) + '…</b></div></div>' +
      '<div class="section-label">연결</div>' +
      '<div class="gear-row"><span class="gi">📡</span><span class="gname">' + statusTxt + '<span class="gdesc">' + cloudTxt + ' · 온라인 ' + state.net.online + '명</span></span></div>' +
      '<div class="m-actions" style="justify-content:space-between">' +
      '<button class="btn sec sm" id="setHelp">📌 조작법</button>' +
      '<span style="flex:1"></span>' +
      '<button class="btn sec sm" id="setSwitch">🔄 계정 전환</button>' +
      '<button class="btn sm" id="setReset" style="background:linear-gradient(180deg,#fca5a5,#dc2626);color:#fff">캐릭터 초기화</button>' +
      '</div>';
    openModal(html, { kind: 'settings', onMount: function (card) {
      card.querySelector('#setSound').addEventListener('click', function () {
        state.settings.sound = !state.settings.sound;
        HJ.Audio.setEnabled(state.settings.sound);
        saveSettings();
        openSettings();
      });
      card.querySelector('#setAuto').addEventListener('click', function () { toggleAuto(); openSettings(); });
      card.querySelector('#setHelp').addEventListener('click', function () { openHelp(); });
      card.querySelector('#setSwitch').addEventListener('click', function () {
        try { localStorage.removeItem('hwanjang_rpg_last_key'); } catch (e) { /* ignore */ }
        HJ.Net.disconnect();
        state.netInitialized = false;
        if (state.player) { state.player = null; }
        closeModal(true);
        openOnboarding('다른 계정의 실명·닉네임·성별을 입력해 주세요.');
      });
      card.querySelector('#setReset').addEventListener('click', function () {
        if (!window.confirm('정말 캐릭터를 초기화할까요? (Lv·직업·코인·아이템 모두 사라집니다)')) return;
        const p = state.player; const nm = p.name, gd = p.gender;
        const np = defaultPlayer(); np.name = nm; np.gender = gd;
        try { localStorage.removeItem(saveKeyOf(state.accountKey)); } catch (e) { /* ignore */ }
        setPlayer(np);
        initWorldForPlayer();
        refreshSkillButton();
        closeModal(true);
        save(true);
        pushCloud();
        broadcastPos(true);
        toast('🔄 캐릭터를 초기화했어요. Lv.1 백수로 다시 시작!', 'good');
      });
    } });
  }

  function openHelp() {
    const html = mHead('📌', '환장 게시판 — 조작법', '처음이면 여기만 읽어도 OK') +
      '<div class="m-body">' +
      '<div class="skill-line"><b>🚶 이동</b><br>PC: <b>WASD / 방향키</b> · 화면 클릭 이동 · 모바일: <b>터치 조이스틱</b></div>' +
      '<div class="skill-line" style="margin-top:6px"><b>⚔️ 공격</b><br>PC: <b>Space</b> · 모바일: ⚔️ 버튼 · 자동 전투 ON 시 근처 몬스터를 자동 공격</div>' +
      '<div class="skill-line" style="margin-top:6px"><b>✨ 스킬</b><br>PC: <b>Q</b> · 모바일: 스킬 버튼 · 직업마다 고유 스킬과 쿨다운!</div>' +
      '<div class="skill-line" style="margin-top:6px"><b>💬 대화 / 상호작용</b><br>PC: <b>E</b> · NPC 근처에서 뜨는 노란 버튼 · NPC를 클릭해도 걸어가서 대화!</div>' +
      '<div class="skill-line" style="margin-top:6px"><b>🏫 전직</b><br>전직소의 <b>전직관</b>에게 퀘스트 수령 → 클리어 → 돌아와 <b>전직!</b> (퀘스트는 한 번에 하나)</div>' +
      '<div class="skill-line" style="margin-top:6px"><b>✂️ 미용실</b> · <b>🎣 낚시터</b> · <b>🏪 만물상</b> · <b>🧳 떠돌이 상인</b> · <b>🚌 환장 순환 버스</b><br>마을 곳곳에 있어요! 버스로 10개 허브 마을을 돌아다니면 30개 마을·320명 NPC를 만날 수 있어요.</div>' +
      '<div class="skill-line" style="margin-top:6px"><b>👑 월드 보스</b><br>남쪽 <b>환장 보스 아레나</b>의 환장 슬라임 킹을 잡으면 큰 보상! 한 대만 때려도 참전 인정.</div>' +
      '</div>' +
      '<div class="m-actions"><button class="btn" data-close>알겠어!</button></div>';
    openModal(html, { kind: 'help' });
  }

  /* =========================================================
     가방 · 아이템 사용
     ========================================================= */
  function toggleAuto() {
    state.autoBattle = !state.autoBattle;
    HJ.Audio.play('click');
    toast(state.autoBattle ? '🤖 자동 전투 ON' : '✋ 자동 전투 OFF', '');
    hudCache.auto = null;
  }
  function usePotion() {
    const p = state.player; if (!p || p.dead || state.modal) return;
    if (p.hp >= p.maxHp - 0.5) { toast('HP가 이미 가득해요!', ''); return; }
    if ((p.inv.potion_red || 0) > 0) useItem('potion_red');
    else if ((p.inv.potion_gukbap || 0) > 0) useItem('potion_gukbap');
    else { toast('포션이 없어요! 만물상 사장에게서 구매하세요 🧪', 'bad'); HJ.Audio.play('error'); }
  }
  function useItem(id) {
    const p = state.player; const cnt = p.inv[id] || 0;
    if (cnt <= 0) return;
    const meta = HJ.CONSUMABLES[id]; if (!meta) return;
    let consumed = true;
    if (meta.use === 'heal') {
      if (p.hp >= p.maxHp - 0.5) { toast('HP가 이미 가득해요!', ''); return; }
      const heal = Math.round(p.maxHp * meta.power);
      p.hp = Math.min(p.maxHp, p.hp + heal);
      addFloat(p.x, p.y - 66, '+' + heal + ' HP', '#4ade80', 16);
      addFx({ type: 'ring', layer: 'ground', x: p.x, y: p.y, r0: 10, r1: 70, dur: 0.45, color: '#4ade80', lw: 5 });
      HJ.Audio.play('heal');
    } else if (meta.use === 'buff_atk') {
      p.buffUntil = state.t + 60; toast('📜 공격력 +30% (60초)', 'good'); HJ.Audio.play('quest');
      addFloat(p.x, p.y - 70, 'ATK UP!', '#f97316', 18);
    } else if (meta.use === 'buff_exp') {
      p.expUntil = state.t + 60; toast('🥤 경험치 2배 (60초)', 'good'); HJ.Audio.play('quest');
      addFloat(p.x, p.y - 70, 'EXP ×2!', '#7dd3fc', 18);
    } else if (meta.use === 'chip') {
      if (p.chips >= 10) { toast('강화 칩은 최대 10개까지 사용했어요!', 'bad'); return; }
      p.chips++; calcStats(false);
      toast('🔩 영구 공격력 +3! (' + p.chips + '/10 · 공격력 ' + p.atk + ')', 'gold');
      HJ.Audio.play('levelup');
    } else if (meta.use === 'lucky') {
      openLuckyBox(id);
    }
    if (consumed) {
      p.inv[id] = cnt - 1;
      if (p.inv[id] <= 0) delete p.inv[id];
      state.cloudDirty = true; save(true);
    }
  }
  function openLuckyBox(id) {
    const p = state.player;
    const r = Math.random();
    let msg, kind = 'gold';
    if (r < 0.30) { const c = U.randInt(150, 420); p.coins += c; msg = '💸 ' + c + ' 코인!'; }
    else if (r < 0.50) { p.inv.potion_red = (p.inv.potion_red || 0) + 2; msg = '🧪 빨간 포션 × 2'; }
    else if (r < 0.64) { p.inv.scroll_atk = (p.inv.scroll_atk || 0) + 1; msg = '📜 공격력 스크롤 × 1'; }
    else if (r < 0.75) { p.inv.chip = (p.inv.chip || 0) + 1; msg = '🔩 강화 칩 × 1'; }
    else if (r < 0.85) { const c = U.randInt(800, 1800); p.coins += c; msg = '💰 대박! ' + c + ' 코인!!'; }
    else if (r < 0.92) { p.inv.potion_gukbap = (p.inv.potion_gukbap || 0) + 1; msg = '🍲 국밥 포션 × 1'; }
    else { msg = '🕶️ 꽝! 안경을 잃어버렸다... (아무 일도 없었다)'; kind = 'bad'; }
    toast('🎁 럭키 박스: ' + msg, kind);
    addFloat(p.x, p.y - 74, msg.slice(0, 14), kind === 'bad' ? '#f87171' : '#fde047', 17, 1.4);
    HJ.Audio.play(kind === 'bad' ? 'error' : 'coin');
  }
  function sellTotal() {
    const p = state.player; let total = 0, n = 0;
    Object.keys(p.inv).forEach(function (id) {
      const meta = HJ.getItemMeta(id);
      if (!meta || !meta.sell) return;
      const c = p.inv[id]; if (!c) return;
      total += meta.sell * c; n += c;
    });
    return { total: total, n: n };
  }
  function sellItem(id, qty) {
    const p = state.player; const cnt = p.inv[id] || 0; if (cnt <= 0) return 0;
    const meta = HJ.getItemMeta(id); if (!meta || !meta.sell) return 0;
    const n = qty === 'all' ? cnt : Math.min(cnt, Math.max(1, qty | 0));
    const gain = meta.sell * n;
    p.coins += gain; p.stats.totalSold += gain;
    p.inv[id] = cnt - n; if (p.inv[id] <= 0) delete p.inv[id];
    HJ.Audio.play('coin');
    addFloat(p.x, p.y - 64, '+₩' + U.fmt(gain), '#fde047', 15);
    state.cloudDirty = true; save(true);
    return gain;
  }

  function openBag() {
    const p = state.player; const job = HJ.JOBS[p.job];
    const w = HJ.GEAR.weapon[p.gear.weapon], a = HJ.GEAR.armor[p.gear.armor], rd = HJ.GEAR.rod[p.gear.rod];
    let html = mHead('🎒', '내 가방', U.esc(p.name) + ' · ' + job.icon + ' ' + job.name + ' · Lv.' + p.lv + ' / ' + HJ.MAX_LEVEL) +
      '<div class="coin-line"><span>보유 코인</span><b>🪙 ' + U.fmt(p.coins) + '</b></div>';
    html += '<div class="section-label">장비</div><div class="bag-grid">' +
      '<div class="gear-row"><span class="gi">' + w.icon + '</span><span class="gname">' + w.name + '<span class="gdesc">' + w.desc + '</span></span></div>' +
      '<div class="gear-row"><span class="gi">' + a.icon + '</span><span class="gname">' + a.name + '<span class="gdesc">' + a.desc + '</span></span></div>' +
      '<div class="gear-row"><span class="gi">' + rd.icon + '</span><span class="gname">' + rd.name + '<span class="gdesc">' + rd.desc + '</span></span></div>' +
      '</div>';
    // 소비 아이템
    const cons = Object.keys(HJ.CONSUMABLES).filter(function (id) { return (p.inv[id] || 0) > 0; });
    html += '<div class="section-label">소비 · 사용 아이템</div>';
    if (!cons.length) html += '<div class="empty-note" style="padding:6px">없음 — 🏪 만물상 사장이나 🧳 떠돌이 상인에게서 구매하세요!</div>';
    cons.forEach(function (id) {
      const m = HJ.CONSUMABLES[id];
      html += '<div class="shop-item"><div class="shop-ico">' + m.icon + '</div><div class="shop-info"><div class="shop-name">' + m.name + ' <span class="mini-tag">×' + p.inv[id] + '</span></div><div class="shop-desc">' + m.desc + '</div></div>' +
        '<div class="shop-side"><button class="btn sm green" data-use="' + id + '">사용</button></div></div>';
    });
    // 전리품 · 물고기
    const sellables = Object.keys(p.inv).filter(function (id) { const m = HJ.getItemMeta(id); return m && m.sell && (p.inv[id] || 0) > 0; });
    html += '<div class="section-label">전리품 · 낚은 물고기 (만물상에서 판매 가능)</div>';
    if (!sellables.length) html += '<div class="empty-note" style="padding:6px">아직 판매할 아이템이 없어요. 사냥·낚시를 해보세요!</div>';
    else {
      html += '<div class="bag-grid">';
      sellables.forEach(function (id) {
        const m = HJ.getItemMeta(id);
        html += '<div class="gear-row"><span class="gi">' + (m.icon || '📦') + '</span><span class="gname">' + m.name + ' <span class="mini-tag">×' + p.inv[id] + '</span><span class="gdesc">개당 ₩' + U.fmt(m.sell) + '</span></span></div>';
      });
      const st = sellTotal();
      html += '</div><div class="coin-line" style="margin-top:8px"><span>모두 팔면</span><b>🪙 ' + U.fmt(st.total) + '</b></div>';
    }
    // 버프 상태
    const now = state.t;
    const buffs = [];
    if (now < p.buffUntil) buffs.push('📜 공격력 +30% (' + Math.ceil(p.buffUntil - now) + '초)');
    if (now < p.expUntil) buffs.push('🥤 경험치 2배 (' + Math.ceil(p.expUntil - now) + '초)');
    if (now < p.spdUntil) buffs.push('💨 이동속도 +60% (' + Math.ceil(p.spdUntil - now) + '초)');
    if (buffs.length) html += '<div class="quest-box" style="margin-top:10px">' + buffs.join('<br>') + '</div>';
    const st2 = sellTotal();
    html += '<div class="m-actions"><button class="btn sec" data-close>닫기</button>' + (st2.total > 0 ? '<span style="flex:1"></span><button class="btn sm gold" style="background:linear-gradient(180deg,#ffe066,#f59e0b);color:#3b1c00" id="bagSellHint">🛒 만물상에서 모두 팔기</button>' : '') + '</div>';
    openModal(html, { kind: 'bag', onMount: function (card) {
      card.querySelectorAll('[data-use]').forEach(function (b) {
        b.addEventListener('click', function () { useItem(b.dataset.use); openBag(); });
      });
      const hint = card.querySelector('#bagSellHint');
      if (hint) hint.addEventListener('click', function () { toast('🏪 환장 광장의 만물상 사장에게 가서 [판매] 탭을 열어보세요!', ''); });
    } });
  }

  /* =========================================================
     상점 (마을 만물상 · 떠돌이 상인)
     ========================================================= */
  function openShop(mode) {
    state.shop = { mode: mode, tab: 'buy' };
    renderShop();
  }
  function gearRow(slot, tier, price, dealId) {
    const p = state.player; const g = HJ.GEAR[slot][tier];
    const owned = p.gear[slot] >= tier;
    let tag = '';
    if (p.gear[slot] === tier) tag = '<span class="mini-tag on">장착 중</span>';
    else if (owned) tag = '<span class="mini-tag">하위 보유</span>';
    const can = !owned && p.coins >= price;
    const label = slot === 'weapon' ? '무기' : slot === 'armor' ? '방어구' : '낚싯대';
    let btn;
    if (owned) btn = '<span class="mini-tag">' + (p.gear[slot] === tier ? '사용 중' : '보유') + '</span>';
    else btn = '<button class="btn sm ' + (can ? 'green' : 'sec') + '" data-gear="' + slot + ':' + tier + '" ' + (can ? '' : 'disabled') + '>구매</button>';
    let priceHtml = '₩' + U.fmt(price);
    if (dealId) {
      const deal = HJ.ROAMER_DEALS.find(function (d) { return d.id === dealId; });
      if (deal) priceHtml = '<span class="was">₩' + U.fmt(deal.base) + '</span> ₩' + U.fmt(price);
    }
    return '<div class="shop-item"><div class="shop-ico">' + g.icon + '</div><div class="shop-info"><div class="shop-name">' + g.name + ' ' + tag + ' <span class="mini-tag">' + label + ' ' + tier + '단계</span></div><div class="shop-desc">' + g.desc + '</div></div>' +
      '<div class="shop-side"><span class="shop-price">' + priceHtml + '</span>' + btn + '</div></div>';
  }
  function itemRow(id, price, qty, dealId) {
    const p = state.player; const m = HJ.CONSUMABLES[id]; if (!m) return '';
    const can = p.coins >= price;
    let priceHtml = '₩' + U.fmt(price);
    if (dealId) { const deal = HJ.ROAMER_DEALS.find(function (d) { return d.id === dealId; }); if (deal) priceHtml = '<span class="was">₩' + U.fmt(deal.base) + '</span> ₩' + U.fmt(price); }
    const nm = (qty || 1) > 1 ? m.name + ' × ' + qty : m.name;
    return '<div class="shop-item"><div class="shop-ico">' + m.icon + '</div><div class="shop-info"><div class="shop-name">' + nm + ' <span class="mini-tag">보유 ' + (p.inv[id] || 0) + '</span></div><div class="shop-desc">' + m.desc + '</div></div>' +
      '<div class="shop-side"><span class="shop-price">' + priceHtml + '</span><button class="btn sm ' + (can ? 'green' : 'sec') + '" data-item="' + id + ':' + price + ':' + (qty || 1) + '" ' + (can ? '' : 'disabled') + '>구매</button></div></div>';
  }
  function renderShop() {
    const sh = state.shop; if (!sh) return;
    const p = state.player;
    if (sh.mode === 'village') {
      let html = mHead('🏪', '마을 만물상', '만물상 사장: "필요한 게 없으면 없게 두지! 거의 다 있다!"') +
        '<div class="coin-line"><span>내 코인</span><b>🪙 ' + U.fmt(p.coins) + '</b></div>' +
        '<div class="bag-tabs"><button class="tab ' + (sh.tab === 'buy' ? 'on' : '') + '" data-tab="buy">🛒 구매</button><button class="tab ' + (sh.tab === 'sell' ? 'on' : '') + '" data-tab="sell">💰 판매</button></div>';
      if (sh.tab === 'buy') {
        html += '<div class="section-label">🧪 소모품</div>' + itemRow('potion_red', 120, 1) + itemRow('potion_gukbap', 320, 1) + itemRow('scroll_atk', 400, 1);
        html += '<div class="section-label">🎣 낚싯대 (희귀 물고기 확률 UP!)</div>' + [1, 2, 3].map(function (t) { return gearRow('rod', t, HJ.GEAR.rod[t].price); }).join('');
        html += '<div class="section-label">⚔️ 무기</div>' + [1, 2, 3, 4].map(function (t) { return gearRow('weapon', t, HJ.GEAR.weapon[t].price); }).join('');
        html += '<div class="section-label">🛡️ 방어구</div>' + [1, 2, 3].map(function (t) { return gearRow('armor', t, HJ.GEAR.armor[t].price); }).join('');
        html += '<div class="note">🧳 떠돌이 상인(마을과 사냥터를 돌아다님)에게 더 싼 한정 특가가 있어요!</div>';
      } else {
        const sellables = Object.keys(p.inv).filter(function (id) { const m = HJ.getItemMeta(id); return m && m.sell && (p.inv[id] || 0) > 0; });
        const st = sellTotal();
        html += '<div class="coin-line"><span>판매 가능한 아이템 ' + st.n + '개</span><b>총 🪙 ' + U.fmt(st.total) + '</b></div>';
        if (!sellables.length) html += '<div class="empty-note">팔 게 없어요! 사냥으로 전리품을 모으거나 🎣 낚시를 해보세요.</div>';
        sellables.forEach(function (id) {
          const m = HJ.getItemMeta(id);
          const isFish = !!HJ.FISH.find(function (f) { return f.id === id; });
          html += '<div class="shop-item"><div class="shop-ico">' + (m.icon || '📦') + '</div><div class="shop-info"><div class="shop-name">' + m.name + ' <span class="mini-tag">×' + p.inv[id] + '</span>' + (isFish ? ' <span class="mini-tag">물고기</span>' : '') + '</div><div class="shop-desc">개당 ₩' + U.fmt(m.sell) + ' · 합계 ₩' + U.fmt(m.sell * p.inv[id]) + '</div></div>' +
            '<div class="shop-side"><button class="btn sm sec" data-sell="' + id + ':1">1개</button><button class="btn sm green" data-sell="' + id + ':all">전부</button></div></div>';
        });
        if (st.total > 0) html += '<div class="m-actions" style="margin-top:8px"><button class="btn" id="sellAllBtn">💰 모두 팔기 (+₩' + U.fmt(st.total) + ')</button></div>';
      }
      html += '<div class="m-actions"><button class="btn sec" data-close>닫기</button></div>';
      openModal(html, { kind: 'shop', onMount: function (card) {
        card.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { state.shop.tab = b.dataset.tab; HJ.Audio.play('click'); renderShop(); }); });
        card.querySelectorAll('[data-gear]').forEach(function (b) {
          b.addEventListener('click', function () {
            const parts = b.dataset.gear.split(':'); const slot = parts[0], tier = +parts[1];
            if (buyGear(slot, tier, HJ.GEAR[slot][tier].price)) renderShop();
          });
        });
        card.querySelectorAll('[data-item]').forEach(function (b) {
          b.addEventListener('click', function () {
            const parts = b.dataset.item.split(':');
            if (buyItem(parts[0], +parts[1], +parts[2])) renderShop();
          });
        });
        card.querySelectorAll('[data-sell]').forEach(function (b) {
          b.addEventListener('click', function () {
            const parts = b.dataset.sell.split(':');
            sellItem(parts[0], parts[1] === 'all' ? 'all' : 1);
            renderShop();
          });
        });
        const all = card.querySelector('#sellAllBtn');
        if (all) all.addEventListener('click', function () {
          const st = sellTotal();
          if (st.total <= 0) return;
          Object.keys(p.inv).forEach(function (id) { const m = HJ.getItemMeta(id); if (m && m.sell) sellItem(id, 'all'); });
          toast('💰 모두 팔기 완료! +₩' + U.fmt(st.total), 'gold');
          renderShop();
        });
      } });
    } else {
      // 떠돌이 상인
      const offers = state.roamerStock.offers;
      const secLeft = 60 - Math.floor((Date.now() % 60000) / 1000);
      const quips = ['쉿... 오늘만 이 가격이오. 내일은 나도 모르오.', '보따리 안엔 없는 게 없지... 있긴 있소, 다만 비쌀 뿐.', '지나가다 사가시오! 재고 소진되면 끝이오!', '이건 진짜야. 내가 판 거야. 모르지.'];
      const quip = quips[Math.floor(Date.now() / 60000) % quips.length];
      let html = mHead('🧳', '수상한 보따리상', '오늘의 한정 특가 · 재고 소진 또는 ' + secLeft + '초 뒤 갱신') +
        '<div class="bubble">"' + quip + '"</div>' +
        '<div class="coin-line" style="margin-top:8px"><span>내 코인</span><b>🪙 ' + U.fmt(p.coins) + '</b></div>';
      if (!offers.length) html += '<div class="empty-note">오늘의 특가는 매진됐어요! 잠시 후 다시 오세요.</div>';
      offers.forEach(function (o) {
        const d = o.deal;
        let priceHtml = '<span class="was">₩' + U.fmt(d.base) + '</span> ₩' + U.fmt(d.price);
        let name, desc, icon, btn;
        if (d.kind === 'gear') {
          const g = HJ.GEAR[d.gear][d.tier];
          const owned = p.gear[d.gear] >= d.tier;
          name = g.name + ' <span class="mini-tag hot">' + Math.round((1 - d.price / d.base) * 100) + '% 할인</span>';
          desc = g.desc + ' · 재고 ' + o.stock;
          icon = g.icon;
          const can = o.stock > 0 && !owned && p.coins >= d.price;
          btn = owned ? '<span class="mini-tag on">이미 보유/장착</span>' : '<button class="btn sm ' + (can ? 'green' : 'sec') + '" data-deal="' + d.id + '" ' + (can ? '' : 'disabled') + '>' + (o.stock <= 0 ? '매진' : '구매') + '</button>';
        } else {
          const m = HJ.CONSUMABLES[d.item];
          name = (d.kind === 'pack' ? m.name + ' × ' + d.qty : m.name) + ' <span class="mini-tag hot">' + Math.round((1 - d.price / d.base) * 100) + '% 할인</span>';
          desc = m.desc + ' · 재고 ' + o.stock;
          icon = m.icon;
          const can = o.stock > 0 && p.coins >= d.price;
          btn = '<button class="btn sm ' + (can ? 'green' : 'sec') + '" data-deal="' + d.id + '" ' + (can ? '' : 'disabled') + '>' + (o.stock <= 0 ? '매진' : '구매') + '</button>';
        }
        html += '<div class="shop-item"><div class="shop-ico">' + icon + '</div><div class="shop-info"><div class="shop-name">' + name + '</div><div class="shop-desc">' + desc + '</div></div>' +
          '<div class="shop-side"><span class="shop-price">' + priceHtml + '</span>' + btn + '</div></div>';
      });
      html += '<div class="note">💰 판매는 환장 광장의 만물상 사장에게! · 재고는 매분 갱신됩니다.</div>';
      html += '<div class="m-actions"><button class="btn" data-close>다음에 또 보자!</button></div>';
      openModal(html, { kind: 'shop', onMount: function (card) {
        card.querySelectorAll('[data-deal]').forEach(function (b) {
          b.addEventListener('click', function () { if (buyDeal(b.dataset.deal)) renderShop(); });
        });
      } });
    }
  }
  function buyGear(slot, tier, price) {
    const p = state.player; const g = HJ.GEAR[slot][tier];
    if (p.gear[slot] >= tier) { toast('이미 더 좋거나 같은 장비를 착용 중이에요.', 'bad'); return false; }
    if (p.coins < price) { toast('코인이 부족해요! (필요: ₩' + U.fmt(price) + ')', 'bad'); HJ.Audio.play('error'); return false; }
    p.coins -= price; p.gear[slot] = tier;
    calcStats(true);
    HJ.Audio.play('buy');
    toast('✅ ' + g.icon + ' ' + g.name + ' 장착! (' + g.desc + ')', 'gold');
    state.cloudDirty = true; save(true);
    return true;
  }
  function buyItem(id, price, qty) {
    const p = state.player;
    if (p.coins < price) { toast('코인이 부족해요!', 'bad'); HJ.Audio.play('error'); return false; }
    p.coins -= price; p.inv[id] = (p.inv[id] || 0) + (qty || 1);
    HJ.Audio.play('buy');
    const m = HJ.getItemMeta(id);
    toast('🛒 ' + (m ? m.icon + ' ' + m.name : id) + ' ×' + (qty || 1) + ' 구매!', 'good');
    state.cloudDirty = true; save(true);
    return true;
  }
  function buyDeal(dealId) {
    const p = state.player; const offer = state.roamerStock.offers.find(function (o) { return o.deal.id === dealId; });
    if (!offer || offer.stock <= 0) { toast('품절이에요!', 'bad'); return false; }
    const d = offer.deal;
    if (p.coins < d.price) { toast('코인이 부족해요!', 'bad'); HJ.Audio.play('error'); return false; }
    if (d.kind === 'gear') {
      if (p.gear[d.gear] >= d.tier) { toast('이미 더 좋은 장비를 착용 중이에요.', 'bad'); return false; }
      p.coins -= d.price; p.gear[d.gear] = d.tier; calcStats(true);
      const g = HJ.GEAR[d.gear][d.tier];
      toast('🧳 특가 구매! ' + g.icon + ' ' + g.name + ' 장착! (' + g.desc + ')', 'gold');
    } else {
      p.coins -= d.price;
      const qty = d.kind === 'pack' ? d.qty : 1;
      p.inv[d.item] = (p.inv[d.item] || 0) + qty;
      const m = HJ.CONSUMABLES[d.item];
      toast('🧳 특가 구매! ' + (m ? m.icon + ' ' + m.name : d.item) + ' ×' + qty, 'gold');
    }
    offer.stock--;
    HJ.Audio.play('buy');
    state.cloudDirty = true; save(true);
    return true;
  }

  /* =========================================================
     미용실 (외형 꾸미기)
     ========================================================= */
  let beautyPreviewRaf = 0;
  function stopBeautyPreview() { if (beautyPreviewRaf) { cancelAnimationFrame(beautyPreviewRaf); beautyPreviewRaf = 0; } }
  function openBeauty() {
    const p = state.player;
    state.beautyDraft = { hair: p.style.hair, hairColor: p.style.hairColor, outfit: p.style.outfit, acc: p.style.acc };
    renderBeauty();
  }
  function renderBeauty() {
    const p = state.player, d = state.beautyDraft;
    const cost = p.freeMakeover ? 0 : HJ.SALON.cost;
    const chip = function (group, list, cur, swColorKey) {
      return list.map(function (it, i) {
        const sw = swColorKey && it.color ? '<span class="sw" style="background:' + it.color + '"></span>' : '';
        return '<button type="button" class="chip ' + (cur === i ? 'on' : '') + '" data-group="' + group + '" data-idx="' + i + '">' + sw + it.name + '</button>';
      }).join('');
    };
    const html = mHead('✂️', '환장 미용실 — 외형 꾸미기', '미용실 원장: "어서 오렴~ 오늘 스타일 바꿔볼까? "') +
      '<div class="beauty-wrap">' +
      '<div class="beauty-preview"><canvas id="beautyCanvas" width="176" height="210"></canvas><div class="pname" id="beautyName">' + U.esc(p.name) + ' · ' + HJ.JOBS[p.job].icon + ' ' + HJ.JOBS[p.job].name + '</div></div>' +
      '<div class="beauty-opts">' +
      '<div class="opt-label">💇 헤어스타일</div><div class="chip-row">' + chip('hair', HJ.STYLE.hair, d.hair) + '</div>' +
      '<div class="opt-label">🎨 머리색</div><div class="chip-row">' + chip('hairColor', HJ.STYLE.hairColor, d.hairColor, true) + '</div>' +
      '<div class="opt-label">👕 옷 색상</div><div class="chip-row">' + chip('outfit', HJ.STYLE.outfit, d.outfit, true) + '</div>' +
      '<div class="opt-label">🕶️ 악세서리 / 모자</div><div class="chip-row">' + chip('acc', HJ.STYLE.acc, d.acc) + '</div>' +
      '</div></div>' +
      '<div class="m-actions">' +
      '<button type="button" class="btn sec sm" id="beautyRandom">🎲 랜덤</button>' +
      '<span style="flex:1"></span>' +
      '<button type="button" class="btn sec" data-close>취소</button>' +
      '<button type="button" class="btn pink" id="beautyApply">' + (cost ? '적용 (₩' + U.fmt(cost) + ')' : '적용 (첫 변경 무료!)') + '</button>' +
      '</div>' +
      '<div class="note">' + (p.freeMakeover ? '🎉 첫 외형 변경은 무료!' : '💡 변경할 때마다 ₩' + U.fmt(HJ.SALON.cost) + ' · 다른 유저에게도 바로 보여요!') + ' (보유 코인 🪙 ' + U.fmt(p.coins) + ')</div>';
    openModal(html, { kind: 'beauty', onMount: function (card) {
      card.querySelectorAll('.chip').forEach(function (ch) {
        ch.addEventListener('click', function () {
          const g = ch.dataset.group, i = +ch.dataset.idx;
          state.beautyDraft[g] = i;
          card.querySelectorAll('.chip[data-group="' + g + '"]').forEach(function (c) { c.classList.toggle('on', c === ch); });
          HJ.Audio.play('click');
        });
      });
      card.querySelector('#beautyRandom').addEventListener('click', function () {
        const p2 = state.player;
        state.beautyDraft = { hair: Math.floor(Math.random() * HJ.STYLE.hair.length), hairColor: Math.floor(Math.random() * HJ.STYLE.hairColor.length), outfit: Math.floor(Math.random() * HJ.STYLE.outfit.length), acc: Math.floor(Math.random() * HJ.STYLE.acc.length) };
        HJ.Audio.play('click');
        renderBeauty();
      });
      card.querySelector('#beautyApply').addEventListener('click', applyBeauty);
      startBeautyPreview();
    } });
  }
  function startBeautyPreview() {
    stopBeautyPreview();
    const cv = $('beautyCanvas'); if (!cv) return;
    const pc = cv.getContext('2d');
    const dprP = Math.min(window.devicePixelRatio || 1, 1.5);
    const cw = 176, chh = 210;
    cv.width = Math.round(cw * dprP); cv.height = Math.round(chh * dprP);
    const sc = 1.72;
    const t0 = performance.now();
    const draw = function (now) {
      if (!state.modal || state.modal.kind !== 'beauty') { beautyPreviewRaf = 0; return; }
      const p = state.player; const t = (now - t0) / 1000;
      pc.setTransform(1, 0, 0, 1, 0, 0);
      pc.clearRect(0, 0, cv.width, cv.height);
      pc.setTransform(dprP * sc, 0, 0, dprP * sc, (cw / 2) * dprP, (chh - 26) * dprP);
      Art.drawChar(pc, {
        x: 0, y: 0, facing: 1, moving: false, walkT: 0, gender: p.gender, jobId: p.job,
        style: state.beautyDraft, attackP: -1, seed: 1, flash: 0, dead: false,
      }, t);
      beautyPreviewRaf = requestAnimationFrame(draw);
    };
    beautyPreviewRaf = requestAnimationFrame(draw);
  }
  function applyBeauty() {
    const p = state.player, d = state.beautyDraft; if (!d) return;
    const same = d.hair === p.style.hair && d.hairColor === p.style.hairColor && d.outfit === p.style.outfit && d.acc === p.style.acc;
    if (same) { toast('이미 그 스타일이에요!', ''); return; }
    const cost = p.freeMakeover ? 0 : HJ.SALON.cost;
    if (p.coins < cost) { toast('코인이 부족해요! (₩' + U.fmt(cost) + ' 필요)', 'bad'); HJ.Audio.play('error'); return; }
    p.coins -= cost;
    p.freeMakeover = false;
    p.style = { hair: d.hair, hairColor: d.hairColor, outfit: d.outfit, acc: d.acc };
    p.stats.makeovers++;
    HJ.Audio.play('buy');
    toast(cost ? '💇 외형 변경 완료! (-₩' + cost + ')' : '💇 첫 외형 변경 무료! 멋지다!', 'good');
    addFx({ type: 'sparkle', layer: 'air', x: p.x, y: p.y - 40, color: '#ff9ad5', dur: 0.6 });
    burst(p.x, p.y - 40, 12, '#ff9ad5', 150);
    state.cloudDirty = true; save(true);
    syncNetMeta();
    broadcastPos(true);
    closeModal();
  }

  /* =========================================================
     낚시터
     ========================================================= */
  function startFishing() {
    const p = state.player, f = state.fishing;
    if (!p || p.dead) return;
    if (!onPier(p.x, p.y)) { toast('부두 위에서만 낚시할 수 있어요!', 'bad'); return; }
    if (f.state !== 'idle') return;
    f.state = 'cast'; f.t = 0; f.dur = 0.42;
    f.bx = HJ.POND.pier.x2 + U.rand(36, 118);
    f.by = HJ.POND.pier.y + U.rand(-34, 42);
    f.wait = U.rand(2.0, 3.8);
    p.facing = 1;
    HJ.Audio.play('cast');
    updateCtxButton();
  }
  function cancelFishing(silent) {
    const f = state.fishing;
    if (f.state !== 'idle') { f.state = 'idle'; if (!silent) toast('낚시를 그만뒀어요.', ''); updateCtxButton(); }
  }
  function fishingAction() {
    const f = state.fishing;
    if (f.state === 'idle') { startFishing(); return; }
    if (f.state === 'cast' || f.state === 'wait') {
      f.state = 'idle';
      toast('너무 일찍 당겼다! 찌만 본다...', 'bad');
      HJ.Audio.play('miss');
      updateCtxButton();
      return;
    }
    if (f.state === 'bite') {
      f.state = 'reel'; f.t = 0; f.dur = 0.4;
      HJ.Audio.play('reel');
      addFx({ type: 'splash', layer: 'ground', x: f.bx, y: f.by, dur: 0.45, seed: Math.random() * 6 });
      updateCtxButton();
    }
  }
  function updateFishing(dt) {
    const f = state.fishing, p = state.player;
    if (f.state === 'idle') return;
    if (p.dead || state.rider) { cancelFishing(true); return; }
    f.t += dt;
    if (f.state === 'cast') {
      if (f.t >= f.dur) {
        f.state = 'wait'; f.t = 0;
        addFx({ type: 'ripple', layer: 'ground', x: f.bx, y: f.by, r: 26, dur: 0.7 });
        addFx({ type: 'splash', layer: 'ground', x: f.bx, y: f.by, dur: 0.35, seed: Math.random() * 6 });
        HJ.Audio.play('splash');
        updateCtxButton();
      }
    } else if (f.state === 'wait') {
      if (f.t >= f.wait) {
        f.state = 'bite'; f.t = 0; f.expire = state.t + 1.8;
        HJ.Audio.play('plink');
        addFx({ type: 'splash', layer: 'ground', x: f.bx, y: f.by, dur: 0.5, seed: Math.random() * 6 });
        addFx({ type: 'ripple', layer: 'ground', x: f.bx, y: f.by, r: 46, dur: 0.8 });
        addShake(2);
        updateCtxButton();
      }
    } else if (f.state === 'bite') {
      // 남은 시간 표시 갱신
      const rem = Math.max(0, f.expire - state.t);
      const txt = '낚아채기! (' + rem.toFixed(1) + '초)';
      if ($('ctxText').textContent !== txt) $('ctxText').textContent = txt;
      if (state.t >= f.expire) {
        f.state = 'idle';
        toast('🐟 도망갔다! ... 타이밍이 아쉽네', 'bad');
        HJ.Audio.play('miss');
        updateCtxButton();
      }
    } else if (f.state === 'reel') {
      if (f.t >= f.dur) { f.state = 'idle'; finishCatch(); updateCtxButton(); }
    }
  }
  function rollFish(rodMult) {
    const list = HJ.FISH.map(function (f) { return { f: f, w: f.rarity === 'common' ? f.chance : f.chance * rodMult }; });
    let total = 0;
    list.forEach(function (o) { total += o.w; });
    let r = Math.random() * total;
    for (let i = 0; i < list.length; i++) { r -= list[i].w; if (r <= 0) return list[i].f; }
    return HJ.FISH[0];
  }
  function finishCatch() {
    const p = state.player, f = state.fishing;
    const rod = HJ.GEAR.rod[p.gear.rod] || HJ.GEAR.rod[0];
    const fish = rollFish(rod.mult);
    const coins = U.randInt(fish.coins[0], fish.coins[1]);
    const exp = U.randInt(fish.exp[0], fish.exp[1]);
    const size = (Math.random() * (fish.size[1] - fish.size[0]) + fish.size[0]).toFixed(1);
    p.coins += coins;
    p.stats.fishCaught++;
    p.stats.maxFish = Math.max(p.stats.maxFish || 0, +size);
    p.inv[fish.id] = (p.inv[fish.id] || 0) + 1;
    const isNew = !p.caught[fish.id];
    p.caught[fish.id] = (p.caught[fish.id] || 0) + 1;
    addExp(exp);
    HJ.Audio.play('catch');
    const rar = HJ.RARITY[fish.rarity];
    const cnt = Object.keys(p.caught).filter(function (k) { return p.caught[k] > 0; }).length;
    addFloat(f.bx, f.by - 30, fish.icon + ' ' + fish.name + '!', rar.color, 20, 1.6);
    addFx({ type: 'ring', layer: 'ground', x: f.bx, y: f.by, r0: 10, r1: 64, dur: 0.6, color: rar.color, lw: 5 });
    burst(f.bx, f.by - 10, fish.rarity === 'common' ? 8 : 20, rar.color, 160);
    addFx({ type: 'sparkle', layer: 'air', x: p.x, y: p.y - 60, color: rar.color, dur: 0.7 });
    toast('🎣 ' + rar.name + ' ' + fish.icon + ' ' + fish.name + ' (' + size + 'cm) 획득! +₩' + U.fmt(coins) + ' · +' + exp + ' EXP · 도감 ' + cnt + '/' + HJ.FISH.length + (isNew ? ' 🆕' : ''), fish.rarity === 'legend' ? 'gold' : 'good');
    if (fish.rarity === 'legend') {
      banner('🎣 전설의 어획!', '<small>' + U.esc(p.name) + '님이 ' + fish.name + '을(를) 낚았다!!</small>', 'gold');
      const st = '🎣 ' + p.name + '님이 전설의 물고기 【' + fish.name + '】을(를) 낚았습니다!';
      sendNet('sys', { text: st, tone: 'gold' });
      addChat({ sys: true, text: st });
    }
    state.cloudDirty = true; save(true);
    progressMainQuest(null, 'fish');
  }
  function openAngler() {
    const p = state.player;
    const cnt = HJ.FISH.filter(function (f) { return p.caught[f.id]; }).length;
    let rows = '';
    HJ.FISH.forEach(function (f) {
      const c = p.caught[f.id] || 0; const rar = HJ.RARITY[f.rarity];
      rows += '<div class="fish-row ' + (c ? '' : 'unseen') + '"><span class="fi">' + (c ? f.icon : '❓') + '</span><span class="fname">' + (c ? f.name : '???') +
        '<small>' + (c ? '낚은 수 ' + c + '마리 · 개당 ₩' + f.sell : '아직 낚지 못함') + '</small></span>' +
        '<span class="rarity" style="color:' + rar.color + ';background:' + rar.bg + '">' + rar.name + '</span></div>';
    });
    const html = mHead('🎣', '낚시꾼 김씨', '환장 낚시터 터줏대감 · 낚시 도감 ' + cnt + ' / ' + HJ.FISH.length) +
      '<div class="bubble">"물고기는 말이 없다. 그래서 편하다. 자네도 부두 끝에 서서 찌 한 번 던져 보게."</div>' +
      '<div class="section-label">🐟 낚시 도감 ' + cnt + ' / ' + HJ.FISH.length + '</div>' + rows +
      '<div class="note">부두 끝에 올라가 <b>E / 낚시 버튼</b>을 누르면 찌를 던집니다. 2~4초 뒤 <b>!</b> 표시가 뜨면 <b>1.8초 안에</b> 다시 눌러 낚아채세요! 🎣 낚싯대를 강화하면 희귀·전설 확률이 올라갑니다.</div>' +
      '<div class="m-actions"><button class="btn" data-close>알겠어!</button></div>';
    openModal(html, { kind: 'angler' });
  }

  /* =========================================================
     순환 버스
     ========================================================= */
  function openBus() {
    const p = state.player;
    const lines = HJ.BUS_DRIVER_LINES;
    const quip = lines[Math.floor(Date.now() / 17000) % lines.length];
    const live = HJ.busLive();
    const curBus = HJ.CLUSTERS[live.idx], nextBus = HJ.CLUSTERS[live.next];
    let rows = '';
    HJ.CLUSTERS.forEach(function (c, i) {
      const fare = HJ.busFare(p.town, i);
      const isHere = i === p.town;
      const onBus = live.idx === i;
      rows += '<div class="bus-stop-row ' + (isHere ? 'here' : '') + ' ' + (onBus ? 'onbus' : '') + '">' +
        '<span class="no">' + (i + 1) + '</span>' +
        '<span class="bname">' + c.emoji + ' ' + c.name + '<small>' + c.km[0].toFixed(1) + ', ' + c.km[1].toFixed(1) + ' km · 인근 마을: ' + c.sat[0] + ' · ' + c.sat[1] + '</small></span>' +
        (isHere ? '<span class="mini-tag on">현재 위치</span>' : '<button class="btn sm green" data-bus="' + i + '" ' + (p.coins < fare ? 'disabled' : '') + '>탑승 ₩' + U.fmt(fare) + '</button>') +
        '</div>';
    });
    const html = mHead('🚌', '환장 순환 버스', '기사 김기사 · 10개 허브 마을 정류장을 15초마다 순환') +
      '<div class="bus-head"><div class="bus-face">🚌</div><div><div class="npc-name">김기사</div><div class="npc-hall">환장 순환 버스 기사 · 승차권 ₩200~₩1,500</div></div></div>' +
      '<div class="bubble">"' + quip + '"</div>' +
      '<div class="bus-live">🚌 <b>지금 ' + (live.idx + 1) + '번 ' + curBus.name + '</b> 출발! → 다음 정류장 <b>' + (live.next + 1) + '번 ' + nextBus.name + '</b> (' + Math.round(live.k * 100) + '%)<br>🪙 내 코인: <b>' + U.fmt(p.coins) + '</b> · 요금은 거리비례(₩200~₩1,500)</div>' +
      '<div class="bus-route">' + rows + '</div>' +
      '<div class="note">🚌 탑승하면 다음 마을로 이동하며 50×50km 좌표 · 마을 테마 · 주민(NPC)이 바뀝니다. 각 허브 마을에는 위성 마을 2곳이 붙어 있어 총 30개 마을, 320명의 주민이 살고 있어요!</div>' +
      '<div class="m-actions"><button class="btn sec" data-close>내리기</button></div>';
    openModal(html, { kind: 'bus', onMount: function (card) {
      card.querySelectorAll('[data-bus]').forEach(function (b) {
        b.addEventListener('click', function () { rideBus(+b.dataset.bus); });
      });
    } });
  }
  function rideBus(dest) {
    const p = state.player;
    const fare = HJ.busFare(p.town, dest);
    if (dest === p.town) return;
    if (p.coins < fare) { toast('코인이 부족해요!', 'bad'); HJ.Audio.play('error'); return; }
    p.coins -= fare;
    HJ.Audio.play('buy');
    closeModal(true);
    state.rider = { t: 0, dur: 1.7, dest: dest, fare: fare };
    const c = HJ.CLUSTERS[dest];
    $('rideDest').textContent = '→ ' + c.emoji + ' ' + c.name + '  (' + c.km[0].toFixed(1) + ', ' + c.km[1].toFixed(1) + ' km)';
    $('rideFill').style.width = '0%';
    $('rideOverlay').hidden = false;
    cancelFishing(true);
    HJ.Audio.play('cast');
  }
  function updateRider(dt) {
    const r = state.rider; if (!r) return;
    r.t += dt;
    const k = U.clamp(r.t / r.dur, 0, 1);
    $('rideFill').style.width = Math.round(k * 100) + '%';
    if (r.t >= r.dur) {
      $('rideOverlay').hidden = true;
      state.rider = null;
      arriveTown(r.dest);
    }
  }
  function arriveTown(dest) {
    const p = state.player;
    p.town = dest;
    p.x = HJ.BUS_STOP.x + 18; p.y = HJ.BUS_STOP.y + 54;
    state.townNpcs = HJ.buildTownNpcs(dest, function (x, y) { return !collides(x, y, 20) && !onPier(x, y); });
    const cl = HJ.CLUSTERS[dest];
    banner(cl.emoji + ' ' + cl.name + ' 도착!', '<small>' + cl.km[0].toFixed(1) + ', ' + cl.km[1].toFixed(1) + ' km · 인근 마을: ' + cl.sat[0] + ' · ' + cl.sat[1] + '</small>', 'blue');
    HJ.Audio.play('quest');
    addFx({ type: 'pillar', layer: 'air', x: p.x, y: p.y, color: 'rgba(125,211,252,0.8)', dur: 0.7 });
    state.camera.x = p.x; state.camera.y = p.y - 24;
    state.moveTarget = null; state.talkTarget = null;
    state.cloudDirty = true; save(true);
    syncNetMeta();
    broadcastPos(true);
    pushCloud();
    updateCtxButton();
  }

  /* =========================================================
     상호작용 컨텍스트 버튼 · near 계산
     ========================================================= */
  function updateNear() {
    const p = state.player;
    let best = null;
    const consider = function (kind, ref, d, maxD) { if (d < maxD && (!best || d < best.d)) best = { kind: kind, ref: ref, d: d }; };
    for (let i = 0; i < state.npcs.length; i++) { const n = state.npcs[i]; consider('npc', n, Math.hypot(n.x - p.x, n.y - p.y), 88); }
    for (let i = 0; i < state.townNpcs.length; i++) { const n = state.townNpcs[i]; consider('tnpc', n, Math.hypot(n.x - p.x, n.y - p.y), 64); }
    consider('roamer', null, Math.hypot(state.roamer.x - p.x, state.roamer.y - p.y), 92);
    consider('bus', null, Math.hypot(HJ.BUS_STOP.x - p.x, HJ.BUS_STOP.y - p.y), 96);
    consider('bus', null, Math.hypot(HJ.BUS_DRIVER.x - p.x, HJ.BUS_DRIVER.y - p.y), 80);
    consider('board', null, Math.hypot(BOARD.x - p.x, (BOARD.y + 26) - p.y), 84);
    if (onPier(p.x, p.y)) best = { kind: 'pier', ref: null, d: 0 };
    state.near = best;
    updateCtxButton();
  }
  function updateCtxButton() {
    const btn = $('ctxBtn');
    const p = state.player;
    if (!p || state.phase !== 'play' || state.modal || state.rider) { if (!btn.hidden) btn.hidden = true; return; }
    const f = state.fishing;
    let show = true, icon = '', text = '', cls = '', key = 'E';
    if (f.state === 'cast') { icon = '🎣'; text = '찌를 던지는 중...'; key = ''; }
    else if (f.state === 'wait') { icon = '🎣'; text = '기다리는 중... (누르면 회수)'; cls = ''; key = ''; }
    else if (f.state === 'bite') { icon = '❗'; text = '낚아채기! (' + Math.max(0, f.expire - state.t).toFixed(1) + '초)'; cls = 'bite'; key = 'SPACE'; }
    else if (f.state === 'reel') { icon = '🎣'; text = '끌어올리는 중...'; key = ''; }
    else {
      const near = state.near;
      if (!near) show = false;
      else if (near.kind === 'pier') { icon = '🎣'; text = '낚시하기'; key = 'E / SPACE'; }
      else if (near.kind === 'bus') { icon = '🚌'; text = '환장 순환 버스'; key = 'E'; }
      else if (near.kind === 'roamer') { icon = '🧳'; text = '수상한 보따리상 — 한정 특가'; key = 'E'; }
      else if (near.kind === 'board') { icon = '📌'; text = '환장 게시판 — 조작법'; key = 'E'; }
      else if (near.kind === 'npc') {
        const n = near.ref;
        if (n.type === 'hall') { icon = '💬'; text = n.name + '에게 말 걸기'; }
        else if (n.type === 'salon') { icon = '✂️'; text = '미용실 원장 — 외형 꾸미기'; }
        else if (n.type === 'angler') { icon = '🎣'; text = '낚시꾼 김씨 — 낚시 도감'; }
        else if (n.type === 'shop') { icon = '🏪'; text = '만물상 사장 — 사고팔기'; }
        else if (n.type === 'bus') { icon = '🚌'; text = '김기사 — 환장 순환 버스'; }
        else if (n.type === 'chief') { icon = '📜'; text = '시작의 마을 이장 — 메인 퀘스트'; }
      } else if (near.kind === 'tnpc') { icon = '💬'; text = near.ref.name + ' (' + near.ref.job + ')'; }
    }
    if (!show) { if (!btn.hidden) btn.hidden = true; return; }
    btn.hidden = false;
    if (btn.className !== cls) btn.className = cls;
    const setT = function (id, v) { const el = $(id); if (el.textContent !== v) el.textContent = v; };
    setT('ctxIcon', icon); setT('ctxText', text);
    const keyEl = btn.querySelector('b');
    if (keyEl.textContent !== key) keyEl.textContent = key;
    keyEl.style.display = key ? '' : 'none';
  }

  /* =========================================================
     INPUT
     ========================================================= */
  function isTyping(e) {
    const t = e.target;
    return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable));
  }
  function onSpace() {
    if (state.phase !== 'play' || state.modal || state.rider) return;
    if (state.fishing.state !== 'idle') { fishingAction(); return; }
    if (state.near && state.near.kind === 'pier') { startFishing(); return; }
    playerAttack();
  }
  function onKeyDown(e) {
    if (isTyping(e)) { if (e.code === 'Escape') e.target.blur(); return; }
    if (e.code === 'Escape') { if (state.modal && state.modal.closable !== false) closeModal(); return; }
    if (state.phase !== 'play') return;
    const K = state.keys;
    switch (e.code) {
      case 'KeyW': case 'ArrowUp': K.up = true; break;
      case 'KeyS': case 'ArrowDown': K.down = true; break;
      case 'KeyA': case 'ArrowLeft': K.left = true; break;
      case 'KeyD': case 'ArrowRight': K.right = true; break;
      case 'Space': if (!e.repeat) onSpace(); break;
      case 'KeyQ': if (!e.repeat) castSkill(); break;
      case 'KeyE': if (!e.repeat) interact(); break;
      case 'KeyP': if (!e.repeat) usePotion(); break;
      case 'Enter': if (!e.repeat && !state.modal) focusChat(); break;
      default: break;
    }
    if (e.code.indexOf('Arrow') === 0 || e.code === 'Space') e.preventDefault();
  }
  function onKeyUp(e) {
    const K = state.keys;
    switch (e.code) {
      case 'KeyW': case 'ArrowUp': K.up = false; break;
      case 'KeyS': case 'ArrowDown': K.down = false; break;
      case 'KeyA': case 'ArrowLeft': K.left = false; break;
      case 'KeyD': case 'ArrowRight': K.right = false; break;
      default: break;
    }
  }
  function onPointerDown(e) {
    if (state.phase !== 'play' || state.modal || state.rider) return;
    if (e.target !== canvas) return;
    HJ.Audio.resume();
    if (state.ptr) return; // 한 손가락 조이스틱만
    const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    state.ptr = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: e.clientX, oy: e.clientY, t: performance.now(), moved: false, touch: isTouch };
    if (isTouch) {
      const joy = $('joy');
      joy.style.display = 'block';
      joy.style.left = (e.clientX - 56) + 'px';
      joy.style.top = (e.clientY - 56) + 'px';
      $('joyKnob').style.transform = 'translate(-50%,-50%)';
      state.joy.active = true; state.joy.dx = 0; state.joy.dy = 0;
    }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  }
  function onPointerMove(e) {
    const pt = state.ptr; if (!pt || e.pointerId !== pt.id) return;
    const dx = e.clientX - pt.ox, dy = e.clientY - pt.oy;
    if (Math.hypot(e.clientX - pt.sx, e.clientY - pt.sy) > 12) pt.moved = true;
    if (pt.touch) {
      const max = 48, d = Math.hypot(dx, dy);
      const k = d > max ? max / d : 1;
      const kx = dx * k, ky = dy * k;
      if (d < 7) { state.joy.dx = 0; state.joy.dy = 0; } else { state.joy.dx = kx / max; state.joy.dy = ky / max; }
      $('joyKnob').style.transform = 'translate(calc(-50% + ' + kx.toFixed(1) + 'px), calc(-50% + ' + ky.toFixed(1) + 'px))';
    }
  }
  function onPointerEnd(e) {
    const pt = state.ptr; if (!pt || e.pointerId !== pt.id) return;
    state.ptr = null;
    const wasTap = e.type === 'pointerup' && !pt.moved && (performance.now() - pt.t) < 420;
    if (pt.touch) {
      state.joy.active = false; state.joy.dx = 0; state.joy.dy = 0;
      $('joy').style.display = 'none';
    }
    if (wasTap && state.phase === 'play' && !state.modal && !state.rider) handleTap(pt.sx, pt.sy);
  }
  function handleTap(sx, sy) {
    const p = state.player; if (!p) return;
    const cam = state.camera, zoom = cam.zoom, V = state.view;
    const wx = cam.x + (sx - V.w / 2) / zoom, wy = cam.y + (sy - V.h / 2) / zoom;
    const f = state.fishing;
    if (f.state === 'bite') { fishingAction(); return; }
    if (f.state === 'wait' || f.state === 'cast' || f.state === 'reel') return;
    if (onPier(p.x, p.y) && inEllipse(wx, wy, HJ.POND.x, HJ.POND.y, HJ.POND.rx + 50, HJ.POND.ry + 50, 1)) { startFishing(); return; }
    for (let i = 0; i < state.npcs.length; i++) {
      const n = state.npcs[i];
      if (Math.hypot(n.x - wx, (n.y - 40) - wy) < 46) {
        if (Math.hypot(n.x - p.x, n.y - p.y) < 96) interactNpc(n);
        else { state.moveTarget = { x: n.x + (p.x < n.x ? -28 : 28), y: n.y + 30 }; state.talkTarget = n; }
        return;
      }
    }
    for (let i = 0; i < state.townNpcs.length; i++) {
      const n = state.townNpcs[i];
      if (Math.hypot(n.x - wx, (n.y - 40) - wy) < 38) {
        if (Math.hypot(n.x - p.x, n.y - p.y) < 70) talkTownNpc(n);
        else { state.moveTarget = { x: n.x + (p.x < n.x ? -24 : 24), y: n.y + 28 }; state.talkTarget = n; }
        return;
      }
    }
    if (Math.hypot(state.roamer.x - wx, (state.roamer.y - 40) - wy) < 50) {
      if (Math.hypot(state.roamer.x - p.x, state.roamer.y - p.y) < 104) { HJ.Audio.play('open'); openShop('roamer'); }
      else { state.moveTarget = { x: state.roamer.x, y: state.roamer.y + 30 }; }
      return;
    }
    if (Math.hypot(HJ.BUS_STOP.x - wx, (HJ.BUS_STOP.y - 70) - wy) < 78) { HJ.Audio.play('open'); openBus(); return; }
    const m = nearestMonster(wx, wy + 14, 54);
    if (m) { state.moveTarget = { x: m.x, y: m.y }; return; }
    state.moveTarget = { x: wx, y: wy };
  }

  /* =========================================================
     NETWORK (Realtime handlers)
     ========================================================= */
  function identityMeta() {
    const p = state.player;
    return { id: state.sessionId, name: p.name, job: p.job, lv: p.lv, gender: p.gender, style: [p.style.hair, p.style.hairColor, p.style.outfit, p.style.acc], town: p.town };
  }
  function syncNetMeta() {
    if (!state.player) return;
    HJ.Net.track(identityMeta());
  }
  function broadcastPos(force) {
    const p = state.player; if (!p) return;
    const now = performance.now();
    if (!force && now - state.lastPosSent < 140) return;
    state.lastPosSent = now;
    sendNet('pos', {
      i: state.sessionId, n: p.name, j: p.job, l: p.lv, g: p.gender,
      s: [p.style.hair, p.style.hairColor, p.style.outfit, p.style.acc],
      x: Math.round(p.x), y: Math.round(p.y), f: p.facing, h: Math.round(p.hp), m: Math.round(p.maxHp), t: p.town,
    });
  }
  function ensureNet() {
    if (state.netInitialized) return;
    state.netInitialized = true;
    HJ.Net.init(state.sessionId, {
      onPos: handleRemotePos,
      onChat: handleRemoteChat,
      onAtk: handleRemoteAtk,
      onSkill: handleRemoteSkill,
      onSys: handleRemoteSys,
      onBye: handleRemoteBye,
      onPresence: handlePresence,
      onStatus: handleNetStatus,
    });
  }
  function styFromArr(s) {
    if (!Array.isArray(s)) return U.defaultStyle();
    return U.normStyle({ hair: s[0], hairColor: s[1], outfit: s[2], acc: s[3] });
  }
  function handleRemotePos(d) {
    if (!d || !d.i || d.i === state.sessionId || !state.player) return;
    let rp = state.remote.get(d.i);
    if (!rp) {
      rp = {
        id: d.i, name: d.n || '???', job: HJ.JOBS[d.j] ? d.j : 'baesu', lv: d.l || 1, gender: d.g === 'f' ? 'f' : 'm', style: styFromArr(d.s),
        x: d.x, y: d.y, tx: d.x, ty: d.y, facing: d.f < 0 ? -1 : 1, hp: d.h || 100, maxHp: d.m || 100, town: d.t != null ? d.t : 0,
        moving: false, walkT: 0, lastSeen: state.t, attackAt: 0, bubble: null, seed: Math.random() * 10,
      };
      state.remote.set(d.i, rp);
    }
    rp.name = d.n || rp.name;
    rp.job = HJ.JOBS[d.j] ? d.j : rp.job;
    rp.lv = d.l || rp.lv;
    rp.gender = d.g === 'f' ? 'f' : 'm';
    rp.style = styFromArr(d.s);
    rp.tx = d.x; rp.ty = d.y;
    rp.facing = d.f < 0 ? -1 : 1;
    rp.hp = d.h; rp.maxHp = d.m;
    if (d.t != null) rp.town = d.t;
    rp.lastSeen = state.t;
  }
  function updateRemote(dt) {
    state.remote.forEach(function (rp, k) {
      if (state.t - rp.lastSeen > 12) { state.remote.delete(k); return; }
      const dx = rp.tx - rp.x, dy = rp.ty - rp.y; const d = Math.hypot(dx, dy);
      if (d > 320) { rp.x = rp.tx; rp.y = rp.ty; rp.moving = false; }
      else if (d > 1.5) {
        const kk = Math.min(1, dt * 11);
        rp.x += dx * kk; rp.y += dy * kk;
        rp.moving = true; rp.walkT += dt;
        if (Math.abs(dx) > 2 && !rp.attackAt) rp.facing = dx > 0 ? 1 : -1;
      } else rp.moving = false;
      if (rp.attackAt && state.t - rp.attackAt > 0.24) rp.attackAt = 0;
      if (rp.bubble && rp.bubble.until < state.t) rp.bubble = null;
    });
  }
  function handleRemoteChat(d) {
    if (!d || !d.i) return;
    const job = HJ.JOBS[d.j] || HJ.JOBS.baesu;
    const text = String(d.m || '').slice(0, 60);
    if (!text) return;
    addChat({ name: String(d.n || '???').slice(0, 12), jobName: job.name, jobColor: job.color, text: text });
    const rp = state.remote.get(d.i);
    if (rp) rp.bubble = { text: text, until: state.t + 5.2 };
    onIncomingChat();
    HJ.Audio.play('chat');
  }
  function handleRemoteAtk(d) {
    if (!d) return;
    const rp = state.remote.get(d.i);
    if (rp) { rp.attackAt = state.t; rp.facing = d.f < 0 ? -1 : 1; }
    const job = HJ.JOBS[d.j] || HJ.JOBS.baesu;
    addFx({ type: 'slash', layer: 'air', x: d.x, y: d.y - 6, ang: d.a != null ? d.a : (d.f < 0 ? Math.PI : 0), r: 66, spread: 1.15, color: job.color, lw: 10, dur: 0.2 });
  }
  function handleRemoteSkill(d) {
    if (!d) return;
    const job = HJ.JOBS[d.j] || HJ.JOBS.baesu;
    addFx({ type: 'ring', layer: 'ground', x: d.x, y: d.y, r0: 14, r1: 120, dur: 0.45, color: job.color, lw: 8 });
    addFx({ type: 'pillar', layer: 'air', x: d.x, y: d.y, color: 'rgba(255,255,255,0.35)', w: 20, dur: 0.4 });
  }
  function handleRemoteSys(d) {
    if (!d || !d.text) return;
    addChat({ sys: true, text: String(d.text).slice(0, 120) });
    if (d.tone === 'gold') toast(String(d.text).slice(0, 70), 'gold');
  }
  function handleRemoteBye(d) { if (d && d.i) state.remote.delete(d.i); }
  function handlePresence(count, list) {
    state.net.online = Math.max(1, count || 1);
    updateNetDot();
  }
  function handleNetStatus(st) {
    state.net = { status: st.status, cloud: st.cloud, online: st.online };
    updateNetDot();
  }

  /* =========================================================
     BOOT · FRAME · RESIZE
     ========================================================= */
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const mobile = w < 760 || Math.min(w, h) < 560;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
    state.view.w = w; state.view.h = h; state.dpr = dpr;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    state.camera.zoom = w < 420 ? 0.84 : w < 560 ? 0.9 : w < 860 ? 0.98 : w < 1280 ? 1.1 : 1.22;
    if (state.phase === 'onboarding' && state.floor) renderAttract();
  }
  function renderAttract() {
    const V = state.view, dpr = state.dpr, zoom = 1.0;
    const camX = W.cx, camY = W.cy - 30;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0f231a'; ctx.fillRect(0, 0, V.w, V.h);
    const sx = camX - V.w / 2 / zoom, sy = camY - V.h / 2 / zoom, sw = V.w / zoom, sh = V.h / zoom;
    const csx = U.clamp(sx, 0, W.w), csy = U.clamp(sy, 0, W.h), cex = U.clamp(sx + sw, 0, W.w), cey = U.clamp(sy + sh, 0, W.h);
    ctx.setTransform(zoom * dpr, 0, 0, zoom * dpr, (V.w / 2 - camX * zoom) * dpr, (V.h / 2 - camY * zoom) * dpr);
    if (state.floor && cex > csx && cey > csy) ctx.drawImage(state.floor, csx, csy, cex - csx, cey - csy, csx, csy, cex - csx, cey - csy);
    ctx.setTransform(zoom * dpr, 0, 0, zoom * dpr, (V.w / 2 - camX * zoom) * dpr, (V.h / 2 - camY * zoom) * dpr);
    Art.drawFire(ctx, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = 'rgba(8,10,24,0.55)';
    ctx.fillRect(0, 0, V.w, V.h);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (state.phase !== 'play' || state.modal) { state.lastFrame = now; return; }
    const dt = U.clamp((now - state.lastFrame) / 1000, 0.001, 0.05);
    state.lastFrame = now;
    state.t += dt;
    try {
      update(dt);
      render();
    } catch (err) {
      console.error('[frame]', err);
    }
  }

  function update(dt) {
    const p = state.player; if (!p) return;
    // 예약 실행 (스킬 다단히트)
    for (let i = 0; i < state.pending.length; i++) {
      if (state.t >= state.pending[i].at) {
        const it = state.pending.splice(i, 1)[0]; i--;
        try { it.fn(); } catch (err) { console.error('[pending]', err); }
      }
    }
    // 이펙트 · 부동 텍스트
    for (let i = state.fx.length - 1; i >= 0; i--) {
      const e = state.fx[i]; e.t += dt;
      if (e.type === 'part') { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 300 * dt; e.vx *= 0.985; }
      if (e.t >= e.dur) state.fx.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i--) {
      const fl = state.floats[i]; fl.t += dt; fl.y += fl.vy * dt; fl.vy *= 0.93;
      if (fl.t >= fl.dur) state.floats.splice(i, 1);
    }
    if (state.rider) updateRider(dt); else updatePlayer(dt);
    updateMonsters(dt);
    updateProjectiles(dt);
    updatePickups(dt);
    updateRoamer(dt);
    updateBus();
    updateRemote(dt);
    updateFishing(dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 34);
    updateCamera(dt);
    updateNear();
    // 체력 재생
    if (!p.dead && p.hp < p.maxHp && state.t - p.lastHurt > 4) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.05 * dt);
    // 자동 저장 · 클라우드
    if (state.t - state.lastSave > 5) { state.lastSave = state.t; save(); }
    if (state.cloudDirty && state.t - state.lastCloud > 15) { state.lastCloud = state.t; pushCloud(); }
    // 네트워크 하트비트
    const now = performance.now();
    if (now - state.lastHeartbeat > 1400) { state.lastHeartbeat = now; broadcastPos(true); }
    else if (p.moving) broadcastPos(false);
    syncHud();
  }

  function bindInput() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', function () { state.keys = {}; state.joy.active = false; state.joy.dx = 0; state.joy.dy = 0; });
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);
    const tap = function (id, fn, evt) {
      const el = $(id); if (!el) return;
      el.addEventListener(evt || 'click', function (e) { e.preventDefault(); HJ.Audio.resume(); fn(e); });
    };
    tap('atkBtn', onSpace, 'pointerdown');
    tap('skillBtn', castSkill, 'pointerdown');
    tap('autoBtn', toggleAuto);
    tap('potionBtn', usePotion);
    tap('ctxBtn', function () { if (state.fishing.state !== 'idle') fishingAction(); else interact(); });
    tap('btnBag', function () { HJ.Audio.play('open'); openBag(); });
    tap('btnCodex', function () { HJ.Audio.play('open'); openCodex(); });
    tap('btnRank', function () { HJ.Audio.play('open'); openRank(); });
    tap('btnSettings', function () { HJ.Audio.play('open'); openSettings(); });
    tap('btnChat', function () { toggleChat(); });
    tap('huntPill', function () { openHuntZones(); });
    tap('questPill', function () {
      const p = state.player; if (!p) return;
      if (p.quest && p.quest.hallId) { const hall = HJ.hallOf(p.quest.hallId); if (hall) { HJ.Audio.play('open'); openHallDialog(hall); return; } }
      HJ.Audio.play('open'); openChiefDialog();
    });
    tap('chatToggle', function () { toggleChat(); });
    $('chatForm').addEventListener('submit', onChatSubmit);
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { setTimeout(resize, 200); });
    document.addEventListener('visibilitychange', function () { state.lastFrame = performance.now(); });
    $('modalRoot').addEventListener('pointerdown', function (e) {
      if (e.target === $('modalRoot') && state.modal && state.modal.closable !== false) closeModal();
    });
    window.addEventListener('beforeunload', function () { try { HJ.Net.disconnect(); } catch (e) { /* ignore */ } });
  }

  function boot() {
    state.sessionId = U.uid();
    try {
      const s = JSON.parse(localStorage.getItem(CFG.settingsKey) || 'null');
      if (s && typeof s.sound === 'boolean') state.settings.sound = s.sound;
    } catch (e) { /* ignore */ }
    HJ.Audio.setEnabled(state.settings.sound);
    resize();
    buildColliders();
    buildDecor();
    state.npcs = HJ.NPCS;
    buildMonsters();
    try { state.floor = Art.buildFloor(); } catch (e) { console.error('floor', e); }
    bindInput();
    requestAnimationFrame(frame);
    if (!tryAutoLogin()) openOnboarding();
  }

  /* =========================================================
     DEBUG / TEST API
     ========================================================= */
  window.__HJ = {
    state: state, HJ: HJ,
    get player() { return state.player; },
    teleport: function (x, y) { const p = state.player; if (!p) return; p.x = x; p.y = y; state.camera.x = x; state.camera.y = y - 24; },
    gotoHall: function (id) { const h = HJ.hallOf(id); if (h) this.teleport(h.x + 4, h.y + h.hw * 0.5 + 62); },
    gotoNpc: function (id) { const n = state.npcs.find(function (x) { return x.id === id; }); if (n) this.teleport(n.x + 28, n.y + 16); },
    interact: interact,
    castSkill: castSkill,
    attack: playerAttack,
    addExp: addExp,
    addCoins: function (n) { state.player.coins += n; },
    give: function (id, n) { state.player.inv[id] = (state.player.inv[id] || 0) + (n || 1); },
    killNear: function (r, n) { const ms = nearestMonsters(state.player.x, state.player.y, r || 600, n || 99); ms.forEach(function (m) { damageMonster(m, 99999, { crit: false }); }); return ms.length; },
    openShop: openShop, openBag: openBag, openBeauty: openBeauty, openBus: openBus, openAngler: openAngler, openCodex: openCodex, openRank: openRank, openSettings: openSettings,
    openHuntZones: openHuntZones, enterHuntZone: enterHuntZone, openChiefDialog: openChiefDialog, claimMainQuest: claimMainQuest, spawnHuntMonsters: spawnHuntMonsters,
    startFishing: startFishing, fishingAction: fishingAction,
    closeModal: closeModal,
    onSpace: onSpace, interact_: interact,
    net: HJ.Net,
    version: CFG.version,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
