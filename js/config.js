/* =========================================================
   환장 온라인 RPG v1.1.0 — config.js
   전역 상수 · 월드 좌표 · 몬스터/아이템/물고기 · 유틸
   (좌표계: 아이소메트릭 화면 픽셀 공간, x→오른쪽, y→아래)
   ========================================================= */
(function () {
  'use strict';
  const HJ = (window.HJ = window.HJ || {});

  HJ.CONFIG = {
    version: '1.1.0',
    name: '환장 온라인 RPG',
    supabaseUrl: 'https://frhsukyolibmrhpwfqph.supabase.co',
    supabaseKey: 'sb_publishable_RWc22i3RWykSUfsuPa8dqw_KYEoA6m8',
    channel: 'hwanjang-world',
    saveKey: 'hwanjang_rpg_save_v1',
    settingsKey: 'hwanjang_rpg_settings_v1',
    cdnScript: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
  };

  HJ.WORLD = { w: 3800, h: 2000, cx: 1900, cy: 1000 };
  HJ.PLAZA = { x: 1900, y: 1000, rx: 370, ry: 185 };
  HJ.CAMPFIRE = { x: 1900, y: 1000, r: 30 };

  /* ⛰️ 산 속 사냥터 25군데 (Lv.1~6 → Lv.95~100) */
  HJ.HUNT_ZONES = [
    { id: 1,  name: '산기슭 슬라임 언덕',   mob: '슬라임',        lvMin: 1,  lvMax: 6,   icon: '🟢' },
    { id: 2,  name: '도토리 다람쥐 숲',     mob: '도토리 다람쥐', lvMin: 4,  lvMax: 10,  icon: '🐿️' },
    { id: 3,  name: '들개 바위길',          mob: '들개',          lvMin: 8,  lvMax: 14,  icon: '🐕' },
    { id: 4,  name: '버섯 군락지',          mob: '독버섯 괴물',   lvMin: 12, lvMax: 18,  icon: '🍄' },
    { id: 5,  name: '고블린 약수터',        mob: '약수터 고블린', lvMin: 16, lvMax: 22,  icon: '👺' },
    { id: 6,  name: '뚝배기 웅덩이',        mob: '뚝배기 요괴',   lvMin: 20, lvMax: 27,  icon: '🍲' },
    { id: 7,  name: '멧돼지 감자밭',        mob: '멧돼지',        lvMin: 24, lvMax: 31,  icon: '🐗' },
    { id: 8,  name: '까마귀 짚신 고개',     mob: '까마귀',        lvMin: 28, lvMax: 35,  icon: '🐦‍⬛' },
    { id: 9,  name: '분노의 닭장터',        mob: '쌍두 닭',       lvMin: 32, lvMax: 39,  icon: '🐓' },
    { id: 10, name: '이끼 골렘 계곡',       mob: '이끼 골렘',     lvMin: 36, lvMax: 43,  icon: '🪨' },
    { id: 11, name: '소금 뿌린 숯가마',     mob: '숯가마 귀신',   lvMin: 40, lvMax: 47,  icon: '🔥' },
    { id: 12, name: '얼음 박하 동굴',       mob: '박하 박쥐',     lvMin: 44, lvMax: 52,  icon: '🧊' },
    { id: 13, name: '번개 장어 개울',       mob: '번개 장어',     lvMin: 48, lvMax: 56,  icon: '⚡' },
    { id: 14, name: '산적 김칫독 소굴',     mob: '김칫독 산적',   lvMin: 52, lvMax: 60,  icon: '🥬' },
    { id: 15, name: '유령 수련원터',        mob: '수련 유령',     lvMin: 57, lvMax: 64,  icon: '👻' },
    { id: 16, name: '화산 고추밭',          mob: '불고추',        lvMin: 61, lvMax: 68,  icon: '🌶️' },
    { id: 17, name: '철갑 멧새 능선',       mob: '철갑 멧새',     lvMin: 65, lvMax: 73,  icon: '🛡️' },
    { id: 18, name: '폭풍 봉황 바위',       mob: '폭풍 봉황',     lvMin: 69, lvMax: 77,  icon: '🌪️' },
    { id: 19, name: '지옥 매운탕 폭포',     mob: '매운탕 수룡',   lvMin: 73, lvMax: 81,  icon: '🌊' },
    { id: 20, name: '서리 거인 빙벽',       mob: '서리 거인',     lvMin: 78, lvMax: 85,  icon: '❄️' },
    { id: 21, name: '맹독 두꺼비 늪',       mob: '맹독 두꺼비',   lvMin: 82, lvMax: 89,  icon: '🐸' },
    { id: 22, name: '천둥 용암 굴',         mob: '용암 도마뱀',   lvMin: 86, lvMax: 92,  icon: '🌋' },
    { id: 23, name: '심연 뚝배기 제단',     mob: '심연 뚝배기',   lvMin: 89, lvMax: 95,  icon: '🕳️' },
    { id: 24, name: '환장 균열 절벽',       mob: '균열 귀수',     lvMin: 92, lvMax: 98,  icon: '💠' },
    { id: 25, name: '환장 정상 신역',       mob: '환장 신수',     lvMin: 95, lvMax: 100, icon: '👑' },
  ];
  HJ.huntZoneOf = function (id) { return HJ.HUNT_ZONES[U_clamp(Number(id) || 1, 1, HJ.HUNT_ZONES.length) - 1]; };
  function U_clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  /* 활성 사냥터의 스케일 몬스터 정의 */
  HJ.huntDef = function (z) {
    const lv = z.lvMax;
    return {
      id: 'hunt_' + z.id, name: z.mob, lv: lv,
      hp: Math.round(18 + lv * 9 * (1 + lv * 0.03)),
      atk: Math.round(4 + lv * 1.05),
      exp: Math.round(10 + lv * 7 + lv * lv * 0.9),
      coins: Math.round(6 + lv * 5 + lv * lv * 0.35),
      speed: 48 + Math.min(32, lv * 0.34), aggro: 150 + Math.min(70, lv * 0.6),
      range: 44, radius: 20 + Math.min(12, lv * 0.08), respawn: 6, boss: false,
      hunt: true, zoneId: z.id,
    };
  };
  /* 플레이어 레벨 대비 사냥터 안전도: good(적합) / warn(주의) / bad(고위험) */
  HJ.huntFit = function (z, lv) {
    if (lv >= z.lvMin) return 'good';
    if (lv >= z.lvMin - 5) return 'warn';
    return 'bad';
  };

  /* 📜 시작의 마을 이장 메인 퀘스트 체인 (5단계 + 반복) */
  HJ.MAIN_QUESTS = [
    { id: 'q1', title: '아무 몬스터 3마리 처치',                 desc: '어디든 좋으니 몬스터 3마리를 잡아 오게.',                    kind: 'killAny', count: 3,  reward: { exp: 120, coins: 150 } },
    { id: 'q2', title: '산 속 초보 사냥터(Lv.1~6)에서 5마리 처치', desc: '⛰️ 사냥터 25에서 #1 산기슭 슬라임 언덕(Lv.1~6)에 입장해 5마리를 잡아 오게.', kind: 'hunt1', count: 5, reward: { exp: 260, coins: 300 } },
    { id: 'q3', title: '첫 전직 완료하기',                        desc: '마을 곳곳의 전직소에서 첫 직업을 얻어 오게.',                  kind: 'job',    count: 1,  reward: { exp: 450, coins: 600 } },
    { id: 'q4', title: '낚시 1회 성공',                           desc: '환장 낚시터 부두 끝에서 물고기를 한 마리 낚아 올리게.',          kind: 'fish',   count: 1,  reward: { exp: 700, coins: 900 } },
    { id: 'q5', title: '사냥터 몬스터 10마리 처치',                desc: '산 속 사냥터에서 몬스터 10마리를 처치해 오게.',                kind: 'huntAny', count: 10, reward: { exp: 1600, coins: 2200 } },
    { id: 'q6', title: '이장의 무한 심부름 — 몬스터 10마리 처치',   desc: '이장은 쉬지 못한다... 아무 몬스터 10마리 처치.',               kind: 'killAny', count: 10, loop: true, reward: { exp: 800, coins: 1000 } },
  ];

  /* 이장이 부르는 엉뚱한 닉네임 (닉네임 왜곡) */
  HJ.NICK_ALIASES = {
    '솧툌춋': ['소떡소떡', '솥뚜껑', '소고기뭇국'],
  };
  HJ.distortName = function (name, salt) {
    const n = String(name || '백수').trim() || '백수';
    const table = HJ.NICK_ALIASES[n];
    if (table) return table[((salt || 0) % table.length + table.length) % table.length];
    const pool = ['소', '떡', '뚜', '껑', '고', '기', '뭇', '국', '환', '장', '삐', '리', '봉', '순', '감', '자', '두', '부', '깍', '두기', '호', '떡'];
    let h = 0;
    for (let i = 0; i < n.length; i++) h = (Math.imul(h, 31) + n.charCodeAt(i)) >>> 0;
    h = (h + (salt || 0) * 97) >>> 0;
    const len = Math.max(2, Math.min(4, n.length + 1));
    let out = '';
    for (let i = 0; i < len; i++) {
      h = (Math.imul(h, 1103515245) + 12345) >>> 0;
      out += pool[(h >>> 8) % pool.length];
    }
    if (out === n) out = '뚝배기' + out.slice(-1);
    return out;
  };

  /* 사냥터 3곳 */
  HJ.ZONES = {
    slime:  { id: 'slime',  name: '슬라임 들판',     x: 1470, y: 1560, rx: 300, ry: 132, color: '#a4e36e' },
    goblin: { id: 'goblin', name: '고블린 골목',     x: 2420, y: 1510, rx: 290, ry: 128, color: '#b58cff' },
    arena:  { id: 'arena',  name: '환장 보스 아레나', x: 1940, y: 1690, rx: 235, ry: 112, color: '#ff7a59' },
  };

  /* 몬스터 */
  HJ.MONSTERS = {
    slime:    { id: 'slime',    name: '슬라임',        lv: 1,  hp: 26,  atk: 7,  exp: 14, coins: 9,   speed: 52, aggro: 150, range: 44, radius: 20, respawn: 6,  boss: false },
    bugslime: { id: 'bugslime', name: '버그 슬라임',   lv: 4,  hp: 56,  atk: 11, exp: 38, coins: 20,  speed: 62, aggro: 160, range: 44, radius: 20, respawn: 8,  boss: false },
    goblin:   { id: 'goblin',   name: '뚝배기 고블린', lv: 5,  hp: 76,  atk: 14, exp: 34, coins: 20,  speed: 68, aggro: 170, range: 48, radius: 22, respawn: 7,  boss: false },
    boss:     { id: 'boss',     name: '환장 슬라임 킹', lv: 20, hp: 1500, atk: 24, exp: 260, coins: 260, speed: 46, aggro: 340, range: 132, radius: 62, respawn: 45, boss: true },
  };

  /* 사냥터별 스폰 배치 */
  HJ.SPAWNS = [
    /* 슬라임 들판은 ⛰️ 활성 산 속 사냥터(slime zone)로 사용 — spawnHuntMonsters()가 동적 스폰 */
    { zone: 'goblin', kind: 'goblin',   n: 8 },
    { zone: 'goblin', kind: 'bugslime', n: 3 },
  ];

  /* 드롭 아이템 */
  HJ.ITEMS = {
    coin:   { id: 'coin',   name: '코인',      color: '#ffd23f' },
    ember:  { id: 'ember',  name: '뜨끈한 불씨', color: '#ff8a3d', quest: true },
    crispy: { id: 'crispy', name: '바삭한 재료', color: '#ffe066', quest: true },
  };

  /* ===== 미용실(외형 꾸미기) ===== */
  HJ.SALON = {
    id: 'salon', x: 1900, y: 1268, hw: 104,
    name: '환장 미용실', npcName: '미용실 원장', npcIcon: '✂️',
    cost: 500,
  };
  HJ.STYLE = {
    hair: [
      { id: 'basic', name: '기본' },
      { id: 'short', name: '숏컷' },
      { id: 'long',  name: '긴머리' },
      { id: 'perm',  name: '폭탄 파마' },
      { id: 'piky',  name: '올백 포니테일' },
    ],
    hairColor: [
      { id: 'black',  name: '흑발',   color: '#2b2233' },
      { id: 'brown',  name: '갈색',   color: '#7a4a28' },
      { id: 'blonde', name: '금발',   color: '#f5c542' },
      { id: 'red',    name: '빨강',   color: '#ef4444' },
      { id: 'blue',   name: '파랑',   color: '#3b82f6' },
      { id: 'green',  name: '초록',   color: '#22c55e' },
      { id: 'purple', name: '보라',   color: '#a855f7' },
      { id: 'pink',   name: '분홍',   color: '#ff7ac0' },
    ],
    outfit: [
      { id: 'default', name: '기본',   color: null },
      { id: 'red',     name: '빨강',   color: '#ef4444' },
      { id: 'orange',  name: '주황',   color: '#f97316' },
      { id: 'yellow',  name: '노랑',   color: '#facc15' },
      { id: 'green',   name: '초록',   color: '#22c55e' },
      { id: 'blue',    name: '파랑',   color: '#3b82f6' },
      { id: 'purple',  name: '보라',   color: '#a855f7' },
      { id: 'black',   name: '검정',   color: '#1f2937' },
    ],
    acc: [
      { id: 'none',      name: '없음' },
      { id: 'sunglasses', name: '선글라스' },
      { id: 'crown',     name: '왕관' },
      { id: 'headband',  name: '헤드밴드' },
      { id: 'ballcap',   name: '볼캡' },
    ],
  };

  /* ===== 낚시터 ===== */
  HJ.POND = {
    id: 'pond', name: '환장 낚시터',
    x: 3255, y: 1600, rx: 320, ry: 156,
    pier: { x1: 2930, x2: 3232, y: 1600, hh: 24 },
    npc: { id: 'angler', x: 2896, y: 1672, name: '낚시꾼 김씨', icon: '🎣' },
  };
  HJ.FISH = [
    { id: 'carp',     name: '붕어',           rarity: 'common', chance: 18, coins: [30, 55],  exp: [8, 13],   size: [12, 28], sell: 25, icon: '🐟' },
    { id: 'pira',     name: '피라미',         rarity: 'common', chance: 18, coins: [25, 45],  exp: [7, 12],   size: [8, 16],  sell: 20, icon: '🐠' },
    { id: 'slipper',  name: '낡은 슬리퍼',     rarity: 'common', chance: 18, coins: [40, 70],  exp: [8, 12],   size: [24, 28], sell: 35, icon: '🩴' },
    { id: 'cup',      name: '빈 컵라면',       rarity: 'common', chance: 18, coins: [35, 60],  exp: [8, 12],   size: [9, 10],  sell: 30, icon: '🍜' },
    { id: 'goldcarp', name: '황금 붕어',       rarity: 'rare',   chance: 6,  coins: [120, 180], exp: [30, 42], size: [20, 36], sell: 110, icon: '✨' },
    { id: 'pot',      name: '뚝배기',          rarity: 'rare',   chance: 6,  coins: [150, 220], exp: [32, 44], size: [18, 22], sell: 140, icon: '🍲' },
    { id: 'spoon',    name: '국밥 숟가락',     rarity: 'rare',   chance: 6,  coins: [110, 170], exp: [28, 40], size: [16, 20], sell: 100, icon: '🥄' },
    { id: 'eel',      name: '전설의 장어',     rarity: 'rare',   chance: 6,  coins: [180, 260], exp: [45, 60], size: [40, 70], sell: 170, icon: '🐍' },
    { id: 'goldkoi',  name: '환장 금잉어',     rarity: 'legend', chance: 2,  coins: [500, 700], exp: [100, 130], size: [45, 70], sell: 480, icon: '🏆' },
    { id: 'sock',     name: '다이아몬드 양말', rarity: 'legend', chance: 2,  coins: [600, 900], exp: [110, 150], size: [22, 26], sell: 550, icon: '💎' },
  ];
  HJ.RARITY = {
    common: { name: '일반', color: '#cbd5e1', bg: 'rgba(148,163,184,0.22)' },
    rare:   { name: '희귀', color: '#38bdf8', bg: 'rgba(56,189,248,0.22)' },
    legend: { name: '전설', color: '#fbbf24', bg: 'rgba(251,191,36,0.24)' },
  };

  /* 최대 레벨 — 향후 패치에서 이 상수만 올리면 된다 */
  HJ.MAX_LEVEL = 100;

  /* 레벨업 필요 경험치 (lv → lv+1) */
  const EXP_TABLE = [0, 20, 32, 46, 62, 80, 100, 125, 150, 180, 215, 250, 290, 340, 400, 470, 540, 620, 700, 800];
  HJ.expNeed = function (lv) {
    if (lv >= HJ.MAX_LEVEL) return Infinity;
    if (lv < EXP_TABLE.length) return EXP_TABLE[lv];
    return Math.round(500 + lv * 60 + Math.pow(lv - 18, 2.2) * 5);
  };

  /* 유틸 */
  const U = (HJ.U = {});
  U.TAU = Math.PI * 2;
  U.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  U.lerp = function (a, b, t) { return a + (b - a) * t; };
  U.dist = function (ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); };
  U.rand = function (a, b) { return a + Math.random() * (b - a); };
  U.randInt = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  U.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  U.uid = function () {
    try {
      if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    } catch (e) { /* ignore */ }
    return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  };
  U.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  U.fmt = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  U.mulberry = function (seed) {
    let a = seed >>> 0;
    return function () {
      a += 0x6D2B79F5;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.defaultStyle = function () { return { hair: -1, hairColor: -1, outfit: 0, acc: 0 }; };
  U.normStyle = function (s) {
    const d = U.defaultStyle();
    if (!s || typeof s !== 'object') return d;
    const out = {
      hair: Number.isInteger(s.hair) ? s.hair : -1,
      hairColor: Number.isInteger(s.hairColor) ? s.hairColor : -1,
      outfit: Number.isInteger(s.outfit) ? s.outfit : 0,
      acc: Number.isInteger(s.acc) ? s.acc : 0,
    };
    if (out.hair < -1 || out.hair >= HJ.STYLE.hair.length) out.hair = -1;
    if (out.hairColor < -1 || out.hairColor >= HJ.STYLE.hairColor.length) out.hairColor = -1;
    if (out.outfit < 0 || out.outfit >= HJ.STYLE.outfit.length) out.outfit = 0;
    if (out.acc < 0 || out.acc >= HJ.STYLE.acc.length) out.acc = 0;
    return out;
  };
})();
