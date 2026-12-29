/* =========================================================
   환장 온라인 RPG v1.0.0 — config.js
   전역 상수 · 월드 좌표 · 몬스터/아이템/물고기 · 유틸
   (좌표계: 아이소메트릭 화면 픽셀 공간, x→오른쪽, y→아래)
   ========================================================= */
(function () {
  'use strict';
  const HJ = (window.HJ = window.HJ || {});

  HJ.CONFIG = {
    version: '1.0.0',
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
    { zone: 'slime',  kind: 'slime',    n: 10 },
    { zone: 'slime',  kind: 'bugslime', n: 3 },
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
