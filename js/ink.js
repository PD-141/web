// Trang "Tài liệu" phong cách thủy mặc:
// giọt mực rơi trên nền đen, loang thành màu giấy -> nét bút họa sơn thủy từ trái qua phải -> tranh chuyển động
(function (App) {
  const PAGE = "documents";
  const TAU = Math.PI * 2;
  const SPLASH = 5.6; // giây cho hiệu ứng giọt mực mở đầu

  let canvas, ctx, splash, sctx, mask, mctx, tint, brushed, paper, mist, petal;
  let raf = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let start = 0;
  let intro = 0;
  let layers = [];
  let art = null;
  let baked = 0;
  let blooms = [];
  let drops = [];
  let petals = [];
  let flecks = [];
  let fall = null;
  let wisps = [];
  let seed = 11;

  // Ngẫu nhiên có hạt giống để tranh giữ nguyên dáng khi vẽ lại
  const rnd = (a = 0, b = 1) => {
    seed = (seed * 16807) % 2147483647;
    return a + (seed / 2147483647) * (b - a);
  };
  const clamp = (v) => Math.min(Math.max(v, 0), 1);
  const ease = (v) => v * v * (3 - 2 * v);
  const rgba = (c, a) => `rgba(${c},${a})`;
  const INK = "24,30,40";
  const BLUE = "52,82,104";
  const JADE = "78,118,118";

  function sheet(w = width, h = height, scale = dpr) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    const g = c.getContext("2d");
    g.scale(scale, scale);
    g.lineCap = g.lineJoin = "round";
    return [c, g];
  }

  // Vết mực loang tự nhiên: mép lan theo nhiễu nhiều tầng, viền đọng đậm hơn lõi
  function makeBloom(color, key) {
    const n = 256;
    const [c, g] = sheet(n, n, 1);
    const grid = Array.from({ length: 64 * 64 }, (_, i) => {
      const v = Math.sin(i * 127.1 + key * 311.7) * 43758.5453;
      return v - Math.floor(v);
    });
    const at = (x, y) => grid[(y & 63) * 64 + (x & 63)];
    const noise = (x, y) => {
      const i = Math.floor(x);
      const j = Math.floor(y);
      const u = ease(x - i);
      const v = ease(y - j);
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    };
    const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3) * 0.15 + noise(x * 9, y * 9) * 0.08;
    const img = g.createImageData(n, n);
    const [r, gr, b] = color.split(",").map(Number);
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        const d = Math.hypot(x - n / 2, y - n / 2) / (n / 2);
        const edge = 0.62 + (fbm(x / 26 + key * 7, y / 26) - 0.5) * 0.95;
        const body = clamp((edge - d) / 0.2);
        const rim = Math.exp(-Math.pow((edge - d - 0.07) / 0.05, 2)) * 0.3;
        const grain = 0.72 + fbm(x / 11, y / 11 + key * 3) * 0.5;
        const i = (y * n + x) * 4;
        img.data[i] = r;
        img.data[i + 1] = gr;
        img.data[i + 2] = b;
        img.data[i + 3] = 255 * clamp(body * grain * 0.85 + rim * body * 2);
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  // Giọt mực thấm nước: lõi trong, mép tỏa tua mảnh theo thớ giấy
  function makeDrop(color, key) {
    const n = 384;
    const [c, g] = sheet(n, n, 1);
    const hash = (x, y) => {
      const v = Math.sin(x * 127.1 + y * 311.7 + key * 74.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const noise = (x, y) => {
      const i = Math.floor(x);
      const j = Math.floor(y);
      const u = ease(x - i);
      const v = ease(y - j);
      return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
    };
    const fbm = (x, y) => noise(x, y) * 0.52 + noise(x * 2.2, y * 2.2) * 0.28 + noise(x * 4.7, y * 4.7) * 0.2;
    const img = g.createImageData(n, n);
    const [r, gr, b] = color.split(",").map(Number);
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        const qx = x / 40;
        const qy = y / 40;
        const dx = x - n / 2 + (fbm(qx, qy) - 0.5) * 52;
        const dy = y - n / 2 + (fbm(qx + 9, qy + 4) - 0.5) * 52;
        const d = Math.hypot(dx, dy) / (n / 2);
        const a = Math.atan2(dy, dx);
        const fiber = Math.pow(fbm(Math.cos(a) * 11 + 20, Math.sin(a) * 11 + d * 2.5), 3);
        const edge = 0.5 + (fbm(x / 55, y / 55) - 0.5) * 0.36 + fiber * 0.5;
        const body = ease(clamp((edge - d) / 0.24));
        const rim = Math.exp(-Math.pow((edge - d - 0.09) / 0.055, 2)) * 0.22;
        const i = (y * n + x) * 4;
        img.data[i] = r;
        img.data[i + 1] = gr;
        img.data[i + 2] = b;
        img.data[i + 3] = 255 * clamp(body * (0.7 + fbm(x / 17, y / 17) * 0.5) + rim * body) * clamp((1 - Math.hypot(x - n / 2, y - n / 2) / (n / 2)) * 8);
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  function wash(g, sprite, x, y, w, h, alpha, turn = rnd(0, TAU)) {
    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y);
    g.scale(w / h, 1);
    g.rotate(turn);
    g.drawImage(sprite, -h / 2, -h / 2, h, h);
    g.restore();
  }

  // Nét bút lông: dày mỏng theo lực tay, hai đầu thon, có vài sợi xước
  function brush(g, pts, size, alpha, color = INK) {
    for (let i = 1; i < pts.length; i += 1) {
      const t = i / (pts.length - 1);
      const press = (0.35 + 0.65 * Math.sin(Math.PI * t)) * (0.8 + 0.35 * Math.sin(i * 0.37) * Math.sin(i * 0.11));
      g.strokeStyle = rgba(color, alpha);
      g.lineWidth = Math.max(0.4, size * press);
      g.beginPath();
      g.moveTo(pts[i - 1][0], pts[i - 1][1]);
      g.lineTo(pts[i][0], pts[i][1]);
      g.stroke();
      if (rnd() < 0.25) {
        g.strokeStyle = rgba(color, alpha * 0.45);
        g.lineWidth = 0.6;
        const off = rnd(-size, size);
        g.beginPath();
        g.moveTo(pts[i - 1][0], pts[i - 1][1] + off);
        g.lineTo(pts[i][0] + rnd(0, 6), pts[i][1] + off);
        g.stroke();
      }
    }
  }

  const curve = (p0, p1, p2, p3, n = 40) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      const u = 1 - t;
      return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
    });

  // Lầu các mái cong
  function pavilion(g, x, y, s, floors) {
    let base = y;
    for (let f = 0; f < floors; f += 1) {
      const w = s * (1 - f * 0.18);
      const h = w * 0.34;
      g.strokeStyle = rgba(INK, 0.8);
      g.lineWidth = Math.max(0.8, s * 0.022);
      [-0.34, -0.12, 0.12, 0.34].forEach((k) => {
        g.beginPath();
        g.moveTo(x + k * w, base);
        g.lineTo(x + k * w, base - h);
        g.stroke();
      });
      g.beginPath();
      g.moveTo(x - w * 0.42, base);
      g.lineTo(x + w * 0.42, base);
      g.stroke();
      const roof = base - h;
      g.fillStyle = rgba(INK, 0.86);
      g.beginPath();
      g.moveTo(x - w * 0.72, roof - h * 0.12);
      g.quadraticCurveTo(x - w * 0.42, roof + h * 0.12, x - w * 0.22, roof - h * 0.62);
      g.lineTo(x + w * 0.22, roof - h * 0.62);
      g.quadraticCurveTo(x + w * 0.42, roof + h * 0.12, x + w * 0.72, roof - h * 0.12);
      g.quadraticCurveTo(x + w * 0.3, roof + h * 0.16, x, roof + h * 0.1);
      g.quadraticCurveTo(x - w * 0.3, roof + h * 0.16, x - w * 0.72, roof - h * 0.12);
      g.fill();
      // Đèn lồng đỏ treo đầu mái
      g.fillStyle = "rgba(176,56,44,.85)";
      [-0.52, 0.52].forEach((k) => {
        g.beginPath();
        g.ellipse(x + k * w, roof + h * 0.26, s * 0.022, s * 0.034, 0, 0, TAU);
        g.fill();
      });
      base = roof - h * 0.62;
    }
    brush(g, [[x, base], [x, base - s * 0.1], [x, base - s * 0.2]], s * 0.04, 0.85);
  }

  function bridge(g, x, y, s) {
    brush(g, curve([x - s, y], [x - s * 0.45, y - s * 0.52], [x + s * 0.45, y - s * 0.52], [x + s, y]), s * 0.075, 0.75);
    brush(g, curve([x - s * 0.95, y - s * 0.14], [x - s * 0.45, y - s * 0.68], [x + s * 0.45, y - s * 0.68], [x + s * 0.95, y - s * 0.14]), s * 0.024, 0.7);
    for (let i = 1; i < 10; i += 1) {
      const t = i / 10;
      const px = x - s + 2 * s * t;
      const rise = 3 * t * (1 - t) * s * 0.52;
      g.strokeStyle = rgba(INK, 0.6);
      g.lineWidth = s * 0.02;
      g.beginPath();
      g.moveTo(px, y - rise - s * 0.03);
      g.lineTo(px, y - rise - s * 0.17);
      g.stroke();
    }
  }

  // Cây tùng: thân xù xì, cành ngang, chùm lá kim xanh mực
  function pine(g, x, y, s, lean, sprites) {
    const trunk = curve([x, y], [x - lean * s * 0.1, y - s * 0.35], [x + lean * s * 0.34, y - s * 0.55], [x + lean * s * 0.3, y - s]);
    brush(g, trunk, s * 0.085, 0.85);
    for (let i = 0; i < 40; i += 1) {
      const [px, py] = trunk[Math.floor(rnd(1, 30))];
      g.strokeStyle = rgba(INK, rnd(0.2, 0.6));
      g.lineWidth = 0.8;
      g.beginPath();
      g.arc(px + rnd(-3, 3), py, rnd(1.5, 4), 0, rnd(2, 5));
      g.stroke();
    }
    [[16, -1, 0.5], [23, 1, 0.46], [29, -1, 0.36], [34, 1, 0.3], [39, -1, 0.2], [40, 1, 0.16]].forEach(([i, side, reach]) => {
      const [bx, by] = trunk[i];
      const ex = bx + side * s * reach;
      const ey = by - s * rnd(0, 0.06);
      brush(g, curve([bx, by], [bx + side * s * reach * 0.3, by - s * 0.1], [ex - side * s * 0.08, ey + s * 0.02], [ex, ey], 20), s * 0.028, 0.8);
      for (let c = 0; c < 4; c += 1) {
        const cx = bx + (ex - bx) * (0.35 + c * 0.22);
        const cy = by + (ey - by) * (0.35 + c * 0.22) - s * 0.045 + rnd(-4, 4);
        wash(g, sprites[3], cx, cy, s * 0.24, s * 0.12, 0.35, 0);
        g.lineWidth = 0.7;
        for (let n = 0; n < 38; n += 1) {
          const a = -rnd(0, Math.PI);
          const len = s * rnd(0.03, 0.075);
          g.strokeStyle = rgba(rnd() < 0.4 ? JADE : INK, rnd(0.4, 0.8));
          g.beginPath();
          g.moveTo(cx + rnd(-4, 4), cy);
          g.lineTo(cx + Math.cos(a) * len * 1.35, cy + Math.sin(a) * len * 0.65);
          g.stroke();
        }
      }
    });
  }

  function bamboo(g, x, y, s, dir) {
    [0, 1, 2].forEach((k) => {
      let px = x + dir * k * s * 0.13;
      let py = y;
      const tilt = dir * (0.04 + k * 0.05);
      const seg = s * (0.2 - k * 0.025);
      for (let j = 0; j < 5; j += 1) {
        const nx = px + tilt * seg * (1 + j * 0.3);
        const ny = py - seg;
        brush(g, curve([px, py - 2], [px, py - seg * 0.3], [nx, ny + seg * 0.3], [nx, ny + 2], 12), s * 0.028, 0.7, "40,66,60");
        if (j > 1) {
          for (let l = 0; l < 5; l += 1) {
            const a = rnd(-0.5, 0.9);
            const len = s * rnd(0.14, 0.27);
            const side = rnd() < 0.5 ? -1 : 1;
            const ex = nx + side * Math.cos(a) * len;
            const ey = ny + Math.sin(a) * len;
            brush(g, curve([nx, ny], [nx + side * len * 0.3, ny], [ex - side * len * 0.2, ey - len * 0.1], [ex, ey], 14), s * 0.038, rnd(0.45, 0.8), "34,60,54");
          }
        }
        px = nx;
        py = ny;
      }
    });
  }

  // Cành đào vươn từ góc trên
  function blossom(g, x, y, s, dir) {
    const branches = [
      curve([x, y], [x + dir * s * 0.35, y + s * 0.02], [x + dir * s * 0.45, y + s * 0.32], [x + dir * s * 0.85, y + s * 0.34]),
      curve([x + dir * s * 0.3, y + s * 0.09], [x + dir * s * 0.34, y + s * 0.3], [x + dir * s * 0.28, y + s * 0.42], [x + dir * s * 0.4, y + s * 0.56]),
      curve([x + dir * s * 0.52, y + s * 0.27], [x + dir * s * 0.66, y + s * 0.16], [x + dir * s * 0.74, y + s * 0.16], [x + dir * s * 0.92, y + s * 0.1])
    ];
    branches.forEach((pts, i) => brush(g, pts, s * (i ? 0.028 : 0.055), 0.85));
    branches.forEach((pts) => {
      for (let i = 8; i < pts.length; i += 3) {
        const cx = pts[i][0] + rnd(-12, 12);
        const cy = pts[i][1] + rnd(-12, 12);
        const r = s * rnd(0.014, 0.028);
        for (let p = 0; p < 5; p += 1) {
          const a = (p / 5) * TAU + cx;
          g.fillStyle = `rgba(${rnd() < 0.5 ? "196,82,96" : "222,128,136"},${rnd(0.55, 0.85)})`;
          g.beginPath();
          g.ellipse(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8, r * 0.75, r * 0.6, a, 0, TAU);
          g.fill();
        }
        g.fillStyle = "rgba(120,40,30,.9)";
        g.beginPath();
        g.arc(cx, cy, r * 0.22, 0, TAU);
        g.fill();
      }
    });
  }

  function lotus(g, x, y, r, sprites) {
    wash(g, sprites[3], x, y, r * 2.8, r, 0.8, 0);
    for (let a = 0; a < TAU; a += TAU / 11) {
      brush(g, [[x, y], [x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.2], [x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 0.38]], 1.2, 0.35);
    }
  }

  // ===== Tranh sơn thủy: mỗi phần là một "lượt bút" có thời điểm riêng =====
  // Nét bút chạy trước (strokes), màu mực thấm loang theo sau (mảng tô)

  function part(box, from, time) {
    const x = Math.floor(box[0]);
    const y = Math.floor(box[1]);
    const w = Math.ceil(box[2] - x);
    const h = Math.ceil(box[3] - y);
    const [c, g] = sheet(w, h);
    g.translate(-x, -y);
    const item = { c, x, y, w, h, from, time };
    layers.push(item);
    return [g, item];
  }

  // Mảng tô: hiện bằng các giọt loang từ vài điểm
  function bloomPart(box, from, time, seeds) {
    const [g, item] = part(box, from, time);
    item.seeds = seeds || Array.from({ length: 7 }, (_, i) => [box[0] + ((i + 0.5) / 7) * (box[2] - box[0]), box[1] + rnd(0.2, 0.8) * (box[3] - box[1]), rnd(0, 0.35)]);
    return g;
  }

  // Nhóm nét bút: vẽ dần từng đoạn, có đầu bút đi theo
  function strokePart(box, from, time, strokes) {
    const [g, item] = part(box, from, time);
    item.g = g;
    item.strokes = strokes;
    item.total = strokes.reduce((n, s) => n + s.pts.length - 1, 0);
    item.done = 0;
  }

  function paintStrokes(item, upto) {
    const g = item.g;
    let n = 0;
    let tip = null;
    for (const s of item.strokes) {
      const len = s.pts.length - 1;
      const a = Math.max(0, item.done - n);
      const b = Math.min(len, upto - n);
      for (let i = a; i < b; i += 1) {
        const q = (i + 0.5) / len;
        const press = (0.3 + 0.7 * Math.sin(Math.PI * q)) * (0.8 + 0.3 * Math.sin(i * 0.9 + len));
        g.strokeStyle = rgba(s.color, s.alpha);
        g.lineWidth = Math.max(0.35, s.size * press);
        g.beginPath();
        g.moveTo(s.pts[i][0], s.pts[i][1]);
        g.lineTo(s.pts[i + 1][0], s.pts[i + 1][1]);
        g.stroke();
        tip = [s.pts[i + 1][0], s.pts[i + 1][1], s.size];
      }
      n += len;
      if (n >= upto) break;
    }
    item.done = upto;
    return tip;
  }

  // Bẻ gãy đoạn thẳng thành đường đá gồ ghề
  function jag(pts, levels, amount) {
    let out = pts;
    let a = amount;
    for (let l = 0; l < levels; l += 1) {
      const next = [out[0]];
      for (let i = 1; i < out.length; i += 1) {
        const [x0, y0] = out[i - 1];
        const [x1, y1] = out[i];
        const d = Math.hypot(x1 - x0, y1 - y0);
        const k = rnd(-a, a) * d;
        next.push([(x0 + x1) / 2 - ((y1 - y0) / (d || 1)) * k, (y0 + y1) / 2 + ((x1 - x0) / (d || 1)) * k], out[i]);
      }
      out = next;
      a *= 0.85;
    }
    return out;
  }

  const PROFILES = [
    [[-1, 0], [-0.74, 0.22], [-0.56, 0.52], [-0.4, 0.55], [-0.27, 0.86], [-0.09, 1], [0.07, 0.95], [0.16, 0.8], [0.3, 0.83], [0.43, 0.56], [0.64, 0.45], [0.78, 0.2], [1, 0]],
    [[-1, 0], [-0.68, 0.34], [-0.5, 0.38], [-0.37, 0.7], [-0.14, 0.77], [0.01, 1], [0.2, 0.97], [0.31, 0.68], [0.46, 0.63], [0.6, 0.3], [1, 0]],
    [[-1, 0], [-0.7, 0.18], [-0.45, 0.6], [-0.22, 0.66], [-0.04, 0.93], [0.1, 1], [0.25, 0.74], [0.5, 0.7], [0.66, 0.32], [1, 0]]
  ];

  function trace(g, pts) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
  }

  // Tùng nhỏ trên vách: thân mảnh, tán dẹt nhiều tầng
  function sapling(g, x, y, s) {
    g.strokeStyle = rgba(INK, 0.75);
    g.lineWidth = Math.max(0.7, s * 0.07);
    g.beginPath();
    g.moveTo(x, y + 2);
    g.quadraticCurveTo(x + rnd(-0.2, 0.2) * s, y - s * 0.5, x + rnd(-0.15, 0.15) * s, y - s);
    g.stroke();
    for (let k = 0; k < 4; k += 1) {
      const yy = y - s * (0.4 + k * 0.2);
      const half = s * (0.48 - k * 0.09);
      for (let n = 0; n < 16; n += 1) {
        g.fillStyle = rgba(rnd() < 0.45 ? "46,88,80" : INK, rnd(0.45, 0.85));
        g.beginPath();
        g.ellipse(x + rnd(-half, half), yy + rnd(-s * 0.05, s * 0.05), rnd(0.07, 0.14) * s, rnd(0.025, 0.05) * s, 0, 0, TAU);
        g.fill();
      }
    }
  }

  // Một khối núi: viền đá, nhuộm thanh lục, vân "phi ma thuân", chấm rêu, tùng
  function mountain(o) {
    const { cx, base, half, tall, from, depth, sprites } = o;
    const shape = PROFILES[o.kind % 3].map(([px, py], i, a) => {
      const end = i === 0 || i === a.length - 1;
      return [cx + (px + (end ? 0 : rnd(-0.05, 0.05))) * half, base - (py + (end || py === 1 ? 0 : rnd(-0.05, 0.05))) * tall];
    });
    const rim = jag(shape, 4, 0.11);
    const floor = base + tall * 0.08;
    const top = Math.min(...rim.map((p) => p[1]));
    const box = [cx - half * 1.12, top - 30, cx + half * 1.12, floor];
    const summit = rim.reduce((a, b) => (b[1] < a[1] ? b : a));

    // Sống đá phụ chạy từ đỉnh và vai núi xuống
    const ridges = [];
    [0.04, -0.34, 0.36, -0.62, 0.62].slice(0, depth > 1 ? 5 : 3).forEach((off) => {
      const x = cx + off * half;
      const near = rim.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a));
      const drop = (base - near[1]) * rnd(0.55, 0.85);
      const lean = off < 0 ? -1 : 1;
      ridges.push(jag([near, [near[0] + lean * half * rnd(0, 0.09), near[1] + drop * 0.42], [near[0] - lean * half * rnd(0, 0.04), near[1] + drop * 0.68], [near[0] + lean * half * rnd(0.04, 0.14), near[1] + drop]], 3, 0.1));
    });

    // Lớp 1: thân núi
    const g = bloomPart(box, from + 0.5, 2.2, ridges.concat([rim]).map((r, i) => {
      const p = r[Math.floor(r.length * rnd(0.3, 0.6))];
      return [p[0], p[1] + tall * 0.12, i * 0.07];
    }));
    g.save();
    trace(g, rim.concat([[cx + half, floor], [cx - half, floor]]));
    g.clip();
    g.fillStyle = "#e8e3d3";
    g.fill();
    const body = g.createLinearGradient(0, top, 0, floor);
    if (depth === 0) {
      body.addColorStop(0, "rgba(104,138,160,.62)");
      body.addColorStop(0.6, "rgba(138,166,176,.3)");
    } else {
      const k = depth === 1 ? 0.72 : 1;
      body.addColorStop(0, `rgba(32,66,88,${0.92 * k})`);
      body.addColorStop(0.2, `rgba(48,106,112,${0.82 * k})`);
      body.addColorStop(0.45, `rgba(94,142,124,${0.6 * k})`);
      body.addColorStop(0.68, `rgba(172,142,96,${0.42 * k})`);
    }
    body.addColorStop(1, "rgba(232,227,211,0)");
    g.fillStyle = body;
    g.fill();
    // Đậm nhạt loang: tối bên khuất, sáng bên đón nắng
    ridges.forEach((r) => {
      for (let i = 3; i < r.length; i += 5) {
        const s = half * rnd(0.14, 0.34);
        wash(g, sprites[0], r[i][0] + s * 0.28, r[i][1] + s * 0.3, s * 0.62, s * 1.5, (0.12 + depth * 0.11) * rnd(0.6, 1.2), rnd(-0.3, 0.3));
        if (i % 2) wash(g, sprites[2], r[i][0] - s * 0.45, r[i][1] + s * 0.2, s * 0.5, s * 1.2, 0.3, 0);
        if (depth > 0 && rnd() < 0.35) wash(g, sprites[3], r[i][0] - s * 0.2, r[i][1], s * 0.8, s, 0.4);
      }
    });
    // Hạt khoáng li ti như màu đá trên lụa
    for (let i = 0; i < (half * tall) / 110; i += 1) {
      g.fillStyle = rgba(rnd() < 0.5 ? INK : "246,240,222", rnd(0.08, 0.3));
      g.fillRect(cx + rnd(-half, half), rnd(top, base - tall * 0.2), rnd(0.5, 1.8), rnd(0.5, 1.8));
    }
    // Chân núi tan vào sương
    g.globalCompositeOperation = "destination-out";
    const fog = g.createLinearGradient(0, base - tall * 0.42, 0, base + 2);
    fog.addColorStop(0, "rgba(0,0,0,0)");
    fog.addColorStop(1, "rgba(0,0,0,1)");
    g.fillStyle = fog;
    g.fillRect(box[0], base - tall * 0.42, box[2] - box[0], tall);
    g.restore();

    // Lớp 2: viền và vân đá vẽ bằng bút
    const high = base - tall * 0.2;
    const strokes = [];
    const ink = depth === 0 ? BLUE : INK;
    let run = [];
    rim.concat([[0, floor]]).forEach((p) => {
      if (p[1] < high) run.push(p);
      else {
        if (run.length > 4) strokes.push({ pts: run, size: 0.9 + depth * 0.7, alpha: 0.3 + depth * 0.2, color: ink });
        run = [];
      }
    });
    if (depth > 0) {
      ridges.forEach((r) => {
        const pts = r.filter((p) => p[1] < high + tall * 0.05);
        if (pts.length > 3) strokes.push({ pts, size: 0.8 + depth * 0.5, alpha: 0.28 + depth * 0.15, color: ink });
        for (let i = 2; i < pts.length; i += 2) {
          for (let k = 0; k < depth; k += 1) {
            const x = pts[i][0] + rnd(-half * 0.12, half * 0.04);
            const y = pts[i][1] + rnd(2, tall * 0.08);
            const len = tall * rnd(0.05, 0.15);
            const side = x > cx ? 1 : -1;
            strokes.push({ pts: curve([x, y], [x + side * len * 0.1, y + len * 0.4], [x + side * len * 0.18, y + len * 0.7], [x + side * len * 0.42, y + len], 7), size: rnd(0.5, 1.5), alpha: rnd(0.14, 0.34), color: INK });
          }
        }
      });
    }
    strokePart(box, from, 1.9, strokes);

    // Lớp 3: chấm điểm rêu và tùng mọc trên vách
    if (depth > 0) {
      const d = bloomPart(box, from + 1.6, 1.4);
      const spots = rim.concat(...ridges).filter((p) => p[1] < high);
      spots.forEach(([x, y], i) => {
        if (i % 11 || rnd() > 0.75) return;
        for (let k = 0; k < 7; k += 1) {
          d.fillStyle = rgba(rnd() < 0.3 ? "38,82,70" : INK, rnd(0.35, 0.85));
          d.beginPath();
          d.ellipse(x + rnd(-8, 8), y + rnd(-2, 8), rnd(1, 2.8), rnd(0.6, 1.5), 0, 0, TAU);
          d.fill();
        }
      });
      spots.forEach(([x, y], i) => {
        if (i % 23 !== 5 || y < summit[1] + 4) return;
        const s = Math.min(tall * 0.085, 30) * rnd(0.6, 1.15) * (depth === 1 ? 0.75 : 1);
        sapling(d, x, y + 3, s);
        if (rnd() < 0.5) sapling(d, x + s * 0.55, y + 8, s * 0.7);
      });
    }
    return { rim, summit, base, tall };
  }

  function compose() {
    seed = 23;
    layers = [];
    baked = 0;
    const w = width;
    const h = height;
    const narrow = w < 700;
    const sprites = [makeBloom(INK, 1), makeBloom(BLUE, 2), makeBloom("240,236,224", 3), makeBloom(JADE, 4)];

    // Giấy xuyến chỉ ngả màu thời gian
    const [pc, p] = sheet();
    paper = pc;
    const tone = p.createLinearGradient(0, 0, 0, h);
    tone.addColorStop(0, "#dcdcd0");
    tone.addColorStop(0.42, "#f1ebda");
    tone.addColorStop(1, "#e0d7c0");
    p.fillStyle = tone;
    p.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i += 1) {
      wash(p, sprites[i % 4 === 0 ? 3 : 2], rnd(0, w), rnd(0, h), rnd(120, 420), rnd(90, 300), i % 4 ? 0.16 : 0.035);
    }
    for (let i = 0; i < (w * h) / 190; i += 1) {
      p.strokeStyle = `rgba(116,96,66,${rnd(0.03, 0.11)})`;
      p.lineWidth = rnd(0.35, 0.9);
      const x = rnd(0, w);
      const y = rnd(0, h);
      p.beginPath();
      p.moveTo(x, y);
      p.quadraticCurveTo(x + rnd(-4, 4), y + rnd(-3, 3), x + rnd(-8, 8), y + rnd(-3, 3));
      p.stroke();
    }
    const vignette = p.createRadialGradient(w / 2, h * 0.52, Math.min(w, h) * 0.35, w / 2, h * 0.52, Math.hypot(w, h) * 0.62);
    vignette.addColorStop(0, "rgba(110,84,44,0)");
    vignette.addColorStop(1, "rgba(110,84,44,.24)");
    p.fillStyle = vignette;
    p.fillRect(0, 0, w, h);

    // Mây mực trên trời
    const sky = bloomPart([0, 0, w, h * 0.45], 0, 3);
    for (let i = 0; i < 12; i += 1) {
      wash(sky, sprites[i % 3 ? 1 : 3], rnd(0, w), rnd(h * 0.04, h * 0.32), rnd(w * 0.2, w * 0.45), rnd(h * 0.04, h * 0.11), rnd(0.07, 0.15), 0);
    }

    // Bố cục: khoảng trống, chủ sơn lệch phải, khách sơn bên trái, núi xa mờ
    const hw = (v) => (narrow ? w * v * 1.65 : Math.min(w * v, h * v * 2.2));
    const m = (kind, x, y, half, tall, from, depth) => mountain({ kind, cx: w * x, base: h * y, half: hw(half), tall: h * tall, from, depth, sprites });
    m(1, 0.07, 0.66, 0.15, 0.26, 0.1, 0);
    m(2, 0.34, 0.65, 0.12, 0.33, 0.4, 0);
    m(0, 0.52, 0.66, 0.17, 0.22, 0.7, 0);
    m(1, 0.94, 0.66, 0.15, 0.31, 1.0, 0);
    m(2, 0.53, 0.75, 0.1, 0.27, 1.9, 1);
    const main = m(0, narrow ? 0.72 : 0.73, 0.79, 0.19, narrow ? 0.54 : 0.6, 2.6, 2);
    m(2, 0.9, 0.8, 0.13, 0.33, 3.8, 2);
    const left = m(1, 0.13, 0.8, 0.17, 0.36, 4.6, 2);

    // Thác nước đổ từ lưng chủ sơn
    const fx = main.summit[0] - hw(0.19) * 0.2;
    const ftop = main.summit[1] + main.tall * 0.3;
    fall = { x: fx, top: ftop, bottom: h * 0.79, w: Math.max(7, w * 0.008) };
    const water = bloomPart([fx - 60, ftop - 12, fx + 60, h * 0.82], 5.4, 1.4, [[fx, ftop, 0], [fx, (ftop + h * 0.79) / 2, 0.2], [fx, h * 0.77, 0.4]]);
    const stream = water.createLinearGradient(0, ftop, 0, fall.bottom);
    stream.addColorStop(0, "rgba(250,248,238,.97)");
    stream.addColorStop(1, "rgba(250,248,238,.75)");
    water.fillStyle = stream;
    water.beginPath();
    water.moveTo(fx - fall.w * 0.3, ftop);
    water.bezierCurveTo(fx + fall.w * 0.4, ftop + (fall.bottom - ftop) * 0.3, fx - fall.w * 1.1, ftop + (fall.bottom - ftop) * 0.62, fx - fall.w * 1.5, fall.bottom);
    water.lineTo(fx + fall.w * 1.3, fall.bottom);
    water.bezierCurveTo(fx + fall.w * 0.1, ftop + (fall.bottom - ftop) * 0.6, fx + fall.w * 1.3, ftop + (fall.bottom - ftop) * 0.3, fx + fall.w * 0.4, ftop);
    water.fill();
    for (let i = -1; i <= 1; i += 1) {
      brush(water, curve([fx + i * fall.w * 0.15, ftop + 3], [fx + i * fall.w * 0.6, ftop + 40], [fx + i * fall.w * 0.2 - 6, fall.bottom - 60], [fx + i * fall.w * 0.9 - 5, fall.bottom - 4], 26), 0.9, 0.28, BLUE);
    }

    const unit = Math.min(h * 0.22, w * 0.3);

    // Lầu các trên vai khách sơn, đình nước và cầu vòm
    const spot = left.rim.filter((q) => q[0] > left.summit[0] - hw(0.02) && q[0] < left.summit[0] + hw(0.06)).reduce((a, b) => (b[1] < a[1] ? b : a), [0, h]);
    const s1 = unit * 0.36;
    const tower = bloomPart([spot[0] - s1, spot[1] - s1 * 2, spot[0] + s1, spot[1] + 14], 6.4, 1.3);
    pavilion(tower, spot[0], spot[1] + 8, s1, 3);
    const house = bloomPart([w * 0.45, h * 0.66, w * 0.92, h * 0.87], 6.8, 1.6);
    pavilion(house, w * (narrow ? 0.8 : 0.86), h * 0.805, unit * 0.34, 2);
    bridge(house, w * 0.62, h * 0.825, unit * 0.5);

    // Mặt hồ: bóng núi và gợn nước
    const shore = h * 0.82;
    const lake = bloomPart([0, shore - 4, w, h], 6.0, 2.0);
    lake.save();
    lake.beginPath();
    lake.rect(0, shore, w, h - shore);
    lake.clip();
    lake.globalAlpha = 0.2;
    lake.translate(0, shore * 2);
    lake.scale(1, -1);
    layers.forEach((l) => {
      if (l.y < shore - 60 && !l.strokes) lake.drawImage(l.c, l.x, l.y, l.w, l.h);
    });
    lake.restore();
    const ripples = [];
    for (let i = 0; i < 80; i += 1) {
      const x = rnd(-20, w);
      const y = rnd(shore + 3, h);
      const len = rnd(18, 100);
      ripples.push({ pts: curve([x, y], [x + len * 0.3, y - 1.5], [x + len * 0.7, y + 1.5], [x + len, y], 8), size: rnd(0.7, 1.7), alpha: rnd(0.14, 0.34), color: BLUE });
    }
    strokePart([0, shore - 4, w, h], 6.4, 2.2, ripples);

    // Tiền cảnh: ghềnh đá, tùng, trúc, sen, cành đào
    const rock = (x, y, half, tall, from) => mountain({ kind: 2, cx: x, base: y, half, tall, from, depth: 2, sprites });
    rock(w * 0.04, h * 1.04, unit * 1.15, unit * 0.75, 7.2);
    rock(w * 0.99, h * 1.05, unit * 0.95, unit * 0.6, 7.4);
    const s2 = unit * 1.4;
    const pines = bloomPart([0, h * 0.94 - s2 * 1.2, w * 0.07 + s2 * 0.9, h], 8.1, 2.2, [0, 1, 2, 3, 4, 5].map((i) => [w * 0.07 + (i % 2 ? 0.2 : -0.1) * s2, h * 0.94 - s2 * (i / 5), i * 0.12]));
    pine(pines, w * 0.07, h * 0.94, s2, 1, sprites);
    pine(pines, w * 0.012, h * 0.97, unit * 0.78, -0.4, sprites);
    const grass = bloomPart([w * 0.93 - unit * 0.9, h - unit * 1.6, w, h], 8.6, 1.8);
    bamboo(grass, w * 0.93, h * 1.01, unit * 1.3, 1);
    const pond = bloomPart([0, h * 0.9, w, h], 9, 1.6);
    [[0.26, 0.95, 0.2], [0.32, 0.975, 0.26], [0.23, 0.99, 0.15], [0.7, 0.965, 0.2], [0.76, 0.99, 0.16]].forEach(([x, y, r]) => lotus(pond, x * w, y * h, unit * r, sprites));
    const reach = Math.min(unit * 1.7, w * 0.42);
    const bough = bloomPart([w * 1.01 - reach * 1.05, h * 0.1, w, h * 0.15 + reach * 0.75], 9.3, 2.0, [0, 1, 2, 3, 4].map((i) => [w - (i / 4) * reach, h * 0.15 + reach * 0.2, i * 0.12]));
    blossom(bough, w * 1.01, h * 0.15, reach, -1);

    const [mc, mg] = sheet(512, 128, 1);
    const glow = mg.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, "rgba(243,238,224,.95)");
    glow.addColorStop(1, "rgba(243,238,224,0)");
    mg.setTransform(4, 0, 0, 1, 0, 0);
    mg.fillStyle = glow;
    mg.fillRect(0, 0, 128, 128);
    mist = mc;

    const [pt, pg] = sheet(24, 24, 1);
    pg.fillStyle = "rgba(206,96,110,.85)";
    pg.beginPath();
    pg.moveTo(2, 12);
    pg.bezierCurveTo(6, 2, 20, 3, 22, 10);
    pg.lineTo(19, 12);
    pg.lineTo(22, 15);
    pg.bezierCurveTo(16, 22, 6, 20, 2, 12);
    pg.fill();
    petal = pt;

    petals = Array.from({ length: narrow ? 16 : 30 }, () => ({ x: rnd(), y: rnd(), s: rnd(6, 13), v: rnd(0.025, 0.06), p: rnd(0, TAU) }));
    flecks = Array.from({ length: narrow ? 30 : 60 }, () => ({ x: rnd(), y: rnd(0.1, 0.9), r: rnd(0.6, 1.8), p: rnd(0, TAU) }));

    const [ac, ag] = sheet();
    art = [ac, ag];
  }

  const put = (g, l) => g.drawImage(l.c, l.x, l.y, l.w, l.h);

  // Vẽ một lượt bút theo tiến độ p
  function reveal(l, p) {
    if (l.strokes) {
      const upto = Math.floor(l.total * clamp(p));
      const tip = upto > l.done ? paintStrokes(l, upto) : null;
      put(ctx, l);
      if (tip && p < 1) {
        const r = 3 + tip[2] * 1.6;
        const dot = ctx.createRadialGradient(tip[0], tip[1], 0, tip[0], tip[1], r * 2.4);
        dot.addColorStop(0, rgba(INK, 0.7));
        dot.addColorStop(1, rgba(INK, 0));
        ctx.fillStyle = dot;
        ctx.fillRect(tip[0] - r * 3, tip[1] - r * 3, r * 6, r * 6);
      }
      return;
    }
    if (p <= 0) return;
    if (p >= 1) {
      put(ctx, l);
      return;
    }
    mctx.clearRect(0, 0, width, height);
    const reachR = Math.max(Math.hypot(l.w / 5, l.h), 120);
    l.seeds.forEach(([x, y, delay], i) => {
      const q = clamp((p - delay * 0.8) / (1 - delay * 0.8));
      if (q <= 0) return;
      const size = reachR * 3 * (1 - Math.pow(1 - q, 2.2));
      wash(mctx, blooms[i % 3], x, y, size, size, 1, i * 1.7);
    });
    const [tc, tg] = brushed;
    const sx = Math.max(0, l.x);
    const sy = Math.max(0, l.y);
    const sw = Math.min(width, l.x + l.w) - sx;
    const sh = Math.min(height, l.y + l.h) - sy;
    if (sw <= 0 || sh <= 0) return;
    tg.save();
    tg.beginPath();
    tg.rect(sx, sy, sw, sh);
    tg.clip();
    tg.clearRect(sx, sy, sw, sh);
    put(tg, l);
    tg.globalCompositeOperation = "destination-in";
    tg.drawImage(mask, 0, 0, width, height);
    tg.restore();
    // Cuối lượt, nội dung đầy đủ hiện dần lên để không sót mảng nào
    ctx.drawImage(tc, sx * dpr, sy * dpr, sw * dpr, sh * dpr, sx, sy, sw, sh);
    ctx.globalAlpha = ease(clamp((p - 0.6) / 0.4));
    put(ctx, l);
    ctx.globalAlpha = 1;
  }

  // Lượt nào xong thì nhập vào tranh nền, đỡ tốn máy
  function paintArt(t) {
    const [ac, ag] = art;
    while (baked < layers.length && t >= layers[baked].from + layers[baked].time) {
      const l = layers[baked];
      if (l.strokes) paintStrokes(l, l.total);
      put(ag, l);
      l.c.width = l.c.height = 1;
      baked += 1;
    }
    ctx.drawImage(ac, 0, 0, width, height);
    for (let i = baked; i < layers.length; i += 1) {
      const l = layers[i];
      if (t > l.from) reveal(l, clamp((t - l.from) / l.time));
    }
  }

  function crane(x, y, s, flap) {
    const up = flap * s * 0.7;
    ctx.fillStyle = "#fbfaf5";
    ctx.strokeStyle = rgba(INK, 0.55);
    ctx.lineWidth = 0.8;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + side * s * 0.45, y - s * 0.34 - up * 0.5, x + side * s * 1.15, y - up);
      ctx.quadraticCurveTo(x + side * s * 0.55, y - up * 0.25 + s * 0.04, x, y + s * 0.18);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + side * s * 1.15, y - up);
      ctx.lineTo(x + side * s * 0.72, y - up * 0.72 - s * 0.14);
      ctx.lineTo(x + side * s * 0.74, y - up * 0.5 + s * 0.02);
      ctx.fillStyle = rgba(INK, 0.85);
      ctx.fill();
      ctx.fillStyle = "#fbfaf5";
    });
    brush(ctx, [[x + s * 0.55, y - s * 0.12], [x + s * 0.28, y + s * 0.03], [x, y + s * 0.1], [x - s * 0.3, y + s * 0.17], [x - s * 0.65, y + s * 0.3]], s * 0.11, 0.7);
    ctx.fillStyle = "rgba(180,52,40,.95)";
    ctx.beginPath();
    ctx.arc(x + s * 0.55, y - s * 0.13, s * 0.055, 0, TAU);
    ctx.fill();
  }

  function boat(x, y, s) {
    ctx.fillStyle = rgba(INK, 0.82);
    ctx.beginPath();
    ctx.moveTo(x - s, y - s * 0.18);
    ctx.quadraticCurveTo(x, y + s * 0.32, x + s * 1.1, y - s * 0.24);
    ctx.quadraticCurveTo(x, y, x - s, y - s * 0.18);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - s * 0.18, y - s * 0.03);
    ctx.quadraticCurveTo(x - s * 0.02, y - s * 0.55, x + s * 0.14, y - s * 0.03);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - s * 0.28, y - s * 0.38);
    ctx.lineTo(x - s * 0.01, y - s * 0.62);
    ctx.lineTo(x + s * 0.25, y - s * 0.38);
    ctx.fill();
    ctx.strokeStyle = rgba(INK, 0.6);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.05, y - s * 0.22);
    ctx.quadraticCurveTo(x + s * 0.8, y - s * 0.75, x + s * 1.4, y + s * 0.18);
    ctx.stroke();
  }

  // Dải khói mực mềm như tà lụa uốn lượn
  function ribbon(t, y, sprite, phase, alpha) {
    const at = (x) => height * y + Math.sin((x / width) * 5.2 - t * 0.42 + phase) * height * 0.055 + Math.sin((x / width) * 11 + t * 0.3 + phase) * height * 0.018;
    const step = width / 22;
    for (let i = -1; i <= 23; i += 1) {
      const x = i * step + ((t * 9) % step);
      const thick = height * (0.035 + 0.03 * Math.abs(Math.sin(i * 0.6 + phase - t * 0.25)));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, at(x));
      ctx.rotate(Math.atan2(at(x + 12) - at(x - 12), 24));
      ctx.drawImage(sprite, -step * 1.6, -thick, step * 3.2, thick * 2);
      ctx.restore();
    }
  }

  function scene(t) {
    ctx.drawImage(paper, 0, 0, width, height);

    // Vầng nhật nhạt có quầng
    const rise = ease(clamp((t - 1.2) / 3.5));
    const sx = width * (width < 700 ? 0.26 : 0.31);
    const sy = height * (width < 700 ? 0.3 : 0.27) + (1 - rise) * 24;
    const sr = Math.min(width, height) * 0.055;
    const halo = ctx.createRadialGradient(sx, sy, sr * 0.7, sx, sy, sr * 3.4);
    halo.addColorStop(0, `rgba(214,128,92,${0.32 * rise})`);
    halo.addColorStop(1, "rgba(214,128,92,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(sx - sr * 4, sy - sr * 4, sr * 8, sr * 8);
    ctx.fillStyle = `rgba(184,74,54,${0.78 * rise})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, TAU);
    ctx.fill();

    paintArt(t);

    const alive = ease(clamp((t - 7) / 4));
    ribbon(t, 0.42, wisps[0], 0, 0.06 * alive);
    ribbon(t, 0.62, wisps[1], 2.4, 0.05 * alive);

    // Mây mù lững lờ
    [[0.63, 10, 0.5], [0.72, -7, 0.55], [0.8, 5, 0.45], [0.48, -4, 0.3]].forEach(([y, v, a], i) => {
      const w = width * 0.8;
      const span = width + w;
      const x = ((((t * v + i * span * 0.29) % span) + span) % span) - w;
      ctx.globalAlpha = a * alive;
      ctx.drawImage(mist, x, height * y - height * 0.055, w, height * 0.11);
    });

    // Dòng thác chảy và bọt nước
    ctx.globalAlpha = alive;
    ctx.strokeStyle = rgba(BLUE, 0.32);
    ctx.lineWidth = 1;
    const drop = fall.bottom - fall.top;
    for (let i = 0; i < 16; i += 1) {
      const p = (t * 0.55 + i * 0.137) % 1;
      const y = fall.top + p * p * drop;
      const x = fall.x + Math.sin(i * 7.3) * fall.w * (0.25 + p * 0.7);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, Math.min(y + 6 + p * 18, fall.bottom));
      ctx.stroke();
    }
    ctx.drawImage(mist, fall.x - fall.w * 6, fall.bottom - 16 + Math.sin(t * 2) * 2, fall.w * 12, 32);

    // Thuyền câu trôi, sóng lăn tăn
    ctx.globalAlpha = alive;
    const bs = Math.min(Math.max(width * 0.03, 22), 46);
    const bx = width * 0.45 + Math.sin(t * 0.07) * width * 0.09;
    const by = height * 0.9 + Math.sin(t * 1.2) * 1.5;
    boat(bx, by, bs);
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i += 1) {
      const p = (t * 0.3 + i / 3) % 1;
      ctx.strokeStyle = rgba(BLUE, 0.36 * (1 - p));
      ctx.beginPath();
      ctx.ellipse(bx, by + bs * 0.2, bs * (0.8 + p * 1.8), bs * (0.08 + p * 0.15), 0, 0.12, Math.PI - 0.12);
      ctx.stroke();
    }

    // Đàn hạc bay ngang trời
    ctx.globalAlpha = alive;
    const fly = ((t * 30) % (width + 360)) - 180;
    const cs = Math.min(Math.max(width * 0.02, 13), 27);
    [[0, 0, 1], [-70, 30, 0.74], [-118, -14, 0.62]].forEach(([dx, dy, k], i) => {
      crane(fly + dx, height * 0.27 + dy + Math.sin(t * 0.8 + i) * 8, cs * k, Math.sin(t * 2.6 + i * 1.3));
    });

    // Cánh đào rơi và bụi kim
    ctx.globalAlpha = alive;
    petals.forEach((f) => {
      const y = ((f.y + t * f.v) % 1.1) * height - 24;
      const x = ((((f.x - t * f.v * 0.45) % 1) + 1) % 1) * width + Math.sin(t * 1.1 + f.p) * 24;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 0.8 + f.p);
      ctx.scale(1, 0.35 + Math.abs(Math.sin(t * 1.6 + f.p)) * 0.65);
      ctx.drawImage(petal, -f.s / 2, -f.s / 2, f.s, f.s);
      ctx.restore();
    });
    ctx.fillStyle = "#b9924a";
    flecks.forEach((f) => {
      ctx.globalAlpha = alive * (0.15 + 0.5 * Math.max(0, Math.sin(t * 1.4 + f.p)));
      ctx.beginPath();
      ctx.arc((f.x * width + t * 5) % width, f.y * height + Math.sin(t * 0.5 + f.p) * 10, f.r, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  // Hiệu ứng mở đầu: các chấm mực nhỏ giọt xuống nền đen, rồi tan dần thành màu giấy
  function prepareDrops() {
    const R = Math.hypot(width, height);
    // [x, y, lúc rơi, cỡ chấm, cỡ loang cuối]
    const spots = [
      [0.5, 0.46, 0.15, 74, 1.0], [0.3, 0.33, 0.65, 52, 0.75], [0.69, 0.6, 1.05, 60, 0.8], [0.64, 0.25, 1.4, 38, 0.6],
      [0.33, 0.7, 1.65, 46, 0.7], [0.83, 0.4, 1.85, 30, 0.65], [0.15, 0.53, 2.0, 34, 0.65], [0.52, 0.82, 2.15, 28, 0.7],
      [0.12, 0.14, 2.3, 24, 0.7], [0.89, 0.86, 2.4, 40, 0.7], [0.9, 0.11, 2.5, 26, 0.7], [0.08, 0.9, 2.6, 30, 0.7], [0.46, 0.08, 2.7, 22, 0.65]
    ];
    drops = spots.map(([x, y, at, dot, size], i) => ({ x: x * width, y: y * height, at, dot, size: size * R, turn: i * 1.9, sprite: blooms[i % 3], halo: blooms[3 + (i % 2)] }));
  }

  function drawSplash(t) {
    const spreadOf = (d) => ease(clamp((t - Math.max(d.at + 1.1, 2.3)) / 2.5));
    const sizeOf = (d, life) => d.dot * (0.3 + 0.7 * (1 - Math.pow(1 - clamp(life / 1.1), 3))) + d.size * Math.pow(spreadOf(d), 1.6);

    sctx.globalCompositeOperation = "source-over";
    sctx.fillStyle = "#050507";
    sctx.fillRect(0, 0, width, height);

    mctx.clearRect(0, 0, width, height);
    drops.forEach((d) => {
      const life = t - d.at - 0.5;
      if (life <= 0) return;
      const s = sizeOf(d, life) * 2;
      // Quầng xám lam loang trước, lớp màu giấy thấm theo sau
      wash(sctx, d.halo, d.x, d.y, s * 1.45, s * 1.45, 0.3 * clamp(life * 1.4), d.turn + 0.8 + life * 0.04);
      wash(mctx, d.sprite, d.x, d.y, s, s, 0.6 * clamp(life * 3), d.turn + life * 0.03);
      wash(mctx, d.sprite, d.x, d.y, s * 0.66, s * 0.66, 0.85 * clamp(life * 2), d.turn + 2.1);
    });
    const [layerCanvas, lg] = tint;
    lg.globalCompositeOperation = "copy";
    lg.drawImage(mask, 0, 0, width, height);
    lg.globalCompositeOperation = "source-in";
    lg.drawImage(paper, 0, 0, width, height);
    sctx.drawImage(layerCanvas, 0, 0, width, height);
    sctx.globalAlpha = ease(clamp((t - 4.3) / 1.1));
    sctx.drawImage(paper, 0, 0, width, height);
    sctx.globalAlpha = 1;

    // Giọt mực đang rơi, vòng gợn và hạt bắn li ti khi chạm mặt
    drops.forEach((d, n) => {
      const falling = (t - d.at) / 0.5;
      if (falling > 0 && falling < 1) {
        const y = d.y - (1 - falling * falling) * Math.min(height * 0.3, 230);
        const r = 2.6 + d.dot * 0.06;
        const long = r * (1.6 + falling * 2.2);
        const fade = clamp(falling * 2.5);
        const tail = sctx.createLinearGradient(0, y - long * 4, 0, y);
        tail.addColorStop(0, "rgba(214,222,226,0)");
        tail.addColorStop(1, `rgba(214,222,226,${0.3 * fade})`);
        sctx.fillStyle = tail;
        sctx.fillRect(d.x - 0.7, y - long * 4, 1.4, long * 4);
        sctx.shadowColor = "rgba(220,228,232,.9)";
        sctx.shadowBlur = 12;
        sctx.fillStyle = `rgba(232,232,224,${0.92 * fade})`;
        sctx.beginPath();
        sctx.moveTo(d.x, y - long);
        sctx.bezierCurveTo(d.x + r * 0.35, y - long * 0.45, d.x + r, y - r * 0.6, d.x + r, y);
        sctx.arc(d.x, y, r, 0, Math.PI);
        sctx.bezierCurveTo(d.x - r, y - r * 0.6, d.x - r * 0.35, y - long * 0.45, d.x, y - long);
        sctx.fill();
        sctx.shadowBlur = 0;
      }
      const hit = t - d.at - 0.5;
      [0, 0.22].forEach((lag) => {
        const ring = (hit - lag) / 1.2;
        if (ring <= 0 || ring >= 1) return;
        const rr = d.dot * (0.4 + 1.9 * (1 - Math.pow(1 - ring, 2)));
        sctx.strokeStyle = `rgba(198,208,214,${0.34 * (1 - ring)})`;
        sctx.lineWidth = 1;
        sctx.beginPath();
        sctx.ellipse(d.x, d.y, rr, rr * 0.82, 0, 0, TAU);
        sctx.stroke();
      });
      if (hit > 0 && spreadOf(d) < 1) {
        const out = 1 - Math.pow(1 - clamp(hit / 0.6), 3);
        sctx.fillStyle = `rgba(226,224,212,${0.7 * (1 - spreadOf(d))})`;
        for (let k = 0; k < 9; k += 1) {
          const a = k * 2.4 + n;
          const far = d.dot * (0.5 + ((k * 37 + n * 11) % 10) / 11) * out;
          sctx.beginPath();
          sctx.arc(d.x + Math.cos(a) * far, d.y + Math.sin(a) * far, 0.6 + ((k + n) % 4) * 0.45, 0, TAU);
          sctx.fill();
        }
      }
    });
  }

  function frame(now) {
    const t = (now - intro) / 1000;
    if (t < SPLASH) {
      drawSplash(t);
    } else if (!splash.hidden) {
      splash.hidden = true;
    }
    if (t >= SPLASH - 0.6) scene(Math.max(0, (now - start) / 1000));
    raf = requestAnimationFrame(frame);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    [canvas, splash].forEach((c) => {
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = ctx.lineJoin = "round";
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    [mask, mctx] = sheet(width, height, 0.5);
    tint = sheet(width, height, 1);
    brushed = sheet();
    compose();
  }

  function open() {
    document.body.classList.add("ink-mode");
    canvas.hidden = false;
    splash.hidden = false;
    // Phủ đen ngay, khung hình sau mới dựng tranh
    sctx.fillStyle = "#050507";
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.fillRect(0, 0, splash.width, splash.height);
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (!blooms.length) {
        blooms = [5, 6, 7].map((k) => makeDrop("255,255,255", k)).concat([8, 9].map((k) => makeDrop("120,138,152", k)));
        wisps = [makeDrop(BLUE, 12), makeDrop(JADE, 13)];
      }
      resize();
      prepareDrops();
      ctx.clearRect(0, 0, width, height);
      intro = performance.now();
      start = intro + (SPLASH - 0.5) * 1000;
      raf = requestAnimationFrame(frame);
    });
  }

  function close() {
    document.body.classList.remove("ink-mode");
    canvas.hidden = true;
    splash.hidden = true;
    cancelAnimationFrame(raf);
    layers = [];
  }

  function update() {
    const active = window.location.hash === `#${PAGE}`;
    const shown = document.body.classList.contains("ink-mode");
    if (active && !shown) open();
    else if (!active && shown) close();
  }

  function init() {
    const page = document.querySelector(`.page[data-page="${PAGE}"]`);
    if (!page) return;
    page.innerHTML =
      '<div class="ink-page">' +
      '<p class="ink-page__note">Đang bổ sung dữ liệu</p>' +
      '<span class="ink-page__seal" aria-hidden="true">PD</span>' +
      "</div>";

    canvas = document.createElement("canvas");
    canvas.id = "ink";
    canvas.hidden = true;
    canvas.setAttribute("aria-hidden", "true");
    document.getElementById("constellations").after(canvas);
    ctx = canvas.getContext("2d");
    splash = document.createElement("canvas");
    splash.id = "inkSplash";
    splash.hidden = true;
    splash.setAttribute("aria-hidden", "true");
    document.body.appendChild(splash);
    sctx = splash.getContext("2d");

    window.addEventListener("hashchange", update);
    window.addEventListener("resize", () => {
      // Chỉ dựng lại khi đổi chiều rộng (thanh địa chỉ điện thoại co giãn chiều cao)
      if (!canvas.hidden && window.innerWidth !== width) {
        resize();
        prepareDrops();
      }
    });
    update();
  }

  App.ink = { init };
})(window.App = window.App || {});
