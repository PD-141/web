// Kiếm mực cho nền thủy mặc (js/home-bg.js)
// Loại 1: Vân Đầu, Hạc Dực, Liên Hoa, Như Ý. Loại 2: Tàn Kiếm. Loại 3: Thất Tinh
// Toạ độ vẽ: khung 600 x 150, mũi kiếm hướng phải, trục y = 75. Tua vẽ riêng để lay theo gió
(function (App) {
const ink = (a) => `rgba(14,16,20,${a})`;
const clamp = (v) => Math.min(Math.max(v, 0), 1);
const ease = (v) => v * v * (3 - 2 * v);
const random = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const P = Math.PI * 2, Y = 75;
let seed = 7;
const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const path = (g, d) => new Path2D(d);
const fill = (g, d, a = .92) => { g.fillStyle = ink(a); g.fill(new Path2D(d)); };
const line = (g, d, w = 2, a = .9) => { g.strokeStyle = ink(a); g.lineWidth = w; g.stroke(new Path2D(d)); };
const dot = (g, x, y, r, a = .9) => { g.fillStyle = ink(a); g.beginPath(); g.arc(x, y, r, 0, P); g.fill(); };
const cut = (g, f) => { g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = g.strokeStyle = "#000"; f(); g.restore(); };
const clear = (g, d, w = 1.5) => cut(g, () => { g.lineWidth = w; g.stroke(new Path2D(d)); });
// Lưỡi mực: quầng thấm, thân đậm nhạt, sợi cọ khô
function wash(g, d, top = .85, mid = .45, streak = 40) {
  const p = new Path2D(d), grd = g.createLinearGradient(130, 0, 590, 0);
  grd.addColorStop(0, ink(top)); grd.addColorStop(.55, ink(mid)); grd.addColorStop(1, ink(top));
  g.save(); g.shadowColor = ink(.4); g.shadowBlur = 16; g.fillStyle = grd; g.fill(p); g.restore();
  g.save(); g.clip(p);
  for (let i = 0; i < streak; i += 1) {
    const x = rnd(130, 520), y = rnd(45, 105);
    g.strokeStyle = ink(rnd(.25, .7)); g.lineWidth = rnd(.5, 2.2);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(30, 140), y + rnd(-1.5, 1.5)); g.stroke();
  }
  g.restore();
}

function curve(g, pts, w, style) { g.strokeStyle = style; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]); g.bezierCurveTo(...pts.slice(2)); g.stroke(); }
// chuôi thon dùng chung: nửa bề rộng ở hai đầu (a) và ở giữa (m)
function body(g, y, a, m) { g.beginPath(); g.moveTo(77, y-a); g.quadraticCurveTo(110, y-m, 143, y-a); g.lineTo(143, y+a); g.quadraticCurveTo(110, y+m, 77, y+a); g.closePath(); }
function edges(g, y, ink, a, m, w) { g.strokeStyle = ink(.9); g.lineWidth = w; [-1,1].forEach(s => { g.beginPath(); g.moveTo(77, y+s*a); g.quadraticCurveTo(110, y+s*m, 143, y+s*a); g.stroke(); }); }

// Nét bút lông: bề rộng thay đổi dọc theo đường Bezier
function brush(g, p, w0, w1, a = .93, mid) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = p;
  const at = (t, a0, a1, a2, a3) => (1 - t) ** 3 * a0 + 3 * (1 - t) ** 2 * t * a1 + 3 * (1 - t) * t * t * a2 + t ** 3 * a3;
  const N = 48, L = [], R = [];
  for (let i = 0; i <= N; i += 1) {
    const t = i / N, x = at(t, x0, x1, x2, x3), y = at(t, y0, y1, y2, y3);
    const dx = at(Math.min(t + .01, 1), x0, x1, x2, x3) - at(Math.max(t - .01, 0), x0, x1, x2, x3);
    const dy = at(Math.min(t + .01, 1), y0, y1, y2, y3) - at(Math.max(t - .01, 0), y0, y1, y2, y3);
    const n = Math.hypot(dx, dy) || 1;
    const w = (mid === undefined ? w0 + (w1 - w0) * t : t < .5 ? w0 + (mid - w0) * t * 2 : mid + (w1 - mid) * (t - .5) * 2) / 2;
    L.push([x - dy / n * w, y + dx / n * w]); R.push([x + dy / n * w, y - dx / n * w]);
  }
  g.fillStyle = ink(a); g.beginPath();
  L.concat(R.reverse()).forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y));
  g.closePath(); g.fill();
}
// nét đối xứng hai bên: toạ độ y tính từ trục kiếm
const pair = (g, p, w0, w1, a, mid) => [-1, 1].forEach((s) => brush(g, p.map((v, i) => (i % 2 ? 75 + s * v : v)), w0, w1, a, mid));

const ring = (g, x, y, r, w) => { g.strokeStyle = ink(.92); g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, P); g.stroke(); };

const star = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 8; i += 1) { const a = i * P / 8, d = i % 2 ? r * .28 : r; g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); };

const linkStars = (g, pts, w) => { g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y)); g.stroke(); };

const ROW = [[205, 75], [250, 75], [295, 75], [340, 75], [385, 75], [430, 75], [475, 75]];

const slim = (h) => `M152 ${75 - h} C300 ${75 - h} 450 ${75 - h + 1} 535 ${75 - h + 3} Q570 ${75 - 5} 594 75 Q570 80 535 ${75 + h - 3} C450 ${75 + h - 1} 300 ${75 + h} 152 ${75 + h}Z`;

const waist = (a, m) => `M81 ${75 - a} Q112 ${75 - m} 144 ${75 - a} L144 ${75 + a} Q112 ${75 + m} 81 ${75 + a}Z`;

const caps = (g) => { fill(g, "M81 67.500 L85 68 L85 82 L81 82.500Z"); fill(g, "M140 67.500 L145 67 L145 83 L140 82.500Z"); };

const both = (f) => [-1, 1].forEach(f);

const collar = (g) => fill(g, "M143 68 Q150 66 154 70 L157 75 L154 80 Q150 84 143 82Z", .95);

// ---- Chuôi ----
const HILTS = {
  may(g, y, ink) {
    const grip = () => { g.beginPath(); g.moveTo(77, y-7); g.quadraticCurveTo(110, y-3.5, 142, y-6.5); g.lineTo(142, y+6.5); g.quadraticCurveTo(110, y+3.5, 77, y+7); g.closePath(); };
    g.fillStyle = ink(.88); grip(); g.fill();
    g.save(); grip(); g.clip(); g.globalCompositeOperation = "destination-out"; g.strokeStyle = "rgba(0,0,0,.6)"; g.lineWidth = 1;
    for (let x = 70; x < 150; x += 9) { g.beginPath(); g.moveTo(x, y-9); g.lineTo(x+12, y+9); g.moveTo(x+12, y-9); g.lineTo(x, y+9); g.stroke(); }
    g.restore();
    g.fillStyle = ink(.92);
    g.beginPath();
    g.moveTo(141, y-6);
    g.bezierCurveTo(145, y-12, 143, y-20, 135, y-23);
    g.bezierCurveTo(142, y-31, 157, y-27, 156, y-16);
    g.bezierCurveTo(156, y-9, 160, y-7, 166, y);
    g.bezierCurveTo(160, y+7, 156, y+9, 156, y+16);
    g.bezierCurveTo(157, y+27, 142, y+31, 135, y+23);
    g.bezierCurveTo(143, y+20, 145, y+12, 141, y+6);
    g.closePath(); g.fill();
    // nét xoáy mây để trắng
    g.save(); g.globalCompositeOperation = "destination-out"; g.strokeStyle = "rgba(0,0,0,.85)"; g.lineWidth = 1.4;
    [-1, 1].forEach(s => { g.beginPath(); g.moveTo(152, y+s*4); g.bezierCurveTo(149, y+s*11, 153, y+s*22, 145, y+s*22); g.bezierCurveTo(140, y+s*22, 141, y+s*16, 146, y+s*17); g.stroke(); });
    g.restore();
  },
  hac(g, y, ink) {
    g.strokeStyle = ink(.9); g.lineWidth = 1.4;
    [-1, 1].forEach(s => { g.beginPath(); g.moveTo(77, y+s*6); g.quadraticCurveTo(110, y+s*3.5, 143, y+s*6); g.stroke(); });
    g.lineWidth = 1; g.strokeStyle = ink(.6);
    for (let x = 82; x < 138; x += 7) { g.beginPath(); g.moveTo(x, y-4.5); g.quadraticCurveTo(x+7, y, x+6, y+4.5); g.stroke(); }
    g.fillStyle = ink(.9);
    [-1, 1].forEach(s => {
      // lông dài
      g.beginPath(); g.moveTo(142, y+s*3);
      g.bezierCurveTo(140, y+s*22, 156, y+s*33, 188, y+s*29);
      g.bezierCurveTo(167, y+s*24, 156, y+s*18, 154, y+s*5); g.closePath(); g.fill();
      // hai lông tơ
      g.lineWidth = 1.5; g.strokeStyle = ink(.65);
      g.beginPath(); g.moveTo(142, y+s*13); g.quadraticCurveTo(149, y+s*38, 171, y+s*37); g.stroke();
      g.lineWidth = .9;
      g.beginPath(); g.moveTo(157, y+s*17); g.quadraticCurveTo(165, y+s*20, 177, y+s*19); g.stroke();
    });
    g.beginPath(); g.ellipse(148, y, 9, 7, 0, 0, Math.PI*2); g.fill();
    g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(148, y, 2.6, 0, Math.PI*2); g.fill(); g.restore();
  },
  lien(g, y, ink) { // Liên Hoa: ba cánh sen, chuôi chuỗi hạt
    const petal = (ang, len, w, alpha) => { g.save(); g.translate(142, y); g.rotate(ang); g.fillStyle = ink(alpha); g.beginPath(); g.moveTo(0,0); g.bezierCurveTo(len*.25,-w, len*.7,-w*.75, len, 0); g.bezierCurveTo(len*.7,w*.75, len*.25,w, 0,0); g.fill(); g.restore(); };
    [-1,1].forEach(s => { petal(s*1.32, 31, 9, .6); petal(s*.72, 34, 11, .88); });
    petal(0, 28, 10, .95);
    cut(g, () => { g.lineWidth = 1; [-1,1].forEach(s => curve(g, [145,y+s*3, 150,y+s*13, 156,y+s*18, 162,y+s*20], 1, "rgba(0,0,0,.8)")); });
    curve(g, [77,y, 100,y, 120,y, 143,y], 1.4, ink(.8));
    g.fillStyle = ink(.9); for (let i = 0; i < 6; i += 1) { g.beginPath(); g.ellipse(83 + i*11, y, 4.6, 5.4 - Math.abs(i-2.5)*.35, 0, 0, P); g.fill(); }
  },
  nhuy(g, y, ink) { // Như Ý: đầu gậy như ý, chuôi quấn vòng ngang
    g.fillStyle = ink(.9); g.beginPath(); g.moveTo(140, y-7);
    g.bezierCurveTo(134,y-18, 142,y-30, 152,y-24); g.bezierCurveTo(160,y-30, 170,y-18, 161,y-12); g.bezierCurveTo(174,y-8, 174,y+8, 161,y+12); g.bezierCurveTo(170,y+18, 160,y+30, 152,y+24); g.bezierCurveTo(142,y+30, 134,y+18, 140,y+7); g.closePath(); g.fill();
    cut(g, () => { g.lineWidth = 1.5; g.beginPath(); g.moveTo(146,y); g.bezierCurveTo(146,y-10, 161,y-9, 164,y); g.bezierCurveTo(161,y+9, 146,y+10, 146,y); g.stroke(); [-1,1].forEach(s => { g.beginPath(); g.arc(150, y+s*18, 3, 0, P); g.stroke(); }); });
    edges(g, y, ink, 6, 4.5, 1.3); g.strokeStyle = ink(.85); g.lineWidth = 2.6;
    for (let x = 82; x <= 138; x += 7) { g.beginPath(); g.moveTo(x, y-5); g.quadraticCurveTo(x+3, y, x, y+5); g.stroke(); }
  }
};

const TG = {
  A: (g) => { fill(g, waist(6.5, 3.5), .86); g.save(); g.clip(path(g, waist(6.5, 3.5))); cut(g, () => { g.lineWidth = .9; for (let x = 78; x < 150; x += 6) { g.beginPath(); g.moveTo(x, 66); g.quadraticCurveTo(x + 9, 75, x + 5, 84); g.stroke(); } }); g.restore(); caps(g); line(g, "M84 81 C80 92 90 96 82 106", 1.6, .6); },
  B: (g) => { const w = waist(6.5, 3.8); fill(g, w, .92); g.save(); g.clip(path(g, w)); cut(g, () => { for (let x = 90; x < 138; x += 12) { g.beginPath(); g.moveTo(x, 75); g.lineTo(x + 6, 71.800); g.lineTo(x + 12, 75); g.lineTo(x + 6, 78.200); g.fill(); } }); g.restore(); caps(g); },
  D: (g) => { fill(g, waist(6.5, 4), .1); line(g, "M83 69 Q112 72.500 142 69 M83 81 Q112 77.500 142 81", 1.5); line(g, "M86 76 C92 68 102 70 100 76 C99 80 94 78 96 75 M100 76 C108 82 116 80 118 74 C120 69 128 70 126 75 C125 78 121 77 122 75 M126 75 C130 80 136 78 140 74", 1.2, .85); caps(g); }
};

// chuôi Tàn Kiếm kéo dài cho vừa x 74..145 (dùng cho Thất Tinh)
const longGrip = (k) => (g) => {
  g.save(); g.translate(74, 0); g.scale(71 / 64, 1); g.translate(-81, 0);
  if (k === "A") {
    const w = waist(6, 3); fill(g, w, .86); g.save(); g.clip(path(g, w));
    cut(g, () => { g.lineWidth = .8; for (let x = 78; x < 150; x += 6) { g.beginPath(); g.moveTo(x, 66); g.quadraticCurveTo(x + 9, 75, x + 5, 84); g.stroke(); } });
    g.restore(); caps(g);
  } else TG[k](g);
  g.restore();
};

// ---- Loại 1 ----
function classicBlade(g) {
  const y = 75;
    const blade = () => {
      g.beginPath();
      g.moveTo(150, y - 13);
      g.quadraticCurveTo(360, y - 12, 520, y - 8);
      g.lineTo(590, y);
      g.lineTo(520, y + 8);
      g.quadraticCurveTo(360, y + 12, 150, y + 13);
      g.closePath();
    };
    // Quầng mực thấm quanh lưỡi
    g.save();
    g.shadowColor = ink(0.55);
    g.shadowBlur = 20;
    const wash = g.createLinearGradient(150, 0, 590, 0);
    wash.addColorStop(0, ink(0.75));
    wash.addColorStop(0.55, ink(0.4));
    wash.addColorStop(1, ink(0.7));
    g.fillStyle = wash;
    blade();
    g.fill();
    g.restore();
    // Sợi cọ, đứt quãng kiểu "phi bạch"
    for (let i = 0; i < 70; i += 1) {
      const off = rnd(-1, 1);
      let x = rnd(153, 200);
      g.lineWidth = rnd(0.5, 2.2);
      g.strokeStyle = ink(rnd(0.25, 0.85));
      while (x < 585) {
        const to = Math.min(x + rnd(30, 150), 590);
        const half = (v) => 13 * (v > 520 ? clamp((590 - v) / 110) : 1 - ((v - 150) / 370) * 0.35);
        g.beginPath();
        g.moveTo(x, y + off * half(x));
        g.lineTo(to, y + off * half(to));
        g.stroke();
        x = to + rnd(4, 40);
      }
    }
    // Sống kiếm sáng
    g.globalCompositeOperation = "destination-out";
    g.strokeStyle = "rgba(0,0,0,.75)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(165, y);
    g.lineTo(545, y);
    g.stroke();
    g.globalCompositeOperation = "source-over";
}

const classic = (key) => ({
  type: 1,
  draw(g) {
    classicBlade(g);
    g.save(); HILTS[key](g, 75, ink); g.restore();
    ring(g, 66, 75, 11, 7);
  },
  tails: [{ x: 56, y: 79, cord: 0, knot: 0, n: 14, len: 72, spread: 18 }]
});

// ---- Loại 2: Tàn Kiếm (lưỡi gãy, các mảnh vẽ riêng) ----
const SHARDS = ["M412 62 L462 66 L430 78Z", "M428 82 L492 80 L458 92Z", "M482 62 L532 72 L492 76Z", "M524 82 L594 74 L546 90Z"];
function brokenBlade(g) {
  wash(g, "M150 62 L392 64 L372 72 L404 76 L380 84 L396 88 L150 88 Z", .92, .6, 70);
  clear(g, "M230 60 L252 74 L244 80 L262 92", 1.4); clear(g, "M165 75 L345 75", 1.6);
  fill(g, "M144 50 L160 54 L154 75 L160 96 L144 100 L148 75Z");
}
const POMMEL = {
  ngoc(g) { fill(g, "M81 66 L72 70 L72 80 L81 84Z"); ring(g, 60, 75, 11, 6.5); clear(g, "M52 70 Q60 62 68 70", 1); },
  holo(g) { fill(g, "M81 70 L74 70 L74 80 L81 80Z"); dot(g, 68, 75, 7.5, .93); dot(g, 54, 75, 10, .93); line(g, "M63 69 L63 81", 3); clear(g, "M50 70 Q54 66 59 69", 1.4); ring(g, 41, 75, 4, 2); }
};
const TAILS = {
  ngoc: [{ x: 49, y: 76, cord: 20, knot: 4.5, n: 24, len: 52, spread: 12 }],
  holo: [{ x: 39, y: 78, cord: 30, knot: 3.6, n: 12, len: 30, spread: 8 }, { x: 43, y: 78, cord: 44, knot: 3.6, n: 12, len: 30, spread: 8 }]
};
const broken = (grip, pommel) => ({
  type: 2,
  shards: true,
  draw(g) { brokenBlade(g); TG[grip](g); POMMEL[pommel](g); },
  tails: TAILS[pommel]
});

// ---- Loại 3: Thất Tinh ----
function astrolabeBlade(g) {
  wash(g, slim(13), .9, .72, 30); clear(g, "M168 66 L530 68 M168 84 L530 82", .7);
  cut(g, () => { linkStars(g, ROW, .6); ROW.forEach(([x, y], i) => { g.lineWidth = .9; g.beginPath(); g.arc(x, y, 6.5 - i * .25, 0, P); g.stroke(); g.beginPath(); g.arc(x, y, 2.4, 0, P); g.fill(); }); });
}
function astrolabePommel(g) {
  fill(g, "M74 66 L62 68 L56 75 L62 82 L74 84Z"); cut(g, () => star(g, 65, 75, 6)); line(g, "M56 75 L46 82", 1.4); ring(g, 43, 85, 4, 2);
}
function pearlBlade(g) {
  wash(g, slim(10), .94, .76, 24);
  cut(g, () => { g.lineWidth = 1.1; g.beginPath(); g.moveTo(180, 75); g.lineTo(550, 75); g.stroke(); ROW.forEach(([x, y], i) => { g.beginPath(); g.arc(x, y, 5.2 - i * .3, 0, P); g.fill(); }); });
  ROW.forEach(([x], i) => dot(g, x, 75, 1.8 - i * .1));
}
function pearlPommel(g) {
  fill(g, "M74 68 Q58 62 48 75 Q58 88 74 82Z"); cut(g, () => { g.beginPath(); g.arc(62, 75, 3.5, 0, P); g.fill(); });
}
const GUARD = {
  nguyetHoan: (g) => { cut(g, () => { g.beginPath(); g.arc(160, 75, 17, 0, P); g.fill(); }); brush(g, [143, 75, 143, 48, 180, 48, 180, 75], 8, 3.5); brush(g, [180, 75, 180, 102, 146, 103, 144, 82], 3.5, .4); g.fillStyle = ink(.95); star(g, 161, 75, 9); collar(g); pair(g, [146, 8, 136, 16, 134, 26, 140, 34], 2.6, .3, .7); },
  lienTinh: (g) => { pair(g, [146, 4, 152, 18, 164, 30, 190, 32], 2, .3, .9, 10); pair(g, [144, 8, 140, 22, 146, 36, 160, 44], 2, .3, .65, 7); collar(g); fill(g, "M150 66 Q160 72 178 75 Q160 78 150 84Z"); cut(g, () => star(g, 156, 75, 6)); },
  lieuPhong: (g) => { brush(g, [148, 72, 150, 50, 168, 40, 198, 38], 1.5, .2, .93, 11); brush(g, [148, 78, 146, 100, 134, 110, 112, 112], 1.5, .2, .93, 9); brush(g, [146, 66, 140, 52, 130, 48, 118, 50], 1, .2, .65, 4.5); brush(g, [152, 80, 160, 92, 170, 96, 182, 95], 1, .2, .65, 4.5); collar(g); dot(g, 149, 75, 5); cut(g, () => { g.beginPath(); g.arc(149, 75, 1.8, 0, P); g.fill(); }); }
};
const seven = (blade, grip, guard, pommel, tail) => ({
  type: 3,
  stars: true,
  draw(g) { blade(g); longGrip(grip)(g); GUARD[guard](g); pommel(g); },
  tails: [tail]
});

const SWORDS = [
  classic("may"), classic("hac"), classic("lien"), classic("nhuy"),
  broken("D", "ngoc"), broken("A", "ngoc"), broken("B", "ngoc"), broken("D", "holo"),
  seven(astrolabeBlade, "A", "nguyetHoan", astrolabePommel, { x: 42, y: 88, cord: 0, knot: 0, n: 28, len: 58, spread: 12 }),
  seven(astrolabeBlade, "B", "lienTinh", astrolabePommel, { x: 42, y: 88, cord: 0, knot: 0, n: 28, len: 58, spread: 12 }),
  seven(pearlBlade, "A", "lieuPhong", pearlPommel, { x: 49, y: 76, cord: 0, knot: 0, n: 28, len: 68, spread: 14 })
];

const DRAW = .6;  // giây vung nét cọ
const MELT = 2;   // giây tan thành khói

function canvas(paint, s) {
  const c = document.createElement("canvas");
  c.width = 900; c.height = 225;
  const g = c.getContext("2d");
  g.scale(1.5, 1.5); g.lineCap = g.lineJoin = "round";
  seed = s; paint(g);
  return c;
}
const cache = new Map();
function sprite(index) {
  if (!cache.has(index)) {
    const def = SWORDS[index];
    cache.set(index, {
      body: canvas(def.draw, 14 + index),
      shards: def.shards ? SHARDS.map((d, i) => canvas((g) => wash(g, d, .9 - i * .1, .6 - i * .08, 8), 30 + i)) : null
    });
  }
  return cache.get(index);
}

// Chọn ngẫu nhiên loại trước, rồi tới thanh trong loại đó; tránh trùng thanh đang hiện
function choose(alive) {
  const used = new Set(alive.map((s) => s.index));
  const type = pick([1, 2, 3]);
  const all = SWORDS.map((_, i) => i).filter((i) => SWORDS[i].type === type);
  const free = all.filter((i) => !used.has(i));
  return pick(free.length ? free : all);
}

function create({ x, y, angle, length, alive = [], index = choose(alive) }) {
  const def = SWORDS[index];
  const sword = { index, def, x, y, angle, length, age: 0, emit: 0, hold: random(6, 10), phase: random(0, 10) };
  if (def.shards) {
    // Một nửa số lần các mảnh gãy bay lơ lửng tán ra, còn lại giữ nguyên vị trí
    sword.scatter = Math.random() < .55;
    sword.pieces = SHARDS.map((_, i) => ({ dx: random(-12, 55) + i * 9, dy: (i % 2 ? 1 : -1) * random(16, 62), turn: random(-.9, .9), phase: random(0, P) }));
    sword.bits = Array.from({ length: 40 }, () => ({ x: random(390, 580), y: random(47, 103), r: random(.5, 2.4), a: random(.3, .8), dx: random(-20, 50), dy: random(-40, 40), phase: random(0, P) }));
  }
  if (def.stars && Math.random() < .65) sword.sky = makeSky();
  sword.strands = def.tails.map((t) => Array.from({ length: t.n }, () => ({
    end: random(-t.spread, t.spread) * 1.5, long: random(.75, 1.12), bend: random(-6, 6), width: random(.5, 1.7), alpha: random(.35, .85), phase: random(0, 1.4)
  })));
  return sword;
}

// ---- Các ngôi sao nối thành một cung hoàng đạo ngẫu nhiên, vây quanh Thất Tinh ----
function makeSky() {
  const sign = pick(App.constellations.SIGNS);
  const links = sign.links.split(",").flatMap((chain) => {
    const ids = chain.split("-").map(Number);
    return ids.slice(1).map((to, i) => [ids[i], to]);
  });
  const stars = sign.stars.map(([x, y, mag]) => ({ x: (x - 50) / 100, y: (y - 50) / 100, r: Math.min(Math.max(8.5 - mag * 1.25, 3), 7.5), from: random(0, P), far: random(.35, .75), phase: random(0, P) }));
  return { links, stars };
}

function drawSky(ctx, s, fade) {
  const size = s.length * .9;
  const gather = ease(clamp((s.age - .7) / 2.2));
  const points = s.sky.stars.map((p) => {
    // Bay vòng quanh kiếm rồi về đúng chỗ trong chòm sao
    const a = p.from + s.age * .9;
    const ox = Math.cos(a) * p.far * size * .7;
    const oy = Math.sin(a) * p.far * size;
    return [s.x + ox + (p.x * size - ox) * gather, s.y + oy + (p.y * size - oy) * gather];
  });
  const drawn = clamp((s.age - 2.6) / 2.4) * s.sky.links.length;
  ctx.strokeStyle = ink(1);
  ctx.lineWidth = 1;
  ctx.globalAlpha = .5 * fade;
  ctx.beginPath();
  s.sky.links.forEach(([a, b], i) => {
    const part = clamp(drawn - i);
    if (!part) return;
    const [ax, ay] = points[a];
    const [bx, by] = points[b];
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + (bx - ax) * part, ay + (by - ay) * part);
  });
  ctx.stroke();
  ctx.fillStyle = ink(1);
  points.forEach(([x, y], i) => {
    const p = s.sky.stars[i];
    const twinkle = .75 + .25 * Math.sin(s.age * 3 + p.phase);
    ctx.globalAlpha = .1 * fade * clamp(s.age - .5);
    ctx.beginPath(); ctx.arc(x, y, p.r * 2.1, 0, P); ctx.fill();
    ctx.globalAlpha = .9 * fade * twinkle * clamp(s.age - .5);
    star(ctx, x, y, p.r * 1.5 * twinkle);
    ctx.beginPath(); ctx.arc(x, y, p.r * .32, 0, P); ctx.fill();
  });
}

// Tua lay theo gió: treo theo trọng lực dù kiếm nghiêng thế nào
function drawTails(ctx, s, fade, lift) {
  const k = s.length / 600;
  const cos = Math.cos(s.angle);
  const sin = Math.sin(s.angle);
  s.def.tails.forEach((t, n) => {
    const lx = (t.x - 300) * k;
    const ly = (t.y - 75) * k;
    const ax = s.x + lx * cos - ly * sin;
    const ay = s.y - lift + lx * sin + ly * cos;
    const time = s.age + s.phase + n * 1.7;
    const gust = .7 + .3 * Math.sin(time * .53);
    const swing = (Math.sin(time * 1.7) * .22 + Math.sin(time * 3.1) * .07) * gust + Math.sin(s.angle * 2) * .05;
    const knotX = ax + Math.sin(swing) * t.cord * k;
    const knotY = ay + Math.cos(swing) * t.cord * k;
    ctx.strokeStyle = ctx.fillStyle = ink(1);
    ctx.globalAlpha = .85 * fade;
    if (t.cord) {
      ctx.lineWidth = Math.max(1, 1.6 * k);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(ax, (ay + knotY) / 2, knotX, knotY); ctx.stroke();
      ctx.beginPath(); ctx.arc(knotX, knotY, t.knot * k * 1.2, 0, P); ctx.fill();
    }
    s.strands[n].forEach((q) => {
      const len = t.len * k * q.long * 1.15;
      const wave = Math.sin(time * 2.3 + q.phase) * gust;
      const end = knotX + Math.sin(swing) * len + (q.end + wave * 13) * k;
      ctx.globalAlpha = q.alpha * fade;
      ctx.lineWidth = Math.max(.6, q.width * k * 1.2);
      ctx.beginPath();
      ctx.moveTo(knotX, knotY);
      ctx.bezierCurveTo(
        knotX + (q.bend + Math.sin(swing) * 20) * k, knotY + len * .35,
        end - (q.bend + wave * 10) * k, knotY + len * .7,
        end, knotY + len * (1 - Math.abs(swing) * .12));
      ctx.stroke();
    });
  });
}

// Vẽ một thanh; puff(x, y, cỡ) dùng để bốc khói. Trả về false khi đã tan hết
function draw(ctx, s, dt, puff) {
  s.age += dt;
  if (s.age >= DRAW + s.hold + MELT) return false;
  const art = sprite(s.index);
  const k = s.length / 600;
  const shown = 1 - Math.pow(1 - clamp(s.age / DRAW), 3);
  const melt = clamp((s.age - DRAW - s.hold) / MELT);
  const fade = .9 * (1 - ease(melt));
  const lift = melt * 24;
  const settled = fade * clamp((s.age - DRAW * .6) / .6);

  if (s.sky) drawSky(ctx, s, clamp((DRAW + s.hold + MELT - s.age) / 2.2));

  ctx.save();
  ctx.translate(s.x, s.y - lift);
  ctx.rotate(s.angle);
  ctx.globalAlpha = fade;
  const w = 600 * Math.max(shown, .002);
  ctx.drawImage(art.body, 0, 0, w * 1.5, 225, -300 * k, -75 * k, w * k, 150 * k);
  if (art.shards) {
    const spread = s.scatter ? ease(clamp((s.age - 1.1) / 2.4)) + melt * .6 : 0;
    art.shards.forEach((img, i) => {
      const p = s.pieces[i];
      const box = SHARDS[i].match(/\d+/g).map(Number);
      const cx = (box[0] + box[2] + box[4]) / 3;
      const cy = (box[1] + box[3] + box[5]) / 3;
      const bob = Math.sin(s.age * 1.4 + p.phase) * 5 * spread;
      ctx.save();
      ctx.translate((cx - 300 + p.dx * spread) * k, (cy - 75 + p.dy * spread + bob) * k);
      ctx.rotate((p.turn + Math.sin(s.age * .8 + p.phase) * .18) * spread);
      ctx.globalAlpha = settled;
      ctx.drawImage(img, -cx * k, -cy * k, 600 * k, 150 * k);
      ctx.restore();
    });
    ctx.fillStyle = ink(1);
    s.bits.forEach((b) => {
      ctx.globalAlpha = b.a * settled;
      ctx.beginPath();
      ctx.arc((b.x - 300 + b.dx * spread) * k, (b.y - 75 + b.dy * spread + Math.sin(s.age * 1.8 + b.phase) * 4 * spread) * k, b.r * k * 1.2, 0, P);
      ctx.fill();
    });
  }
  ctx.restore();
  drawTails(ctx, s, settled, lift);

  // Mực bắn lúc vung và khói bốc dọc thân khi tan
  s.emit += dt * (melt > 0 && melt < .8 ? 24 : s.age < DRAW ? 14 : 0);
  for (; s.emit >= 1; s.emit -= 1) {
    const along = s.age < DRAW ? (shown - .5) * s.length : random(-.4, .5) * s.length;
    puff(s.x + Math.cos(s.angle) * along, s.y + Math.sin(s.angle) * along);
  }
  return true;
}

App.inkSwords = { create, draw, count: SWORDS.length };
})(window.App = window.App || {});
