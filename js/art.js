/* =========================================================
   환장 온라인 RPG — art.js
   2.5D 아이소메트릭 절차적 아트 (바닥 · 건물 · 캐릭터 · 몬스터 · 이펙트)
   성능 규칙: shadowBlur/backdrop-filter 금지, 정적 바닥은 오프스크린 캐시
   ========================================================= */
(function () {
  'use strict';
  const HJ = window.HJ;
  const TAU = Math.PI * 2;
  const U = HJ.U;
  const FONT = "'Jua','Black Han Sans','Noto Sans CJK KR','Malgun Gothic',sans-serif";
  const HEAVY = "'Black Han Sans','Jua','Noto Sans CJK KR',sans-serif";

  /* -------------------- 기본 도형 헬퍼 -------------------- */
  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  }
  function fillRR(g, x, y, w, h, r, color) { rr(g, x, y, w, h, r); g.fillStyle = color; g.fill(); }
  function ellipse(g, x, y, rx, ry, fill, stroke, lw) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); }
  }
  function diamond(g, x, y, hw, hh, fill, stroke, lw) {
    g.beginPath(); g.moveTo(x, y - hh); g.lineTo(x + hw, y); g.lineTo(x, y + hh); g.lineTo(x - hw, y); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); }
  }
  function poly(g, pts, fill, stroke, lw) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); }
  }
  function glowEllipse(g, x, y, rx, ry, color) {
    const gr = g.createRadialGradient(x, y, 0, x, y, rx);
    gr.addColorStop(0, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save();
    g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y);
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, rx, 0, TAU); g.fill();
    g.restore();
  }
  function glowCircle(g, x, y, r, c0, c1) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, c0 || 'rgba(255,240,180,0.7)');
    gr.addColorStop(0.45, c1 || 'rgba(255,200,90,0.28)');
    gr.addColorStop(1, 'rgba(255,200,90,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  function signBoard(g, x, y, w, h, text, bg, fg, border, fs) {
    fillRR(g, x - w / 2, y - h / 2, w, h, Math.min(8, h / 2), bg);
    if (border) { rr(g, x - w / 2, y - h / 2, w, h, Math.min(8, h / 2)); g.strokeStyle = border; g.lineWidth = 2.5; g.stroke(); }
    g.fillStyle = fg;
    g.font = '700 ' + (fs || Math.round(h * 0.56)) + 'px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, x, y + 1);
  }

  /* 아이소메트릭 박스: 바닥 다이아몬드 중심(x,y) 기준 */
  function box(g, x, y, hw, hh, wh, cL, cR, cT) {
    const T = [x, y - hh], R = [x + hw, y], B = [x, y + hh], L = [x - hw, y];
    if (cL) poly(g, [[L[0], L[1]], [B[0], B[1]], [B[0], B[1] - wh], [L[0], L[1] - wh]], cL);
    if (cR) poly(g, [[B[0], B[1]], [R[0], R[1]], [R[0], R[1] - wh], [B[0], B[1] - wh]], cR);
    if (cT) poly(g, [[T[0], T[1] - wh], [R[0], R[1] - wh], [B[0], B[1] - wh], [L[0], L[1] - wh]], cT);
    return { T: T, R: R, B: B, L: L, topY: y - wh };
  }
  /* 오른쪽 벽면(정면) 좌표: u=0 → B, u=1 → R */
  function wallR(x, y, hw, hh, u) { return [x + hw * u, y + hh * (1 - u)]; }
  function wallLRect(g, x, y, hw, hh, u1, u2, botOff, topOff, fill, stroke, lw) {
    const a = wallR(x, y, hw, hh, u1), b = wallR(x, y, hw, hh, u2);
    poly(g, [[a[0], a[1] - botOff], [b[0], b[1] - botOff], [b[0], b[1] - topOff], [a[0], a[1] - topOff]], fill, stroke, lw);
  }
  function wallLLRect(g, x, y, hw, hh, u1, u2, botOff, topOff, fill, stroke, lw) {
    // 왼쪽 벽: u=0 → L(x-hw,y), u=1 → B(x,y+hh)
    const a = [x - hw + hw * u1, y + hh * u1], b = [x - hw + hw * u2, y + hh * u2];
    poly(g, [[a[0], a[1] - botOff], [b[0], b[1] - botOff], [b[0], b[1] - topOff], [a[0], a[1] - topOff]], fill, stroke, lw);
  }

  /* -------------------- 바닥(정적) 캔버스 -------------------- */
  function buildFloor() {
    const W = HJ.WORLD.w, H = HJ.WORLD.h;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const rnd = U.mulberry(20261229);

    // 1) 잔디 바탕
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#3f8358');
    gr.addColorStop(0.55, '#357350');
    gr.addColorStop(1, '#2b6146');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);

    // 2) 큰 얼룩 패치
    for (let i = 0; i < 70; i++) {
      const px = rnd() * W, py = rnd() * H, rx = 80 + rnd() * 220, ry = rx * (0.35 + rnd() * 0.2);
      g.fillStyle = rnd() < 0.5 ? 'rgba(120,190,120,0.07)' : 'rgba(10,40,30,0.08)';
      g.beginPath(); g.ellipse(px, py, rx, ry, 0, 0, TAU); g.fill();
    }
    // 3) 잔디 결
    for (let i = 0; i < 2600; i++) {
      const px = rnd() * W, py = rnd() * H;
      const hgt = 3 + rnd() * 4;
      g.strokeStyle = rnd() < 0.5 ? 'rgba(150,220,140,0.20)' : 'rgba(16,60,40,0.20)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(px - 2, py); g.lineTo(px - 3, py - hgt);
      g.moveTo(px, py); g.lineTo(px, py - hgt * 1.2);
      g.moveTo(px + 2, py); g.lineTo(px + 3, py - hgt);
      g.stroke();
    }
    // 4) 작은 꽃
    for (let i = 0; i < 160; i++) {
      const px = rnd() * W, py = rnd() * H;
      g.fillStyle = ['rgba(255,255,255,0.5)', 'rgba(255,220,120,0.55)', 'rgba(255,150,200,0.45)'][i % 3];
      g.beginPath(); g.arc(px, py, 1.8 + rnd() * 1.4, 0, TAU); g.fill();
    }

    // 5) 사냥터 바닥
    const z = HJ.ZONES;
    // 슬라임 들판
    ellipse(g, z.slime.x, z.slime.y, z.slime.rx + 26, z.slime.ry + 16, 'rgba(150,205,110,0.55)');
    ellipse(g, z.slime.x, z.slime.y, z.slime.rx, z.slime.ry, 'rgba(170,220,120,0.5)', 'rgba(90,150,70,0.5)', 4);
    for (let i = 0; i < 9; i++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * 0.82;
      const px = z.slime.x + Math.cos(a) * z.slime.rx * d, py = z.slime.y + Math.sin(a) * z.slime.ry * d;
      ellipse(g, px, py, 20 + rnd() * 22, 9 + rnd() * 9, 'rgba(110,200,220,0.35)', 'rgba(180,240,250,0.4)', 2);
    }
    // 고블린 골목
    ellipse(g, z.goblin.x, z.goblin.y, z.goblin.rx + 24, z.goblin.ry + 14, 'rgba(96,74,110,0.42)');
    ellipse(g, z.goblin.x, z.goblin.y, z.goblin.rx, z.goblin.ry, 'rgba(112,88,128,0.45)', 'rgba(70,50,86,0.5)', 4);
    for (let i = 0; i < 26; i++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * 0.9;
      const px = z.goblin.x + Math.cos(a) * z.goblin.rx * d, py = z.goblin.y + Math.sin(a) * z.goblin.ry * d;
      g.fillStyle = 'rgba(60,44,74,0.5)';
      g.beginPath(); g.ellipse(px, py, 4 + rnd() * 7, 2 + rnd() * 3, rnd() * 3, 0, TAU); g.fill();
      if (i % 5 === 0) { // 작은 뼈다귀
        g.strokeStyle = 'rgba(235,230,215,0.55)'; g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(px - 7, py); g.lineTo(px + 7, py - 2); g.stroke();
      }
    }
    // 환장 보스 아레나
    ellipse(g, z.arena.x, z.arena.y, z.arena.rx + 30, z.arena.ry + 18, 'rgba(40,26,48,0.7)');
    ellipse(g, z.arena.x, z.arena.y, z.arena.rx, z.arena.ry, '#3a2a44', '#f97316', 4);
    ellipse(g, z.arena.x, z.arena.y, z.arena.rx * 0.68, z.arena.ry * 0.68, null, 'rgba(249,115,22,0.55)', 3);
    ellipse(g, z.arena.x, z.arena.y, z.arena.rx * 0.36, z.arena.ry * 0.36, null, 'rgba(251,191,36,0.6)', 3);
    for (let i = 0; i < 14; i++) { // 균열
      const a = i / 14 * TAU + rnd() * 0.2;
      const r1 = 0.4 + rnd() * 0.15, r2 = 0.72 + rnd() * 0.24;
      g.strokeStyle = 'rgba(249,115,22,' + (0.35 + rnd() * 0.35) + ')';
      g.lineWidth = 1.6 + rnd() * 1.8;
      g.beginPath();
      g.moveTo(z.arena.x + Math.cos(a) * z.arena.rx * r1, z.arena.y + Math.sin(a) * z.arena.ry * r1);
      g.lineTo(z.arena.x + Math.cos(a + 0.12) * z.arena.rx * r2, z.arena.y + Math.sin(a + 0.12) * z.arena.ry * r2);
      g.stroke();
    }

    // 6) 길 (광장 → 전직소 · 사냥터 · 낚시터)
    const cxp = HJ.WORLD.cx, cyp = HJ.WORLD.cy;
    const paths = [];
    HJ.HALLS.forEach(function (h) {
      paths.push([[cxp, cyp], [U.lerp(cxp, h.x, 0.55), U.lerp(cyp, h.y + h.hw * 0.5, 0.55)], [h.x, h.y + h.hw * 0.5 + 22]]);
    });
    paths.push([[cxp, cyp], [HJ.SALON.x, HJ.SALON.y + 10]]);
    paths.push([[1690, 1080], [1560, 1300], [1470, 1420], [1470, 1540]]);
    paths.push([[2110, 1080], [2300, 1250], [2420, 1400], [2420, 1500]]);
    paths.push([[1730, 1150], [1670, 1300], [1700, 1480], [1810, 1590], [1900, 1650]]);
    paths.push([[2420, 1510], [2700, 1570], [2900, 1600], [HJ.POND.pier.x1, 1600]]);
    function strokePath(pts, w, color) {
      g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const last = pts[pts.length - 1];
      g.lineTo(last[0], last[1]);
      g.stroke();
    }
    paths.forEach(function (p) { strokePath(p, 40, 'rgba(60,44,30,0.28)'); });
    paths.forEach(function (p) { strokePath(p, 34, '#c2a878'); });
    paths.forEach(function (p) { strokePath(p, 24, '#d6bf93'); });
    // 길 위 디딤돌 점
    paths.forEach(function (p) {
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1];
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n = Math.floor(d / 26);
        for (let k = 0; k < n; k++) {
          const tt = k / n;
          const px = U.lerp(a[0], b[0], tt) + (rnd() - 0.5) * 16, py = U.lerp(a[1], b[1], tt) + (rnd() - 0.5) * 8;
          ellipse(g, px, py, 4 + rnd() * 3, 2 + rnd() * 1.5, 'rgba(160,135,95,0.55)');
        }
      }
    });

    // 7) 환장 광장
    const P = HJ.PLAZA;
    ellipse(g, P.x, P.y, P.rx + 18, P.ry + 10, 'rgba(80,60,40,0.35)');
    ellipse(g, P.x, P.y, P.rx, P.ry, '#d9c69c');
    ellipse(g, P.x, P.y, P.rx * 0.86, P.ry * 0.86, '#e3d2ab', '#c7b07e', 3);
    ellipse(g, P.x, P.y, P.rx * 0.6, P.ry * 0.6, '#eadcb9', '#c7b07e', 2.5);
    ellipse(g, P.x, P.y, P.rx * 0.36, P.ry * 0.36, '#d9c69c', '#c7b07e', 2.5);
    // 방사형 줄눈
    g.strokeStyle = 'rgba(160,132,90,0.5)'; g.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU + 0.08;
      g.beginPath();
      g.moveTo(P.x + Math.cos(a) * P.rx * 0.36, P.y + Math.sin(a) * P.ry * 0.36);
      g.lineTo(P.x + Math.cos(a) * P.rx * 0.98, P.y + Math.sin(a) * P.ry * 0.98);
      g.stroke();
    }
    // 중앙 무지개 원형 문양
    const cols = ['#ff5da2', '#ffb84d', '#ffe95c', '#7cf07c', '#5cd8ff', '#b18cff'];
    cols.forEach(function (cc, i) {
      ellipse(g, P.x, P.y, 150 - i * 14, 75 - i * 7, null, cc, 6);
      g.globalAlpha = 0.55; // 은은하게
      g.globalAlpha = 1;
    });
    ellipse(g, P.x, P.y, 70, 35, '#f5e9c9', '#c7b07e', 3);

    // 8) 낚시터 연못
    const D = HJ.POND;
    ellipse(g, D.x, D.y, D.rx + 30, D.ry + 20, '#8a6a44');            // 흙 둑
    ellipse(g, D.x, D.y, D.rx + 20, D.ry + 12, '#a8855a');
    const wg = g.createRadialGradient(D.x - 60, D.y - 30, 10, D.x, D.y, D.rx);
    wg.addColorStop(0, '#7fe3f5');
    wg.addColorStop(0.5, '#3fb0dc');
    wg.addColorStop(1, '#1f77ad');
    g.save();
    g.translate(D.x, D.y); g.scale(1, D.ry / D.rx); g.translate(-D.x, -D.y);
    g.fillStyle = wg; g.beginPath(); g.arc(D.x, D.y, D.rx, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.stroke();
    g.restore();
    // 물결
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2.5;
    for (let i = 0; i < 12; i++) {
      const wx = D.x - 230 + rnd() * 460, wy = D.y - 100 + rnd() * 200;
      const ndx = (wx - D.x) / (D.rx * 0.9), ndy = (wy - D.y) / (D.ry * 0.9);
      if (ndx * ndx + ndy * ndy > 0.75) continue;
      g.beginPath(); g.moveTo(wx - 18, wy); g.quadraticCurveTo(wx, wy - 5, wx + 18, wy); g.stroke();
    }
    // 연잎
    [[-110, -40], [90, -50], [150, 30], [-60, 50], [10, -75], [-170, 20]].forEach(function (o) {
      ellipse(g, D.x + o[0], D.y + o[1], 16, 8, '#4fae5a', '#2f7d3f', 2);
      g.fillStyle = '#2f7d3f'; g.beginPath(); g.moveTo(D.x + o[0], D.y + o[1]); g.lineTo(D.x + o[0] + 12, D.y + o[1] - 2); g.lineTo(D.x + o[0] + 8, D.y + o[1] + 4); g.fill();
    });
    // 나무 부두 (pier)
    const pr = D.pier;
    // 기둥
    for (let px = pr.x1 + 12; px < pr.x2; px += 64) {
      fillRR(g, px - 4, pr.y + 14, 8, 34, 3, '#5b3a1e');
      fillRR(g, px - 4, pr.y - pr.hh - 2, 8, 12, 3, '#8b5a2b');
    }
    // 판자
    g.fillStyle = '#a9713c';
    g.fillRect(pr.x1, pr.y - pr.hh, pr.x2 - pr.x1, pr.hh * 2);
    g.fillStyle = 'rgba(0,0,0,0.16)';
    g.fillRect(pr.x1, pr.y + pr.hh - 8, pr.x2 - pr.x1, 8);
    g.strokeStyle = 'rgba(70,40,15,0.55)'; g.lineWidth = 2;
    for (let px = pr.x1; px <= pr.x2; px += 16) {
      g.beginPath(); g.moveTo(px, pr.y - pr.hh); g.lineTo(px, pr.y + pr.hh); g.stroke();
    }
    g.strokeStyle = '#6b4423'; g.lineWidth = 4;
    g.strokeRect(pr.x1, pr.y - pr.hh, pr.x2 - pr.x1, pr.hh * 2);
    // 부두 끝 표지판 + 밧줄
    fillRR(g, pr.x2 - 16, pr.y - pr.hh - 26, 10, 28, 3, '#6b4423');
    ellipse(g, pr.x2 - 11, pr.y - pr.hh - 30, 8, 8, '#ffd23f', '#b8860b', 2);

    // 9) 월드 외곽 어둠 페이드
    const edge = 160;
    let eg = g.createLinearGradient(0, 0, 0, edge); eg.addColorStop(0, 'rgba(8,22,18,0.72)'); eg.addColorStop(1, 'rgba(8,22,18,0)');
    g.fillStyle = eg; g.fillRect(0, 0, W, edge);
    eg = g.createLinearGradient(0, H, 0, H - edge); eg.addColorStop(0, 'rgba(8,22,18,0.72)'); eg.addColorStop(1, 'rgba(8,22,18,0)');
    g.fillStyle = eg; g.fillRect(0, H - edge, W, edge);
    eg = g.createLinearGradient(0, 0, edge, 0); eg.addColorStop(0, 'rgba(8,22,18,0.72)'); eg.addColorStop(1, 'rgba(8,22,18,0)');
    g.fillStyle = eg; g.fillRect(0, 0, edge, H);
    eg = g.createLinearGradient(W, 0, W - edge, 0); eg.addColorStop(0, 'rgba(8,22,18,0.72)'); eg.addColorStop(1, 'rgba(8,22,18,0)');
    g.fillStyle = eg; g.fillRect(W - edge, 0, edge, H);

    return c;
  }

  /* =========================================================
     전직소 건물 12곳 (+ 미용실 · 만물상) — 2.5D
     ========================================================= */
  function drawHall(g, h, t) {
    const x = h.x, y = h.y, hw = h.hw, hh = hw * 0.5;
    diamond(g, x, y + 5, hw + 18, hh + 9, 'rgba(8,14,24,0.25)');
    switch (h.art) {
      case 'dojo': artDojo(g, x, y, hw, hh, h, t); break;
      case 'gym': artGym(g, x, y, hw, hh, h, t); break;
      case 'jjimjil': artJjimjil(g, x, y, hw, hh, h, t); break;
      case 'gukbap': artGukbap(g, x, y, hw, hh, h, t); break;
      case 'rider': artRider(g, x, y, hw, hh, h, t); break;
      case 'batter': artBatter(g, x, y, hw, hh, h, t); break;
      case 'chicken': artChicken(g, x, y, hw, hh, h, t); break;
      case 'pc': artPc(g, x, y, hw, hh, h, t); break;
      case 'salary': artSalary(g, x, y, hw, hh, h, t); break;
      case 'debugg': artDebugg(g, x, y, hw, hh, h, t); break;
      case 'hero': artHero(g, x, y, hw, hh, h, t); break;
      case 'temple': artTemple(g, x, y, hw, hh, h, t); break;
      default: box(g, x, y, hw, hh, 60, '#2b3445', '#3d4a63', '#5a6c8c');
    }
  }

  function doorGlowR(g, x, y, hw, hh, u1, u2, dh, frame, glowA, glowB) {
    const a = wallR(x, y, hw, hh, u1), b = wallR(x, y, hw, hh, u2);
    wallLRect(g, x, y, hw, hh, u1 - 0.04, u2 + 0.04, 0, dh + 7, frame);
    const lg = g.createLinearGradient(0, a[1], 0, a[1] - dh);
    lg.addColorStop(0, glowA); lg.addColorStop(1, glowB);
    poly(g, [[a[0], a[1]], [b[0], b[1]], [b[0], b[1] - dh], [a[0], a[1] - dh]], lg);
  }

  /* 1. 무술 도장 */
  function artDojo(g, x, y, hw, hh, h, t) {
    box(g, x, y, hw + 12, hh + 6, 12, '#8f99a6', '#aab5c2', '#c4ced8'); // 석축
    const by = y - 12, wh = 58;
    box(g, x, by, hw, hh, wh, '#f5ecd6', '#e3d5b6', '#c9b78f');
    // 기둥
    fillRR(g, x - hw - 3, by - wh - 2, 8, wh + 4, 2, '#7c2d12');
    fillRR(g, x - 4, by + hh - wh, 8, wh + 2, 2, '#8a3415');
    fillRR(g, x + hw - 4, by - wh - 2, 8, wh + 4, 2, '#7c2d12');
    // 창살창
    wallLRect(g, x, by, hw, hh, 0.3, 0.62, 20, 46, '#5b4630');
    wallLRect(g, x, by, hw, hh, 0.34, 0.58, 24, 42, '#ffe9b0');
    // 문
    doorGlowR(g, x, by, hw, hh, 0.32, 0.62, 46, '#7c2d12', '#ffd98a', '#b45309');
    // 지붕 (팔작 기와)
    const ty = by - wh;
    const L = [x - hw - 16, ty], T = [x, ty - hh], R = [x + hw + 16, ty], B = [x, ty + hh + 6];
    const ap = [x, ty - hh - 40];
    poly(g, [L, B, ap], '#33475f');
    poly(g, [B, R, ap], '#48607d');
    // 기와 줄
    g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 2;
    for (let i = 1; i < 5; i++) {
      const u = i / 5;
      g.beginPath(); g.moveTo(ap[0], ap[1]); g.lineTo(U.lerp(L[0], B[0], u), U.lerp(L[1], B[1], u)); g.stroke();
      g.beginPath(); g.moveTo(ap[0], ap[1]); g.lineTo(U.lerp(R[0], B[0], u), U.lerp(R[1], B[1], u)); g.stroke();
    }
    // 처마선
    g.strokeStyle = '#d7e0ec'; g.lineWidth = 3.5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(L[0], L[1]); g.lineTo(B[0], B[1]); g.lineTo(R[0], R[1]); g.stroke();
    // 용마루 장식
    ellipse(g, ap[0], ap[1], 7, 5, '#fbbf24', '#b45309', 2);
    ellipse(g, L[0], L[1], 4, 4, '#e2e8f0');
    ellipse(g, B[0], B[1], 5, 5, '#e2e8f0');
    ellipse(g, R[0], R[1], 4, 4, '#e2e8f0');
    // 현수막 간판
    signBoard(g, x + hw * 0.62, ty + 34, 92, 26, h.name, '#7f1d1d', '#fde68a', '#fbbf24', 16);
    // 깃발
    fillRR(g, x - hw - 34, ty - 70, 5, 118, 2, '#5b4630');
    const fw = Math.sin(t * 3) * 4;
    poly(g, [[x - hw - 29, ty - 66], [x - hw + 12 + fw, ty - 58], [x - hw - 29, ty - 42]], '#dc2626');
  }

  /* 2. 격투 헬스장 */
  function artGym(g, x, y, hw, hh, h, t) {
    const wh = 82;
    box(g, x, y, hw, hh, wh, '#2c3347', '#3d4763', '#566382');
    // 유리창 띠
    wallLRect(g, x, y, hw, hh, 0.08, 0.92, 30, 66, '#0ea5e9');
    wallLRect(g, x, y, hw, hh, 0.08, 0.92, 30, 34, '#38bdf8');
    for (let i = 1; i < 5; i++) wallLRect(g, x, y, hw, hh, i / 5 - 0.012, i / 5 + 0.012, 30, 66, '#2c3347');
    // 문
    doorGlowR(g, x, y, hw, hh, 0.38, 0.64, 48, '#facc15', '#fde68a', '#b45309');
    // 옥상 덤벨
    const ty = y - wh;
    ellipse(g, x - 26, ty, 8, 14, '#1f2937', '#f97316', 2.5);
    ellipse(g, x + 26, ty, 8, 14, '#1f2937', '#f97316', 2.5);
    fillRR(g, x - 24, ty - 4, 48, 8, 3, '#94a3b8');
    // 네온 간판
    const pulse = 0.75 + 0.25 * Math.sin(t * 4);
    g.globalAlpha = pulse;
    signBoard(g, x, ty - hh - 22, 136, 32, h.name, '#111827', '#ff5da2', '#ff5da2', 19);
    g.globalAlpha = 1;
    // 'GYM' 네온
    g.fillStyle = '#22d3ee'; g.font = '700 14px ' + HEAVY; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('GYM', x, ty - hh - 44);
  }

  /* 3. 화덕 찜질방 */
  function artJjimjil(g, x, y, hw, hh, h, t) {
    const wh = 62;
    box(g, x, y, hw, hh, wh, '#8f4632', '#b05a40', '#7a3a29');
    // 벽돌 줄
    g.strokeStyle = 'rgba(60,20,10,0.35)'; g.lineWidth = 1.6;
    for (let k = 14; k < wh; k += 13) {
      g.beginPath(); g.moveTo(x - hw, y - k); g.lineTo(x, y + hh - k); g.lineTo(x + hw, y - k); g.stroke();
    }
    // 돔
    const ty = y - wh;
    g.beginPath(); g.ellipse(x, ty, hw * 0.88, 58, 0, Math.PI, TAU); g.closePath();
    const dg = g.createLinearGradient(x - hw, ty - 58, x + hw, ty);
    dg.addColorStop(0, '#d97a4e'); dg.addColorStop(1, '#9c4a30');
    g.fillStyle = dg; g.fill();
    g.strokeStyle = 'rgba(60,20,10,0.4)'; g.lineWidth = 2; g.stroke();
    // 돔 벽돌 호
    for (let i = 1; i < 4; i++) {
      g.beginPath(); g.ellipse(x, ty, hw * 0.88 * (i / 4), 58 * (i / 4), 0, Math.PI, TAU); g.stroke();
    }
    // 굴뚝 + 연기
    const chx = x - hw * 0.45, chy = ty - 42;
    fillRR(g, chx - 9, chy - 30, 18, 34, 3, '#7a3a29');
    fillRR(g, chx - 12, chy - 34, 24, 8, 3, '#5b2b1e');
    for (let i = 0; i < 3; i++) {
      const p = ((t * 0.45 + i * 0.33) % 1);
      g.fillStyle = 'rgba(240,240,240,' + (0.5 * (1 - p)) + ')';
      g.beginPath(); g.arc(chx + Math.sin(p * 6 + i) * 8, chy - 36 - p * 40, 6 + p * 10, 0, TAU); g.fill();
    }
    // 아궁이(화덕 입구)
    const a = wallR(x, y, hw, hh, 0.36), b = wallR(x, y, hw, hh, 0.64);
    g.save();
    poly(g, [[a[0], a[1]], [b[0], b[1]], [b[0], b[1] - 46], [a[0], a[1] - 46]], '#2a1210');
    const fg = g.createRadialGradient((a[0] + b[0]) / 2, a[1] - 14, 2, (a[0] + b[0]) / 2, a[1] - 16, 40);
    fg.addColorStop(0, '#fff3b0'); fg.addColorStop(0.4, '#ff9d2e'); fg.addColorStop(1, '#7c2d12');
    g.globalAlpha = 0.75 + 0.25 * Math.sin(t * 7);
    poly(g, [[a[0] + 6, a[1] - 4], [b[0] - 6, b[1] - 6], [b[0] - 6, b[1] - 32], [a[0] + 6, a[1] - 30]], fg);
    g.globalAlpha = 1;
    g.restore();
    // 간판
    signBoard(g, x + hw * 0.5, ty + 50, 108, 26, h.name, '#3b1c14', '#fdba74', '#fb923c', 16);
  }

  /* 4. 국밥 본점 */
  function artGukbap(g, x, y, hw, hh, h, t) {
    const wh = 62;
    box(g, x, y, hw, hh, wh, '#b8834b', '#9c6b39', '#d3a768');
    // 나무 기둥 줄
    g.strokeStyle = 'rgba(80,45,15,0.3)'; g.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      const p = wallR(x, y, hw, hh, i / 4);
      g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], p[1] - wh); g.stroke();
    }
    // 차양 (빨강/흰 줄무늬)
    const ty = y - wh;
    for (let i = 0; i < 8; i++) {
      const u1 = i / 8, u2 = (i + 1) / 8;
      wallLRect(g, x, y, hw + 10, hh + 5, u1, u2, 46, 62, i % 2 ? '#fef3c7' : '#dc2626');
    }
    // 문
    doorGlowR(g, x, y, hw, hh, 0.34, 0.62, 44, '#5b3a1e', '#ffe08a', '#b45309');
    // 홍등
    [-0.10, 0.72].forEach(function (u, i) {
      const p = wallR(x, y, hw, hh, u);
      const sway = Math.sin(t * 2.5 + i) * 2;
      g.strokeStyle = '#3f2a12'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(p[0], p[1] - 62); g.lineTo(p[0] + sway, p[1] - 52); g.stroke();
      ellipse(g, p[0] + sway, p[1] - 42, 9, 11, '#ef4444', '#7f1d1d', 2);
      ellipse(g, p[0] + sway, p[1] - 42, 4, 8, 'rgba(255,220,120,0.55)');
      fillRR(g, p[0] + sway - 4, p[1] - 54, 8, 4, 1, '#fbbf24');
    });
    // 옥상 가마솥 + 김
    ellipse(g, x + 8, ty - 6, 34, 15, '#1f2937', '#0f172a', 2.5);
    ellipse(g, x + 8, ty - 14, 34, 13, '#374151', '#94a3b8', 2);
    fillRR(g, x + 2, ty - 30, 12, 8, 3, '#94a3b8');
    for (let i = 0; i < 3; i++) {
      const p = ((t * 0.5 + i * 0.33) % 1);
      g.fillStyle = 'rgba(255,255,255,' + (0.42 * (1 - p)) + ')';
      g.beginPath(); g.arc(x - 6 + Math.sin(p * 5 + i) * 10, ty - 24 - p * 40, 6 + p * 9, 0, TAU); g.fill();
    }
    signBoard(g, x - hw * 0.4, ty - hh - 16, 104, 28, h.name, '#7f1d1d', '#fff7ed', '#fbbf24', 17);
  }

  /* 5. 배달 라이더소 */
  function artRider(g, x, y, hw, hh, h, t) {
    const wh = 70;
    box(g, x, y, hw, hh, wh, '#115e59', '#0f766e', '#134e4a');
    // 셔터 문
    wallLRect(g, x, y, hw, hh, 0.26, 0.74, 2, 54, '#334155');
    for (let k = 8; k < 54; k += 9) wallLRect(g, x, y, hw, hh, 0.27, 0.73, k, k + 4, '#facc15');
    wallLRect(g, x, y, hw, hh, 0.26, 0.74, 2, 54, null, '#0f172a', 3);
    // 간판
    const ty = y - wh;
    signBoard(g, x, ty - hh - 18, 132, 30, h.name, '#052e2b', '#fde047', '#22c55e', 18);
    // 옥상 배달박스
    fillRR(g, x - 26, ty - 30, 38, 30, 5, '#facc15');
    fillRR(g, x - 26, ty - 30, 38, 9, 4, '#fde047');
    g.fillStyle = '#0f172a'; g.font = '700 13px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('빠름', x - 7, ty - 13);
    // 오토바이 (오른쪽 옆)
    const sx = x + hw + 34, sy = y + 16;
    ellipse(g, sx + 2, sy + 2, 26, 8, 'rgba(0,0,0,0.25)');
    ellipse(g, sx - 16, sy, 9, 9, '#0f172a', '#94a3b8', 2.5);
    ellipse(g, sx + 16, sy, 9, 9, '#0f172a', '#94a3b8', 2.5);
    poly(g, [[sx - 16, sy - 2], [sx - 4, sy - 16], [sx + 14, sy - 14], [sx + 16, sy - 2]], '#22c55e', '#052e2b', 2);
    fillRR(g, sx + 12, sy - 34, 4, 22, 2, '#334155');
    fillRR(g, sx + 8, sy - 38, 14, 5, 2, '#94a3b8');
    fillRR(g, sx + 20, sy - 32, 20, 18, 4, '#facc15');
    // 라바콘
    poly(g, [[x - hw - 26, y + 22], [x - hw - 16, y + 2], [x - hw - 6, y + 22]], '#f97316');
    fillRR(g, x - hw - 30, y + 20, 28, 5, 2, '#ea580c');
  }

  /* 6. 야구 연습장 */
  function artBatter(g, x, y, hw, hh, h, t) {
    // 인조잔디
    diamond(g, x, y, hw + 8, hh + 4, '#2f7d4a', '#1f5c34', 3);
    const wh = 92;
    // 그물망 (앞쪽 두 벽면)
    wallLLRect(g, x, y, hw, hh, 0.02, 0.98, 0, wh, 'rgba(224,242,254,0.12)');
    wallLRect(g, x, y, hw, hh, 0.02, 0.98, 0, wh, 'rgba(224,242,254,0.12)');
    g.strokeStyle = 'rgba(240,249,255,0.4)'; g.lineWidth = 1.4;
    for (let i = 1; i < 8; i++) { // 세로줄
      const u = i / 8;
      const l = [x - hw + hw * u, y + hh * u], r = wallR(x, y, hw, hh, u);
      g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[0], l[1] - wh); g.stroke();
      g.beginPath(); g.moveTo(r[0], r[1]); g.lineTo(r[0], r[1] - wh); g.stroke();
    }
    for (let k = 12; k < wh; k += 14) { // 가로줄
      g.beginPath(); g.moveTo(x - hw, y - k); g.lineTo(x, y + hh - k); g.lineTo(x + hw, y - k); g.stroke();
    }
    // 기둥
    [[x - hw, y, '#e2e8f0'], [x, y + hh, '#f8fafc'], [x + hw, y, '#cbd5e1'], [x, y - hh, '#94a3b8']].forEach(function (p) {
      fillRR(g, p[0] - 3, p[1] - wh, 6, wh, 2, p[2]);
    });
    // 상단 배너
    signBoard(g, x, y - wh - hh + 10, 132, 30, h.name, '#1e3a8a', '#fef08a', '#facc15', 18);
    // 조명탑
    fillRR(g, x + hw + 22, y - 104, 5, 118, 2, '#475569');
    fillRR(g, x + hw + 8, y - 118, 34, 16, 4, '#1e293b');
    fillRR(g, x + hw + 12, y - 114, 10, 8, 2, '#fef9c3');
    fillRR(g, x + hw + 26, y - 114, 10, 8, 2, '#fef9c3');
    // 기대어 놓은 배트 + 공
    poly(g, [[x - hw - 30, y + 22], [x - hw - 22, y + 20], [x - hw - 6, y - 22], [x - hw - 12, y - 24]], '#d9a05b', '#7c4a1e', 2);
    ellipse(g, x - hw - 2, y + 26, 6, 6, '#f8fafc', '#dc2626', 1.5);
  }

  /* 7. 치킨 연구소 */
  function artChicken(g, x, y, hw, hh, h, t) {
    const wh = 62;
    box(g, x, y, hw, hh, wh, '#e9e2d0', '#d5ccb5', '#c2b79c');
    // 붉은 띠
    wallLRect(g, x, y, hw, hh, 0.02, 0.98, 44, 54, '#dc2626');
    // 문 + 창
    doorGlowR(g, x, y, hw, hh, 0.34, 0.62, 44, '#7c2d12', '#ffe08a', '#b45309');
    wallLRect(g, x, y, hw, hh, 0.68, 0.88, 20, 40, '#0ea5e9');
    wallLRect(g, x, y, hw, hh, 0.68, 0.88, 20, 40, null, '#f8fafc', 2.5);
    // 옥상 거대 치킨
    const ty = y - wh;
    const cxx = x - 2, cyy = ty - 26 + Math.sin(t * 2) * 2;
    ellipse(g, cxx, cyy, 30, 24, '#f5b21a', '#b45309', 3);
    ellipse(g, cxx + 8, cyy + 8, 16, 12, '#ffd45c');
    // 콤보
    ellipse(g, cxx - 10, cyy - 24, 7, 6, '#ef4444');
    ellipse(g, cxx, cyy - 28, 8, 7, '#ef4444');
    ellipse(g, cxx + 10, cyy - 24, 7, 6, '#ef4444');
    // 눈/부리
    ellipse(g, cxx + 14, cyy - 6, 3, 3.5, '#111827');
    poly(g, [[cxx + 26, cyy - 2], [cxx + 40, cyy + 2], [cxx + 26, cyy + 6]], '#f97316', '#b45309', 1.5);
    // 날개
    g.strokeStyle = '#b45309'; g.lineWidth = 3;
    g.beginPath(); g.arc(cxx - 6, cyy + 2, 12, 0.2, 2.2); g.stroke();
    // 간판
    signBoard(g, x + hw * 0.45, ty + hh + 24, 116, 26, h.name, '#b45309', '#fff7ed', '#fde68a', 17);
    // 튀김기 굴뚝
    fillRR(g, x + hw - 18, ty - 44, 16, 34, 3, '#334155');
    fillRR(g, x + hw - 21, ty - 48, 22, 7, 3, '#1e293b');
  }

  /* 8. PC방 지하 */
  function artPc(g, x, y, hw, hh, h, t) {
    const wh = 56;
    box(g, x, y, hw, hh, wh, '#1e1b4b', '#2e2a6e', '#3b3690');
    // 지하 계단 입구 (정면 오른쪽 벽)
    wallLRect(g, x, y, hw, hh, 0.22, 0.78, 0, 50, '#0b0a1f');
    for (let i = 0; i < 4; i++) {
      wallLRect(g, x, y, hw, hh, 0.26, 0.74, 4 + i * 10, 9 + i * 10, i % 2 ? '#3b3690' : '#2e2a6e');
    }
    // 지하 네온 빛
    const flick = 0.65 + 0.35 * Math.sin(t * 6);
    g.globalAlpha = flick;
    wallLRect(g, x, y, hw, hh, 0.3, 0.7, 0, 8, '#22d3ee');
    g.globalAlpha = 1;
    fillRR(g, x - hw * 0.3, y + hh * 0.72 - 46, 5, 46, 2, '#f472b6');
    fillRR(g, x + hw * 0.3, y + hh * 0.28 - 46, 5, 46, 2, '#22d3ee');
    // 간판 네온
    const ty = y - wh;
    g.globalAlpha = 0.8 + 0.2 * Math.sin(t * 5);
    signBoard(g, x, ty - hh - 26, 116, 32, h.name, '#0b0a1f', '#22d3ee', '#f472b6', 19);
    g.globalAlpha = 1;
    // 옥상 모니터
    fillRR(g, x - 30, ty - 40, 34, 24, 3, '#0f172a');
    fillRR(g, x - 26, ty - 36, 26, 16, 2, '#22d3ee');
    fillRR(g, x - 16, ty - 16, 6, 6, 1, '#475569');
    // '24시간' 배지
    fillRR(g, x + 12, ty - 36, 44, 18, 9, '#f472b6');
    g.fillStyle = '#fff'; g.font = '700 11px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('24시간', x + 34, ty - 27);
  }

  /* 9. 월급루팡 조합 (사무실 빌딩) */
  function artSalary(g, x, y, hw, hh, h, t) {
    const wh = 114;
    box(g, x, y, hw, hh, wh, '#334155', '#475569', '#5b6b80');
    // 불 켜진 창문 (일부만)
    for (let row = 0; row < 4; row++) {
      for (let c = 0; c < 5; c++) {
        const u = 0.08 + c * 0.175;
        const on = (row * 5 + c * 3) % 4 !== 0 && !(row === 0 && c === 2);
        wallLRect(g, x, y, hw, hh, u, u + 0.11, 16 + row * 24, 32 + row * 24, on ? '#7dd3fc' : '#1e293b');
      }
    }
    // 문
    doorGlowR(g, x, y, hw, hh, 0.42, 0.6, 34, '#0f172a', '#a7f3d0', '#0f766e');
    const ty = y - wh;
    // 시계
    ellipse(g, x, ty - 16, 16, 16, '#f8fafc', '#0f172a', 3);
    g.strokeStyle = '#0f172a'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x, ty - 16); g.lineTo(x, ty - 26); g.stroke();
    g.beginPath(); g.moveTo(x, ty - 16); g.lineTo(x + 7, ty - 13); g.stroke();
    // 간판
    signBoard(g, x, ty - hh - 14, 136, 30, h.name, '#0f172a', '#5eead4', '#14b8a6', 18);
    // 커피컵 간판
    ellipse(g, x + hw + 10, y - 20, 12, 14, '#f8fafc', '#0f172a', 2);
    ellipse(g, x + hw + 10, y - 28, 10, 5, '#78350f');
  }

  /* 10. 버그 격리소 */
  function artDebugg(g, x, y, hw, hh, h, t) {
    const wh = 76;
    box(g, x, y, hw, hh, wh, '#0c4a6e', '#0e7490', '#155e75');
    // 위험 경고 스트라이프
    for (let i = 0; i < 10; i++) {
      wallLRect(g, x, y, hw, hh, i / 10, (i + 0.5) / 10, 0, 10, i % 2 ? '#facc15' : '#111827');
    }
    // 격리 캡슐 3개 (정면)
    const pulse = 0.65 + 0.35 * Math.sin(t * 3);
    [0.3, 0.5, 0.7].forEach(function (u, idx) {
      wallLRect(g, x, y, hw, hh, u - 0.08, u + 0.08, 16, 60, 'rgba(103,232,249,0.25)', '#67e8f9', 2.5);
      const p = wallR(x, y, hw, hh, u);
      g.globalAlpha = pulse;
      ellipse(g, p[0], p[1] - 34 + Math.sin(t * 3 + idx) * 4, 6, 8, idx % 2 ? '#f472b6' : '#a3e635');
      g.globalAlpha = 1;
      fillRR(g, p[0] - 7, p[1] - 64, 14, 6, 2, '#67e8f9');
    });
    // 문 (왼쪽 벽)
    doorGlowR(g, x, y, hw, hh, 0.38, 0.62, 44, '#083344', '#67e8f9', '#0e7490');
    const ty = y - wh;
    signBoard(g, x, ty - hh - 22, 132, 30, h.name, '#083344', '#67e8f9', '#22d3ee', 18);
    // 안테나
    fillRR(g, x - hw + 20, ty - 44, 4, 44, 2, '#94a3b8');
    ellipse(g, x - hw + 22, ty - 46, 5, 5, '#f87171');
  }

  /* 11. 용사 협회 (성) */
  function artHero(g, x, y, hw, hh, h, t) {
    // 성벽 기단
    box(g, x, y, hw + 10, hh + 5, 16, '#475569', '#64748b', '#94a3b8');
    const by = y - 16;
    // 본체
    box(g, x, by, hw - 22, (hw - 22) * 0.5, 74, '#64748b', '#7c8ba1', '#cbd5e1');
    // 좌우 탑
    [[-1, 0], [1, 0]].forEach(function (s) {
      const tx = x + s[0] * (hw - 16), ty = by;
      box(g, tx, ty, 24, 12, 104, '#526075', '#6b7a90', '#a9b7c9');
      // 총안
      fillRR(g, tx - 12, ty - 62, 6, 12, 2, '#1e293b');
      fillRR(g, tx + 4, ty - 62, 6, 12, 2, '#1e293b');
      // 깃발
      fillRR(g, tx - 2, ty - 104 - 34, 4, 36, 2, '#475569');
      const wav = Math.sin(t * 3 + s[0]) * 3;
      poly(g, [[tx + 2, ty - 138], [tx + 26 + wav, ty - 130], [tx + 2, ty - 122]], s[0] < 0 ? '#3b82f6' : '#ef4444');
    });
    // 성문
    doorGlowR(g, x, by, hw - 22, (hw - 22) * 0.5, 0.42, 0.58, 54, '#334155', '#fde68a', '#92400e');
    // 깃발 현수막
    const bannerY = by - 46;
    fillRR(g, x - 52, bannerY, 22, 34, 3, '#1d4ed8');
    fillRR(g, x + 30, bannerY, 22, 34, 3, '#b91c1c');
    g.fillStyle = '#fbbf24'; g.font = '700 14px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('★', x - 41, bannerY + 17); g.fillText('★', x + 41, bannerY + 17);
    // 간판
    signBoard(g, x, by - 74 - 16, 124, 30, h.name, '#1e3a8a', '#fde68a', '#fbbf24', 19);
  }

  /* 12. 환장 신전 */
  function artTemple(g, x, y, hw, hh, h, t) {
    // 계단 기단
    box(g, x, y, hw + 16, hh + 8, 14, '#c4b5fd', '#ddd6fe', '#ede9fe');
    const by = y - 14;
    // 신전 본체
    box(g, x, by, hw - 28, (hw - 28) * 0.5, 70, '#7e22ce', '#9333ea', '#a855f7');
    // 기둥 4개
    [-0.72, -0.3, 0.3, 0.72].forEach(function (u) {
      const p = wallR(x, by, hw - 28, (hw - 28) * 0.5, u);
      fillRR(g, p[0] - 5, p[1] - 92, 10, 92, 3, '#f5f3ff');
      fillRR(g, p[0] - 5, p[1] - 92, 4, 92, 2, '#c4b5fd');
      fillRR(g, p[0] - 8, p[1] - 96, 16, 6, 2, '#fbbf24');
    });
    // 금빛 지붕
    const ry = by - 88;
    const L = [x - hw - 6, ry], R = [x + hw + 6, ry], ap = [x, ry - 58];
    poly(g, [[L[0], L[1]], [x, ry + hh], [ap[0], ap[1]]], '#ca8a04');
    poly(g, [[x, ry + hh], [R[0], R[1]], [ap[0], ap[1]]], '#facc15');
    g.strokeStyle = '#fef08a'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(L[0], L[1]); g.lineTo(x, ry + hh); g.lineTo(R[0], R[1]); g.stroke();
    // 떠 있는 무지개 구슬
    const oy = ry - 92 + Math.sin(t * 2) * 6;
    glowCircle(g, x, oy, 54, 'rgba(255,255,255,0.85)', 'rgba(255,120,220,0.3)');
    const cols = ['#ff5da2', '#ffb84d', '#ffe95c', '#7cf07c', '#5cd8ff', '#b18cff'];
    for (let i = 0; i < 3; i++) {
      const a = t * 1.5 + i * 1.05;
      ellipse(g, x + Math.cos(a) * 22, oy + Math.sin(a) * 8, 10, 10, cols[(i + Math.floor(t)) % 6]);
    }
    ellipse(g, x, oy, 12, 12, '#fff');
    // 간판
    signBoard(g, x, by - 30 + 8, 120, 28, h.name, '#3b0764', '#fde68a', '#fbbf24', 19);
  }

  /* -------------------- 환장 화톳불 · 버스 정류장 · 순환 버스 -------------------- */
  function drawFire(g, t) {
    const x = HJ.CAMPFIRE.x, y = HJ.CAMPFIRE.y;
    // 돌 링
    ellipse(g, x, y + 2, 44, 20, 'rgba(10,14,24,0.28)');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      ellipse(g, x + Math.cos(a) * 34, y + Math.sin(a) * 15, 8, 5, i % 2 ? '#64748b' : '#475569', '#334155', 1.5);
    }
    // 장작
    fillRR(g, x - 26, y - 8, 52, 9, 4, '#6b4423');
    g.save(); g.translate(x, y); g.rotate(0.5); fillRR(g, -24, -5, 48, 8, 4, '#7c4a1e'); g.restore();
    // 불꽃
    glowEllipse(g, x, y - 18, 90, 56, 'rgba(255,170,60,0.28)');
    const fl = Math.sin(t * 9) * 5, fl2 = Math.sin(t * 13) * 4;
    poly(g, [[x - 16, y - 4], [x - 8 + fl2, y - 30], [x, y - 18], [x + 9 - fl, y - 36], [x + 16, y - 4]], '#ef4444');
    poly(g, [[x - 11, y - 4], [x - 4 - fl2 * 0.6, y - 26], [x + 2, y - 14], [x + 7 + fl * 0.7, y - 28], [x + 11, y - 4]], '#fb923c');
    poly(g, [[x - 6, y - 4], [x + fl * 0.4, y - 18], [x + 5, y - 4]], '#fde047');
    // 불똥
    for (let i = 0; i < 3; i++) {
      const p = ((t * 0.9 + i * 0.37) % 1);
      ellipse(g, x + Math.sin(p * 7 + i * 2) * 14, y - 24 - p * 46, 2.2, 2.2, 'rgba(253,224,71,' + (1 - p).toFixed(2) + ')');
    }
  }

  function drawBusStop(g, t) {
    const x = HJ.BUS_STOP.x, y = HJ.BUS_STOP.y;
    ellipse(g, x, y + 2, 22, 8, 'rgba(10,14,24,0.28)');
    fillRR(g, x - 4, y - 96, 8, 98, 3, '#94a3b8');
    fillRR(g, x - 26, y - 60, 52, 10, 4, '#15803d');
    // 노선 표지판
    fillRR(g, x - 10, y - 122, 12, 30, 4, '#94a3b8');
    ellipse(g, x - 4, y - 126, 20, 20, '#166534', '#fde047', 3);
    g.fillStyle = '#fef08a'; g.font = '700 17px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('🚌', x - 4, y - 125);
    signBoard(g, x - 4, y - 140, 92, 20, '버스 정류장', '#fde047', '#14532d', '#166534', 12);
    // 시간표 팸플릿
    fillRR(g, x + 10, y - 52, 16, 22, 3, '#f8fafc', '#94a3b8', 1.5);
    g.fillStyle = '#16a34a';
    for (let i = 0; i < 3; i++) g.fillRect(x + 13, y - 48 + i * 5, 10, 2);
  }

  function drawBus(g, b, t) {
    const flip = Math.cos(b.ang) < 0 ? -1 : 1;
    g.save();
    g.translate(b.x, b.y);
    g.fillStyle = 'rgba(10,14,24,0.3)';
    g.beginPath(); g.ellipse(0, 4, 54, 14, 0, 0, TAU); g.fill();
    g.scale(flip, 1);
    const bounce = Math.sin(t * 12) * 1.2;
    g.translate(0, bounce);
    // 차체
    fillRR(g, -50, -58, 100, 44, 12, '#facc15', '#a16207', 3);
    fillRR(g, -50, -30, 100, 12, 6, '#16a34a');
    fillRR(g, -50, -58, 100, 10, 6, '#fde047');
    // 창문
    for (let i = 0; i < 4; i++) fillRR(g, -42 + i * 21, -50, 17, 15, 4, '#bae6fd', '#0369a1', 1.5);
    // 문
    fillRR(g, 34, -48, 13, 32, 4, '#bbf7d0', '#15803d', 2);
    // 앞 유리
    fillRR(g, -48, -50, 9, 24, 3, '#e0f2fe', '#0369a1', 1.5);
    // 노선 간판
    fillRR(g, -24, -66, 48, 13, 6, '#0f172a');
    g.fillStyle = '#fde047'; g.font = '700 9px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('환장 순환', 0, -59);
    // 바퀴
    ellipse(g, -30, -12, 11, 11, '#1f2937', '#94a3b8', 2.5);
    ellipse(g, 30, -12, 11, 11, '#1f2937', '#94a3b8', 2.5);
    ellipse(g, -30, -12, 4, 4, '#cbd5e1');
    ellipse(g, 30, -12, 4, 4, '#cbd5e1');
    g.restore();
  }

  /* -------------------- 미용실 -------------------- */
  function drawSalon(g, t) {
    const S = HJ.SALON;
    const x = S.x, y = S.y, hw = S.hw, hh = hw * 0.5;
    diamond(g, x, y + 5, hw + 16, hh + 8, 'rgba(8,14,24,0.25)');
    const wh = 64;
    box(g, x, y, hw, hh, wh, '#ffc2df', '#ffa8d2', '#ffe1ef');
    // 파스텔 줄무늬 벽
    for (let i = 0; i < 6; i++) {
      if (i % 2 === 0) wallLRect(g, x, y, hw, hh, i / 6, (i + 1) / 6, 0, wh, 'rgba(255,255,255,0.35)');
    }
    // 큰 거울 창
    wallLRect(g, x, y, hw, hh, 0.08, 0.38, 18, 50, '#bae6fd', '#f8fafc', 4);
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x + hw * 0.14, y + hh * 0.86 - 22); g.lineTo(x + hw * 0.26, y + hh * 0.74 - 42); g.stroke();
    // 문
    doorGlowR(g, x, y, hw, hh, 0.48, 0.74, 46, '#be185d', '#ffe4f1', '#db2777');
    // 차양 (분홍/흰 줄무늬)
    for (let i = 0; i < 8; i++) {
      wallLRect(g, x, y, hw + 8, hh + 4, i / 8, (i + 1) / 8, 48, 62, i % 2 ? '#ffffff' : '#f472b6');
    }
    // 옥상 가위 장식
    const ty = y - wh;
    g.save();
    g.translate(x - 6, ty - 22);
    g.rotate(-0.2);
    g.strokeStyle = '#e2e8f0'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-20, -18); g.lineTo(18, 14); g.stroke();
    g.beginPath(); g.moveTo(20, -18); g.lineTo(-18, 14); g.stroke();
    ellipse(g, -20, -22, 7, 7, null, '#f472b6', 4);
    ellipse(g, 20, -22, 7, 7, null, '#f472b6', 4);
    g.restore();
    // 간판
    signBoard(g, x + hw * 0.6, ty + 38, 104, 26, S.name, '#be185d', '#ffffff', '#f9a8d4', 17);
    // 이발소 회전 막대 (돌아가는 줄무늬)
    const px = x - hw - 18, py = y + 8;
    fillRR(g, px - 2, py - 70, 4, 76, 2, '#94a3b8');
    fillRR(g, px - 9, py - 64, 18, 46, 5, '#f8fafc');
    g.save();
    rr(g, px - 8, py - 63, 16, 44, 4); g.clip();
    for (let i = -2; i < 6; i++) {
      const off = ((t * 26) % 14);
      g.fillStyle = i % 2 ? '#ef4444' : '#3b82f6';
      g.beginPath();
      g.moveTo(px - 10, py - 63 + i * 14 + off);
      g.lineTo(px + 10, py - 63 + i * 14 + off - 8);
      g.lineTo(px + 10, py - 63 + i * 14 + off - 15);
      g.lineTo(px - 10, py - 63 + i * 14 + off - 7);
      g.closePath(); g.fill();
    }
    g.restore();
    ellipse(g, px, py - 67, 8, 6, '#fbbf24', '#b45309', 2);
    ellipse(g, px, py - 15, 8, 6, '#fbbf24', '#b45309', 2);
  }

  /* -------------------- 만물상 노점 -------------------- */
  function drawStall(g, t) {
    const S = HJ.MERCHANT_STALL;
    const x = S.x, y = S.y, hw = S.hw, hh = hw * 0.5;
    diamond(g, x, y + 4, hw + 14, hh + 6, 'rgba(8,14,24,0.22)');
    // 카운터
    box(g, x, y, hw, hh, 30, '#92400e', '#b45309', '#d97706');
    // 앞면 물건 진열
    const items = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
    for (let i = 0; i < 5; i++) {
      const u = 0.14 + i * 0.18;
      const p = wallR(x, y, hw, hh, u);
      fillRR(g, p[0] - 5, p[1] - 42, 10, 14, 3, items[i]);
      fillRR(g, p[0] - 3, p[1] - 46, 6, 5, 2, '#f8fafc');
    }
    // 기둥 4개 + 천막
    const topY = y - 66;
    [[x - hw, y], [x + hw, y], [x, y + hh], [x, y - hh]].forEach(function (p) {
      fillRR(g, p[0] - 2.5, p[1] - 66, 5, 66, 2, '#78350f');
    });
    // 천막 (줄무늬)
    const L = [x - hw - 10, topY], B = [x, topY + hh + 4], R = [x + hw + 10, topY], T = [x, topY - hh + 4];
    const stripes = 8;
    for (let i = 0; i < stripes; i++) {
      const u1 = i / stripes, u2 = (i + 1) / stripes;
      poly(g, [[U.lerp(L[0], B[0], u1), U.lerp(L[1], B[1], u1)], [U.lerp(L[0], B[0], u2), U.lerp(L[1], B[1], u2)],
        [U.lerp(T[0], R[0], u2), U.lerp(T[1], R[1], u2)], [U.lerp(T[0], R[0], u1), U.lerp(T[1], R[1], u1)]], i % 2 ? '#fde68a' : '#dc2626');
      poly(g, [[U.lerp(B[0], R[0], u1), U.lerp(B[1], R[1], u1)], [U.lerp(B[0], R[0], u2), U.lerp(B[1], R[1], u2)],
        [U.lerp(T[0], R[0], u2), U.lerp(T[1], R[1], u2)], [U.lerp(T[0], R[0], u1), U.lerp(T[1], R[1], u1)]], i % 2 ? '#fef3c7' : '#ef4444');
    }
    // 간판
    signBoard(g, x, topY + hh + 22, 86, 24, '만물상', '#7c2d12', '#fde68a', '#fbbf24', 15);
  }

  /* -------------------- 장식물 -------------------- */
  function drawDecor(g, d, t) {
    const x = d.x, y = d.y;
    switch (d.type) {
      case 'tree': {
        const s = d.s || 1;
        ellipse(g, x, y + 2, 22 * s, 9 * s, 'rgba(8,14,24,0.25)');
        fillRR(g, x - 5 * s, y - 34 * s, 10 * s, 36 * s, 4, '#6b4423');
        const sw = Math.sin(t * 1.6 + d.seed) * 3;
        ellipse(g, x - 16 * s + sw, y - 46 * s, 24 * s, 20 * s, '#2f7d4a');
        ellipse(g, x + 16 * s + sw, y - 50 * s, 24 * s, 21 * s, '#358a53');
        ellipse(g, x + sw, y - 70 * s, 30 * s, 26 * s, '#3fa262');
        ellipse(g, x - 8 * s + sw, y - 78 * s, 14 * s, 10 * s, 'rgba(255,255,255,0.14)');
        break;
      }
      case 'bush': {
        ellipse(g, x, y + 2, 18, 7, 'rgba(8,14,24,0.2)');
        ellipse(g, x - 8, y - 6, 13, 10, '#2f7d4a');
        ellipse(g, x + 8, y - 8, 14, 11, '#3a9a5c');
        ellipse(g, x, y - 14, 14, 12, '#45b06a');
        break;
      }
      case 'lamp': {
        ellipse(g, x, y + 2, 16, 6, 'rgba(8,14,24,0.25)');
        fillRR(g, x - 3, y - 74, 6, 76, 3, '#334155');
        fillRR(g, x - 10, y - 82, 20, 10, 4, '#1e293b');
        glowCircle(g, x, y - 78, 46, 'rgba(255,240,170,0.85)', 'rgba(255,210,90,0.22)');
        ellipse(g, x, y - 76, 7, 7, '#fff7cc');
        glowEllipse(g, x, y + 4, 70, 34, 'rgba(255,228,130,0.16)');
        break;
      }
      case 'board': {
        ellipse(g, x, y + 2, 40, 12, 'rgba(8,14,24,0.25)');
        fillRR(g, x - 30, y - 52, 6, 54, 2, '#6b4423');
        fillRR(g, x + 24, y - 52, 6, 54, 2, '#6b4423');
        fillRR(g, x - 42, y - 96, 84, 52, 6, '#8b5a2b');
        fillRR(g, x - 36, y - 90, 72, 40, 4, '#c49a6c');
        fillRR(g, x - 30, y - 86, 22, 16, 2, '#fef9c3');
        fillRR(g, x - 4, y - 84, 20, 24, 2, '#fde68a');
        fillRR(g, x + 20, y - 86, 12, 14, 2, '#fff');
        signBoard(g, x, y - 100, 54, 16, '환장 게시판', '#7c2d12', '#fde68a', null, 10);
        break;
      }
      case 'sign': {
        fillRR(g, x - 3, y - 46, 6, 48, 2, '#6b4423');
        signBoard(g, x, y - 56, 108, 28, d.text, d.bg || '#14532d', '#f8fafc', '#0b3d18', 15);
        if (d.arrow) {
          g.fillStyle = '#f8fafc';
          g.beginPath(); g.moveTo(x - 8, y - 22); g.lineTo(x + 8, y - 22); g.lineTo(x, y - 12); g.closePath(); g.fill();
        }
        break;
      }
      case 'rock': {
        ellipse(g, x, y + 2, 16, 6, 'rgba(8,14,24,0.22)');
        poly(g, [[x - 14, y], [x - 8, y - 14], [x + 4, y - 18], [x + 14, y - 8], [x + 12, y + 2]], '#64748b', '#334155', 2);
        poly(g, [[x - 8, y - 14], [x + 4, y - 18], [x + 2, y - 8], [x - 6, y - 6]], '#94a3b8');
        break;
      }
      case 'reed': {
        const sw = Math.sin(t * 2 + d.seed) * 4;
        g.strokeStyle = '#3f7a3a'; g.lineWidth = 3; g.lineCap = 'round';
        for (let i = -1; i <= 1; i++) {
          g.beginPath(); g.moveTo(x + i * 6, y); g.quadraticCurveTo(x + i * 8 + sw * 0.5, y - 20, x + i * 10 + sw, y - 36 - Math.abs(i) * 6); g.stroke();
        }
        fillRR(g, x - 3 + sw, y - 44, 6, 14, 3, '#a16207');
        break;
      }
      default: break;
    }
  }

  /* -------------------- 캐릭터 외형 팔레트 -------------------- */
  const JOB_OUT = {
    baesu:        { body: '#f1f5f9', trim: '#94a3b8', pants: '#64748b', hair: '#2b2233', weapon: 'fist',      extra: 'tank' },
    kaljaebi:     { body: '#1f2937', trim: '#ef4444', pants: '#111827', hair: '#2b2233', weapon: 'knife',     extra: 'headband' },
    helchang:     { body: '#111827', trim: '#f97316', pants: '#1f2937', hair: '#1f2937', weapon: 'dumbbell',  extra: 'muscle' },
    jjimjil:      { body: '#f97316', trim: '#fff7ed', pants: '#c2410c', hair: '#2b2233', weapon: 'staff',     extra: 'towel' },
    gukbap:       { body: '#dc2626', trim: '#fff7ed', pants: '#7f1d1d', hair: '#2b2233', weapon: 'ladle',     extra: 'apron' },
    rider:        { body: '#16a34a', trim: '#fde047', pants: '#1f2937', hair: '#1f2937', weapon: 'box',       extra: 'helmet' },
    batter:       { body: '#2563eb', trim: '#f8fafc', pants: '#e2e8f0', hair: '#1f2937', weapon: 'bat',       extra: 'ballcap' },
    chicken:      { body: '#f8fafc', trim: '#dc2626', pants: '#e2e8f0', hair: '#6b4226', weapon: 'drumstick', extra: 'chef' },
    pcgoblin:     { body: '#4c1d95', trim: '#22d3ee', pants: '#1e1b4b', hair: '#111827', weapon: 'keyboard',  extra: 'headset' },
    salary:       { body: '#f8fafc', trim: '#0f172a', pants: '#1f2937', hair: '#1f2937', weapon: 'pencil',    extra: 'tie' },
    debugg:       { body: '#0e7490', trim: '#a5f3fc', pants: '#164e63', hair: '#111827', weapon: 'swatter',   extra: 'glasses' },
    hero:         { body: '#f59e0b', trim: '#fef3c7', pants: '#78350f', hair: '#fbbf24', weapon: 'greatsword', extra: 'cape' },
    hwanjangwang: { body: '#7c3aed', trim: '#fbbf24', pants: '#4c1d95', hair: '#f8fafc', weapon: 'rainbow',   extra: 'aura' },
  };

  function drawWeapon(g, kind, swing, tint) {
    g.save();
    g.rotate(swing);
    switch (kind) {
      case 'fist':
        ellipse(g, 0, -8, 6.5, 6.5, '#ffd9b3', '#b98a63', 1.5);
        g.strokeStyle = 'rgba(120,70,40,0.55)'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(-3, -10); g.lineTo(3, -10); g.stroke();
        break;
      case 'knife':
        poly(g, [[0, -34], [-4, -14], [4, -14]], '#e2e8f0', '#64748b', 1.5);
        fillRR(g, -2, -14, 4, 11, 1.5, '#7c2d12');
        fillRR(g, -5, -14, 10, 3, 1, '#fbbf24');
        break;
      case 'dumbbell':
        fillRR(g, -2, -30, 4, 24, 2, '#94a3b8');
        fillRR(g, -9, -38, 18, 9, 3, '#334155', '#f97316', 2);
        fillRR(g, -9, -12, 18, 9, 3, '#334155', '#f97316', 2);
        break;
      case 'staff':
        fillRR(g, -2, -36, 4, 34, 2, '#6b4423');
        ellipse(g, 0, -40, 6, 7, '#fb923c', '#fef08a', 1.5);
        ellipse(g, 0, -40, 3, 3.5, '#fef9c3');
        break;
      case 'ladle':
        fillRR(g, -1.8, -34, 3.6, 32, 2, '#94a3b8');
        g.beginPath(); g.arc(0, -36, 7, 0.15, Math.PI - 0.15); g.closePath();
        g.fillStyle = '#cbd5e1'; g.fill(); g.strokeStyle = '#475569'; g.lineWidth = 1.5; g.stroke();
        break;
      case 'box':
        fillRR(g, -11, -38, 22, 20, 4, '#facc15', '#a16207', 2);
        fillRR(g, -11, -38, 22, 6, 3, '#fde047');
        g.fillStyle = '#0f172a'; g.font = '700 8px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('빠름', 0, -25);
        break;
      case 'bat':
        poly(g, [[-1.6, -4], [1.6, -4], [5, -39], [-5, -39]], '#d9a05b', '#7c4a1e', 1.8);
        fillRR(g, -2.2, -12, 4.4, 10, 1.5, '#334155');
        break;
      case 'drumstick':
        fillRR(g, -1.6, -16, 3.2, 14, 1.4, '#f8fafc');
        ellipse(g, 0, -28, 9.5, 11.5, '#d97706', '#92400e', 2);
        ellipse(g, -3, -31, 3.5, 4.5, '#fbbf24');
        break;
      case 'keyboard':
        fillRR(g, -11, -30, 22, 12, 3, '#1e293b', '#22d3ee', 1.8);
        g.fillStyle = '#22d3ee';
        for (let i = 0; i < 4; i++) g.fillRect(-8 + i * 4.4, -27, 2.6, 2.2);
        for (let i = 0; i < 4; i++) g.fillRect(-8 + i * 4.4, -23, 2.6, 2.2);
        break;
      case 'pencil':
        poly(g, [[-3, -6], [3, -6], [3, -34], [-3, -34]], '#facc15', '#a16207', 1.5);
        poly(g, [[-3, -34], [3, -34], [0, -42]], '#f8fafc', '#64748b', 1.2);
        ellipse(g, 0, -43, 1.6, 2, '#1f2937');
        fillRR(g, -3.2, -8, 6.4, 6, 2, '#f472b6');
        break;
      case 'swatter':
        fillRR(g, -1.8, -22, 3.6, 20, 1.4, '#92400e');
        ellipse(g, 0, -30, 10, 12, '#ef4444', '#7f1d1d', 2);
        g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(-6, -34); g.lineTo(6, -26); g.moveTo(6, -34); g.lineTo(-6, -26); g.moveTo(-8, -30); g.lineTo(8, -30); g.stroke();
        break;
      case 'greatsword':
        poly(g, [[-4, -16], [-5, -44], [0, -52], [5, -44], [4, -16]], '#e2e8f0', '#94a3b8', 2);
        poly(g, [[0, -18], [0, -48]], null, 'rgba(255,255,255,0.75)', 1.6);
        fillRR(g, -9, -17, 18, 4.5, 2, '#fbbf24');
        fillRR(g, -2.2, -14, 4.4, 12, 1.5, '#7c2d12');
        break;
      case 'rainbow': {
        const cols = ['#ff5da2', '#ffb84d', '#ffe95c', '#7cf07c', '#5cd8ff', '#b18cff'];
        for (let i = 0; i < 6; i++) {
          g.fillStyle = cols[i];
          g.fillRect(-5 + i * 1.7, -46, 1.8, 30);
        }
        poly(g, [[-5, -46], [0, -56], [5.2, -46]], '#ffffff');
        fillRR(g, -8, -17, 16, 4.5, 2, '#fbbf24');
        fillRR(g, -2.2, -14, 4.4, 12, 1.5, '#3b0764');
        break;
      }
      default: break;
    }
    g.restore();
  }

  /* 플레이어/원격 캐릭터 그리기 */
  function drawChar(g, o, t) {
    const dir = o.facing < 0 ? -1 : 1;
    const moving = !!o.moving;
    const stride = moving ? Math.sin(o.walkT * 12) : 0;
    const bob = moving ? Math.abs(Math.sin(o.walkT * 12)) * 2.2 : Math.sin(t * 2.2 + (o.seed || 0)) * 0.8;
    const jobId = o.jobId || 'baesu';
    const job = HJ.JOBS[jobId] || HJ.JOBS.baesu;
    const out = JOB_OUT[jobId] || JOB_OUT.baesu;
    const style = U.normStyle(o.style);
    const gender = o.gender === 'f' ? 'f' : 'm';
    const skin = o.skin || '#ffd9b3';
    // 머리색
    const hairCol = style.hairColor >= 0 ? HJ.STYLE.hairColor[style.hairColor].color : (jobId === 'hero' ? '#fbbf24' : jobId === 'hwanjangwang' ? '#f8fafc' : jobId === 'salary' ? '#1f2937' : '#2b2233');
    // 옷 색 보정
    const tint = style.outfit > 0 ? HJ.STYLE.outfit[style.outfit].color : null;
    const bodyCol = tint || out.body;
    const trimCol = out.trim;
    // 헤어 스타일
    const hairStyle = style.hair >= 0 ? HJ.STYLE.hair[style.hair].id : (gender === 'f' ? 'long' : 'basic');

    g.save();
    g.translate(o.x, o.y);
    // 그림자
    g.fillStyle = 'rgba(10,16,28,0.30)';
    g.beginPath(); g.ellipse(0, 1, 17, 7, 0, 0, TAU); g.fill();

    if (o.dead) {
      g.rotate(dir * -1.35);
      g.translate(-8, -2);
      g.globalAlpha = 0.55;
    }
    g.scale(dir, 1);
    g.translate(0, -bob);

    // ---- 뒤쪽 레이어 ----
    if (jobId === 'hwanjangwang') {
      const a = 0.28 + 0.12 * Math.sin(t * 4);
      glowEllipse(g, 0, -34, 44, 46, 'rgba(196,120,255,' + a + ')');
      glowEllipse(g, 0, -34, 26, 30, 'rgba(255,160,240,' + (a * 0.9) + ')');
    }
    if (out.extra === 'cape') {
      const wav = Math.sin(t * 5) * 3;
      poly(g, [[-8, -44], [4, -44], [-4 + wav, -8], [-22 + wav, -6], [-18, -30]], '#dc2626', '#7f1d1d', 1.5);
    }
    if (out.extra === 'box' || out.extra === 'helmet') { // 배달 가방
      fillRR(g, -22, -52, 15, 20, 4, '#facc15', '#a16207', 1.5);
      fillRR(g, -22, -52, 15, 5, 3, '#fde047');
    }
    if (hairStyle === 'long') {
      fillRR(g, -14, -58, 28, 30, 10, hairCol);
    }

    // ---- 다리 ----
    const legOff = stride * 3;
    fillRR(g, -11, -18 + Math.max(0, legOff), 9, 17, 4, out.pants);
    fillRR(g, 2, -18 + Math.max(0, -legOff), 9, 17, 4, out.pants);
    // 신발
    fillRR(g, -12, -4 + Math.max(0, legOff), 11, 5, 2.5, '#1f2937');
    fillRR(g, 1, -4 + Math.max(0, -legOff), 11, 5, 2.5, '#1f2937');

    // ---- 몸통 ----
    fillRR(g, -13, -44, 26, 29, 9, bodyCol);
    // 몸통 디테일
    if (out.extra === 'tank') {
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.fillRect(-9, -44, 3, 9); g.fillRect(6, -44, 3, 9);
      fillRR(g, -13, -22, 26, 4, 2, 'rgba(148,163,184,0.6)');
    } else if (out.extra === 'apron') {
      fillRR(g, -8, -38, 16, 22, 3, '#fff7ed');
      fillRR(g, -8, -30, 16, 2, 1, '#f97316');
    } else if (out.extra === 'tie') {
      fillRR(g, -7, -44, 14, 8, 2, bodyCol);
      poly(g, [[-3, -44], [3, -44], [4, -26], [0, -20], [-4, -26]], '#dc2626');
      fillRR(g, 4, -36, 7, 9, 2, '#fef08a', '#b45309', 1);
    } else if (out.extra === 'chef') {
      g.fillStyle = '#cbd5e1';
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-4, -36 + i * 7, 1.5, 0, TAU); g.arc(4, -36 + i * 7, 1.5, 0, TAU); g.fill(); }
      fillRR(g, -13, -24, 26, 4, 2, '#facc15');
    } else if (out.extra === 'helmet' || out.extra === 'muscle' || out.extra === 'arm') {
      if (out.extra === 'helmet') fillRR(g, -13, -34, 26, 5, 2, '#fde047');
    } else if (jobId === 'hero') {
      fillRR(g, -9, -42, 18, 10, 3, '#fde68a');
      fillRR(g, -13, -22, 26, 5, 2, '#fbbf24');
      ellipse(g, 0, -33, 3.5, 3.5, '#ef4444');
    } else if (jobId === 'hwanjangwang') {
      fillRR(g, -13, -22, 26, 5, 2, '#fbbf24');
      g.fillStyle = '#fde68a';
      g.beginPath(); g.arc(-6, -34, 2, 0, TAU); g.arc(0, -38, 2, 0, TAU); g.arc(6, -34, 2, 0, TAU); g.fill();
    } else if (jobId === 'kaljaebi') {
      fillRR(g, -13, -23, 26, 5, 2, '#ef4444');
    } else if (jobId === 'jjimjil') {
      poly(g, [[-8, -44], [0, -32], [8, -44]], '#fff7ed');
    } else if (jobId === 'pcgoblin') {
      fillRR(g, -11, -44, 22, 8, 4, '#312e81');
    } else if (jobId === 'debugg') {
      fillRR(g, -13, -30, 26, 3, 1.5, '#67e8f9');
    } else if (jobId === 'rider') {
      fillRR(g, -13, -30, 26, 4, 2, '#fde047');
    } else if (jobId === 'batter') {
      fillRR(g, -13, -33, 26, 4, 2, '#f8fafc');
    } else if (jobId === 'chicken') {
      fillRR(g, -13, -22, 26, 4, 2, '#facc15');
    } else if (jobId === 'gukbap') {
      fillRR(g, -13, -22, 26, 4, 2, '#fff7ed');
    }

    // ---- 뒤팔 ----
    fillRR(g, -18, -42, 7, 20, 3.5, bodyCol);

    // ---- 머리 ----
    const hx = 0, hy = -56;
    // 목
    fillRR(g, -4, -48, 8, 8, 3, skin);
    // 얼굴
    ellipse(g, hx, hy, 13, 13, skin, 'rgba(120,70,40,0.25)', 1.2);
    // 귀
    ellipse(g, hx - 13, hy + 1, 3, 4, skin);
    // 앞머리
    if (hairStyle === 'basic' || hairStyle === 'short') {
      g.fillStyle = hairCol;
      g.beginPath(); g.arc(hx, hy - 3, 13.4, Math.PI * 1.03, Math.PI * 1.97); g.closePath(); g.fill();
      fillRR(g, hx - 13, hy - 8, 26, 5, 2, hairCol);
    } else if (hairStyle === 'long') {
      g.fillStyle = hairCol;
      g.beginPath(); g.arc(hx, hy - 3, 13.6, Math.PI, TAU); g.closePath(); g.fill();
      fillRR(g, hx - 14, hy - 8, 12, 22, 4, hairCol);
      fillRR(g, hx + 4, hy - 8, 11, 8, 3, hairCol);
    } else if (hairStyle === 'perm') {
      g.fillStyle = hairCol;
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        g.beginPath(); g.arc(hx + Math.cos(a) * 12, hy - 6 + Math.sin(a) * 10, 7.5, 0, TAU); g.fill();
      }
      g.beginPath(); g.arc(hx, hy - 12, 12, 0, TAU); g.fill();
    } else if (hairStyle === 'piky') {
      g.fillStyle = hairCol;
      g.beginPath(); g.arc(hx, hy - 4, 13.6, Math.PI * 0.98, Math.PI * 2.02); g.closePath(); g.fill();
      // 포니테일
      g.beginPath(); g.ellipse(hx - 15, hy + 4, 6, 15, 0.4, 0, TAU); g.fill();
      fillRR(g, hx - 18, hy - 2, 6, 6, 2, trimCol || '#f472b6');
      // 앞머리 넘긴 선
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(hx - 8, hy - 12); g.lineTo(hx + 8, hy - 12); g.stroke();
    }

    // 얼굴 표정
    const blink = (Math.sin(t * 1.7 + (o.seed || 0) * 3) > 0.97);
    const atkP = o.attackP >= 0 ? o.attackP : -1;
    if (blink && atkP < 0) {
      g.strokeStyle = '#1f2937'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(hx - 6, hy + 1); g.lineTo(hx - 2, hy + 1); g.moveTo(hx + 3, hy + 1); g.lineTo(hx + 7, hy + 1); g.stroke();
    } else {
      ellipse(g, hx - 4.2, hy + 1, 2, 2.4, '#1f2937');
      ellipse(g, hx + 4.8, hy + 1, 2, 2.4, '#1f2937');
      ellipse(g, hx - 4.9, hy + 0.2, 0.7, 0.8, '#ffffff');
      ellipse(g, hx + 4.1, hy + 0.2, 0.7, 0.8, '#ffffff');
    }
    // 볼터치
    ellipse(g, hx - 8, hy + 5.5, 2.6, 1.5, 'rgba(255,120,140,0.4)');
    ellipse(g, hx + 8.5, hy + 5.5, 2.6, 1.5, 'rgba(255,120,140,0.4)');
    // 입
    if (atkP >= 0) ellipse(g, hx + 0.5, hy + 7.5, 2.6, 2.8, '#7f1d1d');
    else {
      g.strokeStyle = '#7f1d1d'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(hx + 0.5, hy + 5.5, 3, 0.25, Math.PI - 0.25); g.stroke();
    }

    // ---- 직업 모자/액세서리 ----
    const ex = out.extra;
    if (ex === 'headband' || jobId === 'kaljaebi') {
      fillRR(g, hx - 14, hy - 9, 28, 4.5, 2, '#ef4444');
      poly(g, [[hx - 13, hy - 8], [hx - 24, hy - 4 + Math.sin(t * 8) * 2], [hx - 13, hy - 4]], '#ef4444');
    }
    if (ex === 'towel' || jobId === 'jjimjil') {
      fillRR(g, hx - 13, hy - 18, 26, 9, 4, '#ffffff');
      fillRR(g, hx - 13, hy - 14, 26, 2.5, 1, '#3b82f6');
    }
    if (ex === 'helmet' || jobId === 'rider') {
      g.fillStyle = '#16a34a';
      g.beginPath(); g.arc(hx, hy - 2, 14.5, Math.PI, TAU); g.closePath(); g.fill();
      fillRR(g, hx - 15, hy - 4, 30, 5, 2.5, '#15803d');
      fillRR(g, hx - 2, hy - 6, 16, 6, 3, 'rgba(186,230,253,0.85)');
    }
    if (ex === 'ballcap' || jobId === 'batter') {
      g.fillStyle = '#1d4ed8';
      g.beginPath(); g.arc(hx, hy - 4, 14.2, Math.PI, TAU); g.closePath(); g.fill();
      fillRR(g, hx + 2, hy - 6, 20, 4.5, 2.2, '#1e40af');
    }
    if (ex === 'chef' || jobId === 'chicken') {
      fillRR(g, hx - 10, hy - 34, 20, 18, 5, '#ffffff', '#cbd5e1', 1.5);
      ellipse(g, hx - 8, hy - 33, 7, 6, '#ffffff');
      ellipse(g, hx + 8, hy - 33, 7, 6, '#ffffff');
      ellipse(g, hx, hy - 36, 8, 6, '#ffffff');
      fillRR(g, hx - 12, hy - 19, 24, 5, 2, '#e2e8f0');
    }
    if (ex === 'headset' || jobId === 'pcgoblin') {
      g.strokeStyle = '#22d3ee'; g.lineWidth = 3.5;
      g.beginPath(); g.arc(hx, hy - 3, 14.5, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      fillRR(g, hx - 18, hy - 4, 6, 10, 3, '#0f172a');
      fillRR(g, hx + 12, hy - 4, 6, 10, 3, '#0f172a');
      g.strokeStyle = '#22d3ee'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(hx + 12, hy + 6); g.lineTo(hx + 4, hy + 11); g.stroke();
    }
    if (ex === 'glasses' || jobId === 'debugg') {
      g.strokeStyle = '#22d3ee'; g.lineWidth = 2;
      g.beginPath(); g.roundRect ? g.roundRect(hx - 10, hy - 3, 9, 7, 2) : g.rect(hx - 10, hy - 3, 9, 7); g.stroke();
      g.beginPath(); g.roundRect ? g.roundRect(hx + 1, hy - 3, 9, 7, 2) : g.rect(hx + 1, hy - 3, 9, 7); g.stroke();
      g.beginPath(); g.moveTo(hx - 1, hy); g.lineTo(hx + 1, hy); g.stroke();
    }
    if (jobId === 'hero') {
      // 투구 + 깃털
      g.fillStyle = '#f59e0b';
      g.beginPath(); g.arc(hx, hy - 3, 14.2, Math.PI, TAU); g.closePath(); g.fill();
      fillRR(g, hx - 15, hy - 5, 30, 5, 2.5, '#b45309');
      poly(g, [[hx, hy - 14], [hx + 4, hy - 34], [hx + 12, hy - 26], [hx + 6, hy - 14]], '#dc2626');
      fillRR(g, hx - 2, hy - 8, 16, 5, 2, '#fde68a');
    }
    if (jobId === 'hwanjangwang') {
      // 왕관
      poly(g, [[hx - 12, hy - 14], [hx - 13, hy - 27], [hx - 6, hy - 20], [hx, hy - 30], [hx + 6, hy - 20], [hx + 13, hy - 27], [hx + 12, hy - 14]], '#facc15', '#b45309', 1.8);
      ellipse(g, hx, hy - 17, 2.6, 2.6, '#ef4444');
      ellipse(g, hx - 7, hy - 17, 1.8, 1.8, '#3b82f6');
      ellipse(g, hx + 7, hy - 17, 1.8, 1.8, '#22c55e');
    }

    // ---- 스타일 악세서리 (사용자 선택) ----
    const acc = HJ.STYLE.acc[style.acc] ? HJ.STYLE.acc[style.acc].id : 'none';
    if (acc === 'sunglasses') {
      fillRR(g, hx - 11, hy - 3.5, 10, 6.5, 2.5, '#0f172a');
      fillRR(g, hx + 1, hy - 3.5, 10, 6.5, 2.5, '#0f172a');
      fillRR(g, hx - 2, hy - 2, 4, 2, 1, '#0f172a');
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(hx - 9, hy - 2.5, 3, 1.5); g.fillRect(hx + 3, hy - 2.5, 3, 1.5);
    } else if (acc === 'crown') {
      const cy2 = hy - 20;
      poly(g, [[hx - 11, cy2], [hx - 12, cy2 - 12], [hx - 5, cy2 - 6], [hx, cy2 - 14], [hx + 5, cy2 - 6], [hx + 12, cy2 - 12], [hx + 11, cy2]], '#fde047', '#a16207', 1.6);
      ellipse(g, hx, cy2 - 4, 2.2, 2.2, '#ec4899');
    } else if (acc === 'headband') {
      fillRR(g, hx - 14, hy - 10, 28, 4.5, 2, '#38bdf8');
    } else if (acc === 'ballcap') {
      g.fillStyle = '#ef4444';
      g.beginPath(); g.arc(hx, hy - 5, 14.4, Math.PI, TAU); g.closePath(); g.fill();
      fillRR(g, hx + 2, hy - 7, 21, 4.5, 2.2, '#b91c1c');
      ellipse(g, hx, hy - 17, 2.4, 2.4, '#fde047');
    }

    // ---- 앞팔 + 무기 ----
    let swing = -0.45 + Math.sin(t * 2 + (o.seed || 0)) * 0.06;
    if (atkP >= 0) {
      // 0..1 → -2.3 .. 1.25
      const e = 1 - Math.pow(1 - atkP, 2.2);
      swing = U.lerp(-2.4, 1.3, e);
    } else if (moving) {
      swing = -0.4 + Math.sin(o.walkT * 12) * 0.25;
    }
    g.save();
    g.translate(13, -34);
    drawWeapon(g, out.weapon, swing, tint);
    g.restore();
    // 팔(무기 손)
    ellipse(g, 13 + Math.cos(swing + 1.57) * 3, -34 + Math.sin(swing + 1.57) * 3, 4.5, 4.5, skin);
    fillRR(g, 9, -43, 8, 16, 4, bodyCol);

    // ---- 피격 플래시 ----
    if (o.flash > 0) {
      g.globalAlpha = Math.min(0.6, o.flash * 2.5);
      g.fillStyle = '#ffffff';
      rr(g, -15, -70, 30, 68, 12); g.fill();
      g.globalAlpha = 1;
    }
    g.restore();
  }

  /* 이름표 · 직업 배지 · 말풍선 */
  function drawNameTag(g, o, t) {
    const job = HJ.JOBS[o.jobId] || HJ.JOBS.baesu;
    const x = o.x, y = o.y - 76;
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // 이름
    g.font = '700 13px ' + FONT;
    g.lineWidth = 3.5;
    g.strokeStyle = 'rgba(10,14,26,0.85)';
    g.strokeText(o.name, x, y);
    g.fillStyle = o.isSelf ? '#fde68a' : '#ffffff';
    g.fillText(o.name, x, y);
    // 직업 배지
    const label = 'Lv.' + o.lv + ' ' + job.name;
    g.font = '700 10.5px ' + FONT;
    const tw = g.measureText(label).width + 14;
    fillRR(g, x - tw / 2, y - 19, tw, 15, 7.5, 'rgba(12,16,30,0.82)');
    g.strokeStyle = job.color; g.lineWidth = 1.5;
    rr(g, x - tw / 2, y - 19, tw, 15, 7.5); g.stroke();
    g.fillStyle = job.color;
    g.fillText(label, x, y - 11.5);
    // 말풍선
    if (o.bubble && o.bubble.until > t) {
      const txt = o.bubble.text.length > 34 ? o.bubble.text.slice(0, 33) + '…' : o.bubble.text;
      g.font = '700 12px ' + FONT;
      const bw = Math.min(190, g.measureText(txt).width + 18);
      const bx = U.clamp(x - bw / 2, x - 110, x + 110);
      const by = y - 58;
      fillRR(g, bx, by, bw, 24, 10, 'rgba(255,255,255,0.95)');
      g.fillStyle = 'rgba(255,255,255,0.95)';
      g.beginPath(); g.moveTo(x - 6, by + 23); g.lineTo(x + 6, by + 23); g.lineTo(x, by + 32); g.closePath(); g.fill();
      g.fillStyle = '#1f2937';
      g.fillText(txt, bx + bw / 2, by + 13);
    }
    g.restore();
  }

  /* NPC 그리기 */
  function drawNpc(g, n, t) {
    const look = n.look || {};
    const dir = n.facing < 0 ? -1 : 1;
    const bob = Math.sin(t * 2 + (n.x % 7)) * 1.2;
    const skin = look.skin || '#ffd9b3';
    const hair = look.hair || '#2b2233';
    const body = look.body || '#e2e8f0';
    const trim = look.trim || '#334155';
    const pants = look.pants || '#334155';
    const hat = look.hat || 'none';

    g.save();
    g.translate(n.x, n.y);
    g.fillStyle = 'rgba(10,16,28,0.3)';
    g.beginPath(); g.ellipse(0, 1, 18, 7.5, 0, 0, TAU); g.fill();
    g.scale(dir, 1);
    g.translate(0, -bob);

    // 환장신: 신성 광채
    if (hat === 'god') {
      glowEllipse(g, 0, -40, 58, 62, 'rgba(255,230,140,' + (0.3 + 0.1 * Math.sin(t * 3)) + ')');
      glowEllipse(g, 0, -40, 30, 34, 'rgba(255,255,255,0.25)');
    }
    // 뒤 레이어
    if (look.muscle) {
      fillRR(g, -24, -46, 12, 26, 5, skin); // 큰 팔
      fillRR(g, 12, -46, 12, 26, 5, skin);
    }
    // 다리
    fillRR(g, -11, -18, 9, 17, 4, pants);
    fillRR(g, 2, -18, 9, 17, 4, pants);
    fillRR(g, -12, -4, 11, 5, 2.5, '#1f2937');
    fillRR(g, 1, -4, 11, 5, 2.5, '#1f2937');
    // 몸통
    fillRR(g, -14, -46, 28, 31, 9, body);
    // 멜빵/넥타이/앞치마
    if (hat === 'tie') {
      fillRR(g, -8, -46, 16, 9, 2, body);
      poly(g, [[-3, -46], [3, -46], [4, -26], [0, -19], [-4, -26]], '#1e293b');
    } else if (hat === 'bandana' || hat === 'bucket') {
      fillRR(g, -9, -40, 18, 20, 3, hat === 'bandana' ? '#fff7ed' : '#a16207');
      fillRR(g, -9, -32, 18, 2.5, 1, trim);
    } else if (hat === 'towel') {
      fillRR(g, -8, -40, 16, 20, 3, '#fde68a');
    } else if (hat === 'visor') {
      fillRR(g, -14, -40, 28, 5, 2, trim);
      fillRR(g, -5, -37, 10, 10, 2, '#fef08a', '#b45309', 1);
    } else if (hat === 'headset') {
      fillRR(g, -14, -30, 28, 4, 2, trim);
    } else if (hat === 'hat' || hat === 'tie' || hat === 'none') {
      if (look.muscle) {
        poly(g, [[-9, -46], [0, -34], [9, -46]], skin);
      }
    }
    if (look.glasses && hat !== 'towel') {
      g.strokeStyle = trim; g.lineWidth = 2;
      g.beginPath(); g.roundRect ? g.roundRect(-9, -36, 18, 5, 2) : g.rect(-9, -36, 18, 5); g.stroke();
    }
    // 팔
    if (!look.muscle) {
      fillRR(g, -19, -44, 7, 20, 3.5, body);
      fillRR(g, 12, -44, 7, 20, 3.5, body);
    }
    // 머리
    const hy = -58;
    fillRR(g, -4, -50, 8, 8, 3, skin);
    ellipse(g, 0, hy, 13.5, 13.5, skin, 'rgba(120,70,40,0.25)', 1.2);
    // 머리카락
    g.fillStyle = hair;
    if (hat === 'god') {
      g.beginPath(); g.arc(0, hy - 3, 14, Math.PI, TAU); g.closePath(); g.fill();
      // 긴 수염
      poly(g, [[-10, hy + 8], [10, hy + 8], [4, hy + 30], [0, hy + 36], [-4, hy + 30]], '#f8fafc');
    } else if (hat === 'towel' || hat === 'chef' || hat === 'bucket') {
      g.beginPath(); g.arc(0, hy - 3, 13.5, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fill();
      fillRR(g, -14, hy - 4, 9, 14, 4, hair);
    } else if (hat === 'perm') {
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        g.beginPath(); g.arc(Math.cos(a) * 12, hy - 6 + Math.sin(a) * 10, 8, 0, TAU); g.fill();
      }
      g.beginPath(); g.arc(0, hy - 12, 12, 0, TAU); g.fill();
    } else {
      g.beginPath(); g.arc(0, hy - 3, 13.6, Math.PI, TAU); g.closePath(); g.fill();
      fillRR(g, -13.5, hy - 8, 27, 5, 2, hair);
    }
    // 얼굴
    if (look.glasses) {
      fillRR(g, -9, hy - 1, 8, 6, 2, '#0f172a'); fillRR(g, 1, hy - 1, 8, 6, 2, '#0f172a');
      fillRR(g, -1.5, hy + 1, 3, 1.6, 1, '#0f172a');
    } else {
      ellipse(g, -4.5, hy + 1, 2, 2.4, '#1f2937');
      ellipse(g, 4.8, hy + 1, 2, 2.4, '#1f2937');
    }
    // 입 / 수염
    if (look.mustache) fillRR(g, -5, hy + 5, 11, 3.5, 2, '#3f3f46');
    else if (look.beard) {
      poly(g, [[-7, hy + 6], [7, hy + 6], [3, hy + 16], [0, hy + 18], [-3, hy + 16]], '#e2e8f0');
    } else {
      g.strokeStyle = '#7f1d1d'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(0, hy + 5.5, 3.2, 0.25, Math.PI - 0.25); g.stroke();
    }
    // 모자
    if (hat === 'headband') {
      fillRR(g, -14, hy - 10, 28, 4.5, 2, trim);
      poly(g, [[-13, hy - 9], [-26, hy - 2 + Math.sin(t * 3) * 2], [-13, hy - 4]], trim);
    } else if (hat === 'towel') {
      fillRR(g, -14, hy - 20, 28, 10, 4, '#ffffff');
      fillRR(g, -14, hy - 15, 28, 2.5, 1, '#3b82f6');
    } else if (hat === 'cap') {
      g.fillStyle = trim;
      g.beginPath(); g.arc(0, hy - 4, 14.5, Math.PI, TAU); g.closePath(); g.fill();
      fillRR(g, 2, hy - 6, 21, 4.5, 2.2, trim);
    } else if (hat === 'chef') {
      fillRR(g, -10, hy - 36, 20, 18, 5, '#ffffff', '#cbd5e1', 1.5);
      ellipse(g, -8, hy - 35, 7, 6, '#ffffff'); ellipse(g, 8, hy - 35, 7, 6, '#ffffff'); ellipse(g, 0, hy - 38, 8, 6, '#ffffff');
      fillRR(g, -12, hy - 20, 24, 5, 2, '#e2e8f0');
    } else if (hat === 'headset') {
      g.strokeStyle = '#22d3ee'; g.lineWidth = 3.5;
      g.beginPath(); g.arc(0, hy - 3, 14.5, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      fillRR(g, -19, hy - 4, 6, 10, 3, '#0f172a'); fillRR(g, 13, hy - 4, 6, 10, 3, '#0f172a');
    } else if (hat === 'bandana') {
      fillRR(g, -14, hy - 10, 28, 6, 2, trim);
      poly(g, [[14, hy - 8], [24, hy - 2 + Math.sin(t * 3) * 2], [14, hy - 2]], trim);
    } else if (hat === 'bucket') {
      g.fillStyle = trim;
      g.beginPath(); g.arc(0, hy - 4, 14.5, Math.PI, TAU); g.closePath(); g.fill();
      fillRR(g, -19, hy - 6, 38, 5, 2.5, trim);
    } else if (hat === 'visor') {
      fillRR(g, -14.5, hy - 12, 29, 8, 3, trim);
      fillRR(g, -2, hy - 6, 17, 4, 2, '#1e3a8a');
      ellipse(g, 0, hy - 8, 2.5, 2.5, '#f8fafc');
    } else if (hat === 'god') {
      // 금관 + 후광
      const hyy = hy - 22;
      poly(g, [[-16, hyy], [-18, hyy - 18], [-8, hyy - 9], [0, hyy - 21], [8, hyy - 9], [18, hyy - 18], [16, hyy]], '#fde047', '#a16207', 2);
      ellipse(g, 0, hyy - 5, 3.2, 3.2, '#ec4899');
      g.strokeStyle = 'rgba(255,236,150,0.7)'; g.lineWidth = 3;
      ellipse(g, 0, hy - 8, 26, 9, null, 'rgba(255,236,150,0.75)', 3);
    }
    g.restore();
  }

  /* NPC 머리 위 마커 (! / ? / 🧳 / ✂️ / 🎣) */
  function drawNpcMarker(g, n, t, mark) {
    if (!mark) return;
    const y = n.y - 96 + Math.sin(t * 3 + n.x * 0.01) * 4;
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (mark === '!') {
      ellipse(g, n.x, y, 12, 12, '#facc15', '#92400e', 2.5);
      g.fillStyle = '#7c2d12';
      g.font = '700 18px ' + HEAVY;
      g.fillText('!', n.x, y + 1);
    } else if (mark === '?') {
      ellipse(g, n.x, y, 12, 12, '#4ade80', '#166534', 2.5);
      g.fillStyle = '#14532d';
      g.font = '700 18px ' + HEAVY;
      g.fillText('?', n.x, y + 1);
    } else if (mark === 'lock') {
      g.globalAlpha = 0.8;
      ellipse(g, n.x, y, 11, 11, 'rgba(30,41,59,0.85)');
      g.font = '700 12px ' + FONT; g.fillStyle = '#cbd5e1';
      g.fillText('🔒', n.x, y + 1);
      g.globalAlpha = 1;
    } else {
      g.font = '700 22px ' + FONT;
      g.fillText(mark, n.x, y);
    }
    g.restore();
  }

  /* -------------------- 몬스터 -------------------- */
  function drawMonster(g, m, t) {
    const def = m.def;
    const x = m.x, y = m.y;
    const seed = m.seed || 0;
    const windup = m.state === 'windup' ? 1 : 0;
    const wob = Math.sin(t * 5 + seed) * 0.08;
    g.save();
    g.translate(x, y);
    // 그림자
    g.fillStyle = 'rgba(10,16,28,0.28)';
    g.beginPath(); g.ellipse(0, 2, def.radius * 1.05, def.radius * 0.45, 0, 0, TAU); g.fill();

    if (m.kind === 'boss') {
      // 아우라
      const pulse = 0.55 + 0.25 * Math.sin(t * 3);
      g.globalAlpha = pulse * 0.5;
      ellipse(g, 0, 2, 78, 34, null, '#fb923c', 6);
      g.globalAlpha = 1;
      // 몸통
      const sq = 1 + wob * 0.6 + (windup ? 0.1 : 0);
      ellipse(g, 0, -40, 64 * sq, 52 * (2 - sq) * 0.9 + 8, '#5bd36a');
      ellipse(g, 0, -26, 60 * sq, 36, 'rgba(30,120,60,0.35)');
      ellipse(g, -18, -66, 22, 13, 'rgba(255,255,255,0.3)');
      // 왕관
      const cy = -92 + Math.sin(t * 3) * 3;
      poly(g, [[-30, cy + 10], [-34, cy - 14], [-16, cy - 2], [0, cy - 20], [16, cy - 2], [34, cy - 14], [30, cy + 10]], '#facc15', '#b45309', 3);
      ellipse(g, 0, cy - 2, 5, 5, '#ef4444');
      ellipse(g, -15, cy + 1, 3.5, 3.5, '#3b82f6');
      ellipse(g, 15, cy + 1, 3.5, 3.5, '#22c55e');
      // 눈
      ellipse(g, -22, -48, 10, 12, '#ffffff');
      ellipse(g, 22, -48, 10, 12, '#ffffff');
      ellipse(g, -20, -46, 5.5, 6.5, '#111827');
      ellipse(g, 24, -46, 5.5, 6.5, '#111827');
      g.strokeStyle = '#1f2937'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-34, -62); g.lineTo(-10, -54); g.moveTo(34, -62); g.lineTo(10, -54); g.stroke();
      // 입
      if (windup) ellipse(g, 0, -24, 14, 10, '#7f1d1d');
      else { g.strokeStyle = '#14532d'; g.lineWidth = 4; g.beginPath(); g.arc(0, -30, 16, 0.2, Math.PI - 0.2); g.stroke(); }
    } else if (m.kind === 'slime') {
      const sq = 1 + wob + (windup ? 0.14 : 0);
      const bary = -def.radius * 0.72;
      ellipse(g, 0, bary, def.radius * sq, def.radius * 0.86 * (2 - sq), '#5ed36a', '#2f8f45', 2.5);
      ellipse(g, 0, bary + 5, def.radius * 0.82, def.radius * 0.5, 'rgba(30,120,60,0.3)');
      ellipse(g, -def.radius * 0.4, bary - def.radius * 0.45, def.radius * 0.3, def.radius * 0.18, 'rgba(255,255,255,0.45)');
      // 눈
      ellipse(g, -6.5, bary - 3, 3, 3.6, '#ffffff'); ellipse(g, 6.5, bary - 3, 3, 3.6, '#ffffff');
      ellipse(g, -6, bary - 2.5, 1.7, 2.1, '#1f2937'); ellipse(g, 7, bary - 2.5, 1.7, 2.1, '#1f2937');
      if (windup) ellipse(g, 0, bary + 7, 4, 3.5, '#7f1d1d');
      else { g.strokeStyle = '#1f6e34'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, bary + 4, 3.5, 0.2, Math.PI - 0.2); g.stroke(); }
    } else if (m.kind === 'bugslime') {
      const sq = 1 + wob * 1.4 + (windup ? 0.12 : 0);
      const bary = -def.radius * 0.72;
      // 글리치 그림자 사각형
      const gx = Math.sin(t * 23 + seed) * 3;
      g.globalAlpha = 0.55;
      fillRR(g, -def.radius + gx, bary - def.radius * 0.8, def.radius * 2, def.radius * 1.4, 8, '#f0f');
      g.globalAlpha = 1;
      ellipse(g, 0, bary, def.radius * sq, def.radius * 0.88 * (2 - sq), '#22d3ee', '#0e7490', 2.5);
      ellipse(g, -def.radius * 0.35, bary - def.radius * 0.42, def.radius * 0.3, def.radius * 0.16, 'rgba(255,255,255,0.5)');
      // 붉은 눈
      ellipse(g, -6, bary - 2, 3.4, 3.4, '#ef4444', '#7f1d1d', 1.5);
      ellipse(g, 7, bary - 2, 3.4, 3.4, '#ef4444', '#7f1d1d', 1.5);
      // 픽셀 노이즈
      g.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 3; i++) {
        const px = Math.sin(t * 13 + i * 3 + seed) * def.radius * 0.7;
        g.fillRect(px, bary + 4 + i * 4, 4, 3);
      }
      g.fillStyle = '#0f172a'; g.font = '700 8px ' + FONT; g.textAlign = 'center';
      g.fillText('404', 0, bary + 12);
    } else if (m.kind === 'goblin') {
      const br = def.radius;
      const by = -br * 1.15 + Math.sin(t * 6 + seed) * 1.5;
      // 다리
      fillRR(g, -11, -14, 8, 14, 3, '#3b0764');
      fillRR(g, 3, -14, 8, 14, 3, '#3b0764');
      // 몸통
      ellipse(g, 0, by, br * 0.82, br * 0.95, '#7c3aed', '#4c1d95', 2.5);
      ellipse(g, 0, by + 4, br * 0.5, br * 0.55, 'rgba(255,255,255,0.16)');
      // 팔 + 몽둥이
      fillRR(g, -br * 0.95, by - 6, 7, 18, 3.5, '#7c3aed');
      g.save();
      g.translate(br * 0.85, by - 4);
      g.rotate(windup ? -1.2 : -0.3 + Math.sin(t * 4 + seed) * 0.15);
      fillRR(g, -2.5, -26, 5, 28, 2, '#8b5a2b');
      ellipse(g, 0, -28, 7, 8, '#6b4423', '#3f2a12', 1.5);
      g.restore();
      // 뚝배기 모자
      g.fillStyle = '#2f2a28';
      g.beginPath(); g.arc(0, by - br * 0.72, br * 0.66, Math.PI, TAU); g.closePath(); g.fill();
      fillRR(g, -br * 0.78, by - br * 0.78, br * 1.56, 6, 3, '#1c1917');
      fillRR(g, -br * 0.78, by - br * 0.8, br * 1.56, 2.5, 1.5, '#78716c');
      // 눈
      ellipse(g, -6, by - 1, 2.8, 2.8, '#fde047'); ellipse(g, 6, by - 1, 2.8, 2.8, '#fde047');
      ellipse(g, -6, by - 1, 1.2, 2.2, '#111827'); ellipse(g, 6, by - 1, 1.2, 2.2, '#111827');
      // 이빨
      g.fillStyle = '#f8fafc';
      g.beginPath(); g.moveTo(-4, by + 5); g.lineTo(-2, by + 9); g.lineTo(0, by + 5); g.lineTo(2, by + 9); g.lineTo(4, by + 5); g.closePath(); g.fill();
    }

    // 피격 플래시
    if (m.flash > 0) {
      g.globalAlpha = Math.min(0.65, m.flash * 4);
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(0, -def.radius * 0.75, def.radius * 1.05, def.radius * 0.95, 0, 0, TAU); g.fill();
      g.globalAlpha = 1;
    }
    if (m.stun > 0) {
      g.fillStyle = '#fde047';
      g.font = '700 14px ' + FONT; g.textAlign = 'center';
      g.fillText('💫', Math.sin(t * 6) * 8, -def.radius * 1.9);
    }
    g.restore();
    // 체력바 (피해를 입었을 때 · 보스 제외)
    if (!def.boss && m.hp < m.maxHp && !m.dead) {
      const bw = 40, bh = 5;
      fillRR(g, x - bw / 2, y - def.radius * 1.9 - 12, bw, bh, 2.5, 'rgba(10,14,26,0.7)');
      fillRR(g, x - bw / 2 + 1, y - def.radius * 1.9 - 11, (bw - 2) * Math.max(0, m.hp / m.maxHp), bh - 2, 1.5, '#ef4444');
    }
  }

  /* -------------------- 픽업 아이템 -------------------- */
  function drawPickup(g, p, t) {
    const bob = Math.sin(t * 5 + (p.seed || 0)) * 3;
    const y = p.y - p.z - 10 + bob;
    g.save();
    g.translate(p.x, y);
    if (p.kind === 'coin') {
      ellipse(g, 0, 0, 8, 8, '#fbbf24', '#b45309', 2);
      ellipse(g, 0, 0, 4.5, 4.5, null, '#fde68a', 1.5);
      g.fillStyle = '#92400e'; g.font = '700 9px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('₩', 0, 0.5);
    } else if (p.kind === 'exp') {
      poly(g, [[0, -8], [6, 0], [0, 8], [-6, 0]], '#38bdf8', '#0c4a6e', 1.5);
      poly(g, [[0, -4], [3, 0], [0, 4], [-3, 0]], '#e0f2fe');
    } else if (p.kind === 'ember') {
      poly(g, [[0, -10], [6, 2], [0, 8], [-6, 2]], '#fb923c', '#9a3412', 1.8);
      poly(g, [[0, -4], [3, 3], [0, 6], [-3, 3]], '#fef08a');
    } else if (p.kind === 'crispy') {
      poly(g, [[-7, 2], [-3, -7], [6, -5], [7, 4], [0, 7]], '#fbbf24', '#92400e', 1.8);
      ellipse(g, 0, 0, 2.5, 2, '#fef3c7');
    } else if (p.kind === 'jelly') {
      ellipse(g, 0, 1, 7, 6, '#4ade80', '#166534', 1.8);
      ellipse(g, -2, -1, 2, 1.4, 'rgba(255,255,255,0.6)');
    } else if (p.kind === 'potshard') {
      poly(g, [[-6, -6], [5, -7], [7, 2], [0, 7], [-7, 2]], '#9a3412', '#431407', 1.8);
    } else if (p.kind === 'bugshard') {
      fillRR(g, -6, -6, 12, 12, 3, '#22d3ee', '#0e7490', 1.8);
      ellipse(g, 0, 0, 2, 2.5, '#1e293b');
    } else {
      ellipse(g, 0, 0, 8, 8, '#fbbf24', '#b45309', 2);
    }
    g.restore();
  }

  /* -------------------- 이펙트 -------------------- */
  function drawFx(g, e, t) {
    const k = e.t / e.dur;
    const a = U.clamp(1 - k, 0, 1);
    switch (e.type) {
      case 'ring': {
        const r = U.lerp(e.r0 || 10, e.r1 || 100, 1 - Math.pow(1 - k, 2));
        g.globalAlpha = a * (e.alpha || 0.9);
        ellipse(g, e.x, e.y, r, r * 0.5, e.fill || null, e.color || '#fde047', e.lw || 6);
        g.globalAlpha = 1;
        break;
      }
      case 'slash': {
        g.save();
        g.translate(e.x, e.y - 26);
        g.scale(1, 0.55);
        g.rotate(e.ang || 0);
        g.globalAlpha = a;
        g.strokeStyle = e.color || '#fef08a';
        g.lineWidth = (e.lw || 12) * (0.6 + 0.4 * a);
        g.lineCap = 'round';
        g.beginPath();
        g.arc(0, 0, (e.r || 60) * (0.85 + 0.2 * k), -(e.spread || 1.1), (e.spread || 1.1));
        g.stroke();
        g.globalAlpha = a * 0.5;
        g.strokeStyle = '#ffffff';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, (e.r || 60) * (0.85 + 0.2 * k), -(e.spread || 1.1) * 0.8, (e.spread || 1.1) * 0.8);
        g.stroke();
        g.restore();
        break;
      }
      case 'boom': {
        const r = (e.r || 80) * (0.5 + 0.5 * Math.sqrt(k));
        g.globalAlpha = a;
        ellipse(g, e.x, e.y, r, r * 0.55, e.fill || 'rgba(251,146,60,0.55)');
        ellipse(g, e.x, e.y, r * 0.62, r * 0.34, e.color || 'rgba(254,240,138,0.85)');
        ellipse(g, e.x, e.y, r, r * 0.55, null, e.ring || '#fb923c', 4);
        g.globalAlpha = 1;
        break;
      }
      case 'hit': {
        g.globalAlpha = a;
        g.strokeStyle = e.color || '#fde047';
        g.lineWidth = 3;
        for (let i = 0; i < 5; i++) {
          const ang = (e.ang || 0) + (i - 2) * 0.45;
          const r1 = 8 + k * 26, r2 = r1 + 10 * a;
          g.beginPath();
          g.moveTo(e.x + Math.cos(ang) * r1, e.y - 22 + Math.sin(ang) * r1 * 0.6);
          g.lineTo(e.x + Math.cos(ang) * r2, e.y - 22 + Math.sin(ang) * r2 * 0.6);
          g.stroke();
        }
        g.globalAlpha = 1;
        break;
      }
      case 'lightning': {
        g.globalAlpha = a;
        g.strokeStyle = e.color || '#e0f2fe';
        g.lineWidth = 5;
        g.lineJoin = 'round';
        g.beginPath();
        let lx = e.x, ly = e.y - 230;
        g.moveTo(lx, ly);
        for (let i = 1; i <= 6; i++) {
          lx = e.x + (i % 2 ? 1 : -1) * (10 + (i * 7) % 14);
          ly = e.y - 230 + (230 / 6) * i;
          g.lineTo(lx, ly);
        }
        g.stroke();
        g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.stroke();
        ellipse(g, e.x, e.y, (e.r || 34) * (0.7 + 0.3 * k), (e.r || 34) * 0.5 * (0.7 + 0.3 * k), 'rgba(224,242,254,0.4)', e.color || '#7dd3fc', 3);
        g.globalAlpha = 1;
        break;
      }
      case 'pillar': {
        g.globalAlpha = a;
        const w = (e.w || 26) * (1 - k * 0.4);
        const lg = g.createLinearGradient(0, e.y - 240, 0, e.y);
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(0.4, e.color || 'rgba(253,224,71,0.85)');
        lg.addColorStop(1, e.color || 'rgba(253,224,71,0.95)');
        g.fillStyle = lg;
        g.fillRect(e.x - w, e.y - 240, w * 2, 240);
        g.globalAlpha = a * 0.7;
        ellipse(g, e.x, e.y, 46 * (1 + k), 22 * (1 + k), null, '#ffffff', 4);
        g.globalAlpha = 1;
        break;
      }
      case 'meteor': {
        // 낙하하는 치킨/운석: delay 후 하강
        if (e.t < e.delay) {
          ellipse(g, e.x, e.y, e.r * 0.9, e.r * 0.45, null, 'rgba(250,204,21,0.85)', 3);
          ellipse(g, e.x, e.y, e.r * 0.5, e.r * 0.25, 'rgba(250,204,21,0.16)');
        } else {
          const kk = U.clamp((e.t - e.delay) / (e.dur - e.delay), 0, 1);
          const yy = e.y - 260 * (1 - kk);
          g.globalAlpha = U.clamp(1 - kk * 0.3, 0, 1);
          ellipse(g, e.x, yy, 13, 13, e.color || '#d97706', '#92400e', 2.5);
          ellipse(g, e.x - 4, yy - 4, 4, 4, '#fde68a');
          g.globalAlpha = 1;
        }
        break;
      }
      case 'part': {
        g.globalAlpha = a;
        g.fillStyle = e.color || '#fde047';
        g.fillRect(e.x - e.size / 2, e.y - e.size / 2, e.size, e.size);
        g.globalAlpha = 1;
        break;
      }
      case 'after': {
        g.globalAlpha = a * 0.5;
        ellipse(g, e.x, e.y - 30, 14, 30, e.color || '#16a34a');
        g.globalAlpha = 1;
        break;
      }
      case 'paper': {
        g.save();
        g.translate(e.x + (e.vx || 0) * e.t, e.y - 20 + (e.vy || 0) * e.t + Math.sin(e.t * 10 + e.seed) * 8);
        g.rotate(e.t * 8 + e.seed);
        g.globalAlpha = a;
        fillRR(g, -7, -9, 14, 18, 2, e.color || '#f8fafc');
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(-4, -5, 8, 1.5); g.fillRect(-4, -1, 6, 1.5); g.fillRect(-4, 3, 8, 1.5);
        g.restore();
        break;
      }
      case 'ripple': {
        ellipse(g, e.x, e.y, 6 + k * (e.r || 26), (6 + k * (e.r || 26)) * 0.5, null, 'rgba(255,255,255,' + (a * 0.75) + ')', 2.5);
        break;
      }
      case 'splash': {
        g.globalAlpha = a;
        ellipse(g, e.x, e.y, 10 + k * 30, (10 + k * 30) * 0.5, null, '#e0f2fe', 3.5);
        g.fillStyle = '#bae6fd';
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * TAU + (e.seed || 0);
          const rr2 = k * 30;
          g.beginPath(); g.arc(e.x + Math.cos(ang) * rr2, e.y - Math.sin(k * Math.PI) * 34 + Math.sin(ang) * rr2 * 0.4, 3.5 * a + 1, 0, TAU); g.fill();
        }
        g.globalAlpha = 1;
        break;
      }
      case 'bob': {
        // 낚시 찌 + 낚싯줄
        const bx = e.bx, by = e.by;
        g.strokeStyle = 'rgba(248,250,252,0.85)'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(e.x, e.y); g.quadraticCurveTo((e.x + bx) / 2, Math.min(e.y, by) - 26, bx, by); g.stroke();
        if (e.t > 0.4) {
          const bob = Math.sin(t * 4) * 2;
          ellipse(g, bx, by + bob, 16, 8, 'rgba(15,80,120,0.28)');
          ellipse(g, bx, by + bob, 6, 6, '#ef4444', '#7f1d1d', 1.5);
          ellipse(g, bx, by + bob - 5, 3, 3, '#f8fafc');
        }
        break;
      }
      case 'sparkle': {
        g.globalAlpha = a;
        g.fillStyle = e.color || '#fde047';
        const r = 4 + 6 * (1 - k);
        g.beginPath();
        g.moveTo(e.x, e.y - r); g.lineTo(e.x + r * 0.3, e.y - r * 0.3); g.lineTo(e.x + r, e.y); g.lineTo(e.x + r * 0.3, e.y + r * 0.3);
        g.lineTo(e.x, e.y + r); g.lineTo(e.x - r * 0.3, e.y + r * 0.3); g.lineTo(e.x - r, e.y); g.lineTo(e.x - r * 0.3, e.y - r * 0.3);
        g.closePath(); g.fill();
        g.globalAlpha = 1;
        break;
      }
      default: break;
    }
  }

  /* 연못 반짝임 (매 프레임, 가벼움) */
  function drawPondShimmer(g, t) {
    const D = HJ.POND;
    for (let i = 0; i < 7; i++) {
      const a = (i * 0.9 + t * 0.15) % TAU;
      const d = 0.35 + ((i * 0.13) % 0.5);
      const px = D.x + Math.cos(a * 1.3 + i) * D.rx * d;
      const py = D.y + Math.sin(a * 2.1 + i * 2) * D.ry * d;
      const tw = 0.35 + 0.45 * Math.abs(Math.sin(t * 2.2 + i * 1.7));
      g.fillStyle = 'rgba(255,255,255,' + tw.toFixed(2) + ')';
      g.beginPath();
      g.ellipse(px, py, 7, 2, 0, 0, TAU);
      g.fill();
    }
    // 물결 잔물결 두 줄
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const px = D.x + Math.cos(t * 0.4 + i * 2.1) * D.rx * 0.5;
      const py = D.y + Math.sin(t * 0.5 + i * 1.3) * D.ry * 0.45;
      g.beginPath(); g.moveTo(px - 20, py); g.quadraticCurveTo(px, py - 5, px + 20, py); g.stroke();
    }
  }

  /* 떠돌이 상인 */
  function drawRoamer(g, r, t) {
    const bob = Math.abs(Math.sin(r.walkT * 10)) * 2.4;
    g.save();
    g.translate(r.x, r.y);
    g.fillStyle = 'rgba(10,16,28,0.3)';
    g.beginPath(); g.ellipse(0, 1, 18, 7.5, 0, 0, TAU); g.fill();
    g.scale(r.facing < 0 ? -1 : 1, 1);
    g.translate(0, -bob);
    // 배낭 (등 뒤)
    fillRR(g, -26, -58, 22, 30, 6, '#7c2d12', '#431407', 2);
    fillRR(g, -26, -58, 22, 8, 4, '#a16207');
    ellipse(g, -18, -36, 5, 5, '#facc15');
    // 다리
    const st = Math.sin(r.walkT * 10) * 3;
    fillRR(g, -10, -18 + Math.max(0, st), 9, 17, 4, '#334155');
    fillRR(g, 2, -18 + Math.max(0, -st), 9, 17, 4, '#334155');
    fillRR(g, -11, -4 + Math.max(0, st), 11, 5, 2.5, '#1f2937');
    fillRR(g, 1, -4 + Math.max(0, -st), 11, 5, 2.5, '#1f2937');
    // 망토 몸통
    fillRR(g, -14, -46, 28, 31, 9, '#4b5563');
    poly(g, [[-14, -40], [-20, -14], [0, -18], [20, -14], [14, -40]], '#374151');
    fillRR(g, -12, -26, 24, 4, 2, '#facc15');
    // 머리
    fillRR(g, -4, -50, 8, 8, 3, '#e8b98a');
    ellipse(g, 0, -58, 13.5, 13.5, '#e8b98a', 'rgba(120,70,40,0.3)', 1.2);
    // 챙 넓은 모자
    g.fillStyle = '#3f3f46';
    g.beginPath(); g.arc(0, -62, 15, Math.PI, TAU); g.closePath(); g.fill();
    fillRR(g, -20, -63, 40, 5, 2.5, '#3f3f46');
    fillRR(g, -14, -68, 28, 4, 2, '#facc15');
    // 수염 + 눈
    ellipse(g, -4.5, -57, 2, 2.4, '#1f2937'); ellipse(g, 4.8, -57, 2, 2.4, '#1f2937');
    poly(g, [[-7, -52], [7, -52], [3, -42], [0, -40], [-3, -42]], '#e2e8f0');
    // 지팡이
    fillRR(g, 14, -44, 4, 46, 2, '#8b5a2b');
    ellipse(g, 16, -48, 7, 7, '#fbbf24', '#92400e', 2);
    g.restore();
  }

  HJ.Art = {
    buildFloor: buildFloor,
    drawHall: drawHall,
    drawSalon: drawSalon,
    drawStall: drawStall,
    drawFire: drawFire,
    drawBusStop: drawBusStop,
    drawBus: drawBus,
    drawDecor: drawDecor,
    drawChar: drawChar,
    drawNameTag: drawNameTag,
    drawNpc: drawNpc,
    drawNpcMarker: drawNpcMarker,
    drawMonster: drawMonster,
    drawPickup: drawPickup,
    drawFx: drawFx,
    drawRoamer: drawRoamer,
    drawPondShimmer: drawPondShimmer,
    FONT: FONT,
    HEAVY: HEAVY,
    helpers: { rr: rr, fillRR: fillRR, ellipse: ellipse, diamond: diamond, poly: poly, glowCircle: glowCircle, signBoard: signBoard },
  };
})();
