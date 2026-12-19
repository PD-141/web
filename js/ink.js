// Trang "Tài liệu" phong cách thủy mặc:
// giọt mực rơi trên nền đen, loang thành màu giấy -> nét bút họa sơn thủy từ trái qua phải -> tranh chuyển động
(function (App) {
  const PAGE = "documents";
  const TAU = Math.PI * 2;
  const DRAW = 2.4; // giây để tranh nền loang hiện
  const SPLASH = 5.6; // giây cho hiệu ứng giọt mực toàn màn hình (lần đầu vào)
  const SEEN = "pd.inkSeen";
  // Các lần vào sau: giọt mực chạy nhanh hơn, gói trong một khung giữa trang thay vì phủ cả màn hình
  const FULL_EVERY_TIME = true;
  const PANEL_SPEED = 1.6;
  const PANEL_CLIP = "inset(20% 18% 16% 18% round 26px)";
  let panelMode = false;
  let ending = false;
  let splashLen = SPLASH;

  let canvas, ctx, splash, sctx, mask, mctx, tint, brushed, paper, mist, petal;
  let raf = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let start = 0;
  let intro = 0;
  let layers = [];
  let art = null;
  let blooms = [];
  let drops = [];
  let lightFog = [];
  let mode = "color"; // "color": tranh màu ban đầu, "mono": tranh đen trắng sau khi rơi
  let monoArt = null;
  let monoFall = null;
  let monoTop = 0;
  let petals = [];
  let flecks = [];
  let fall = null;
  let smokeSprite = null;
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

  // Thân/cành thuôn dần, vẽ thành khối đặc
  function limb(g, pts, w0, w1, color) {
    const n = pts.length - 1;
    const side = [[], []];
    pts.forEach(([x, y], i) => {
      const [ax, ay] = pts[Math.max(0, i - 1)];
      const [bx, by] = pts[Math.min(n, i + 1)];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const r = (w0 + (w1 - w0) * (i / n)) / 2;
      side[0].push([x - ((by - ay) / len) * r, y + ((bx - ax) / len) * r]);
      side[1].push([x + ((by - ay) / len) * r, y - ((bx - ax) / len) * r]);
    });
    g.fillStyle = color;
    trace(g, side[0].concat(side[1].reverse()));
    g.fill();
  }

  // Chùm lá kim xòe như bánh xe, xếp thành tán dẹt
  function needlePad(g, x, y, half, thick) {
    const fans = Math.max(5, Math.round(half / 3.2));
    const r = Math.max(3.5, thick * 0.95);
    [0, 1, 2].forEach((row) => {
      for (let i = 0; i < fans - row * 2; i += 1) {
        const q = (i + 0.5) / (fans - row * 2) - 0.5;
        const cx = x + q * half * 2 * (1 - row * 0.2) + rnd(-3, 3);
        const cy = y - row * thick * 0.42 + Math.abs(q) * thick * 0.7 + rnd(-2, 2);
        g.fillStyle = rgba(row === 2 ? "66,108,92" : "30,56,52", 0.3);
        g.beginPath();
        g.ellipse(cx, cy - r * 0.2, r * 0.95, r * 0.42, 0, 0, TAU);
        g.fill();
        g.lineWidth = Math.max(0.45, r * 0.055);
        for (let k = 0; k < 17; k += 1) {
          const a = Math.PI * (1.02 + (k / 16) * 0.96) + rnd(-0.08, 0.08);
          const len = r * rnd(0.75, 1.15);
          g.strokeStyle = rgba(row === 2 ? (rnd() < 0.5 ? "70,112,92" : "44,80,70") : rnd() < 0.5 ? "24,42,42" : "40,70,62", rnd(0.6, 0.92));
          g.beginPath();
          g.moveTo(cx, cy + r * 0.14);
          g.lineTo(cx + Math.cos(a) * len, cy + r * 0.14 + Math.sin(a) * len * 0.62);
          g.stroke();
        }
      }
    });
  }

  // Cây tùng cổ: rễ bám đá, thân uốn có vảy vỏ, cành đỡ từng tầng tán
  function pine(g, x, y, s, lean) {
    const bark = "46,34,30";
    const spine = curve([x, y], [x + lean * s * 0.22, y - s * 0.3], [x - lean * s * 0.1, y - s * 0.56], [x + lean * s * 0.24, y - s * 0.92], 44);
    [[-0.2, 0.07], [-0.09, 0.11], [0.12, 0.09], [0.23, 0.05]].forEach(([dx, dy]) => {
      limb(g, curve([x, y - s * 0.06], [x + dx * s * 0.25, y], [x + dx * s * 0.7, y + dy * s * 0.2], [x + dx * s, y + dy * s], 14), s * 0.06, 0.6, rgba(bark, 0.92));
    });
    limb(g, spine, s * 0.115, s * 0.022, rgba(bark, 0.95));
    // Vài đường nứt dọc thân, không có vảy
    for (let i = 0; i < 7; i += 1) {
      const a = Math.floor(rnd(2, 26));
      const part = spine.slice(a, a + Math.floor(rnd(4, 9)));
      const off = rnd(-0.3, 0.3) * s * 0.07 * (1 - a / 44);
      brush(g, part.map(([x, y]) => [x + off, y]), 1.1, 0.35, "10,8,8");
    }
    const pads = [];
    [[13, lean, 0.5, -0.02], [22, -lean, 0.4, 0.02], [29, lean, 0.34, 0.06], [35, -lean, 0.28, 0.05], [40, lean, 0.2, 0.05]].forEach(([i, side, reach, lift]) => {
      const [bx, by] = spine[i];
      const ex = bx + side * s * reach;
      const ey = by - s * lift;
      const arm = curve([bx, by], [bx + side * s * reach * 0.35, by - s * 0.09], [bx + side * s * reach * 0.66, ey + s * 0.05], [ex, ey], 24);
      limb(g, arm, s * (0.045 - i * 0.0007), 1, rgba(bark, 0.94));
      [10, 17].forEach((j) => {
        const [tx, ty] = arm[j];
        limb(g, curve([tx, ty], [tx + side * s * 0.02, ty - s * 0.03], [tx + side * s * 0.05, ty - s * 0.03], [tx + side * s * 0.07, ty - s * 0.06], 10), s * 0.012, 0.6, rgba(bark, 0.9));
      });
      pads.push([ex - side * s * reach * 0.2, ey - s * 0.012, s * reach * 0.42]);
      if (reach > 0.3) pads.push([arm[11][0], arm[11][1] - s * 0.045, s * reach * 0.24]);
    });
    pads.push([spine[44][0], spine[44][1], s * 0.17]);
    pads.forEach(([px, py, half]) => needlePad(g, px, py, half, s * 0.052));
  }

  // Tùng con mọc nghiêng trên vách
  function cliffPine(g, x, y, s, lean) {
    const spine = curve([x, y + 2], [x + lean * s * 0.5, y - s * 0.1], [x + lean * s * 0.15, y - s * 0.6], [x + lean * s * 0.4, y - s], 16);
    limb(g, spine, Math.max(1.6, s * 0.1), 0.7, "rgba(46,34,30,.92)");
    [[7, -lean, 0.42], [11, lean, 0.4], [16, -lean * 0.2, 0.34]].forEach(([i, side, reach]) => {
      const [bx, by] = spine[i];
      const ex = bx + side * s * reach * 0.8;
      limb(g, [[bx, by], [(bx + ex) / 2, by - s * 0.05], [ex, by - s * 0.03]], Math.max(0.9, s * 0.04), 0.5, "rgba(46,34,30,.9)");
      needlePad(g, ex, by - s * 0.05, s * reach * 0.62, Math.max(3, s * 0.11));
    });
  }

  // Cây lá chấm (điểm diệp) thân chẻ nhánh, tán tròn thưa
  function leafTree(g, x, y, s, hue) {
    [-0.28, 0.06, 0.3].forEach((dx, i) => {
      const tx = x + dx * s;
      const ty = y - s * (0.72 + (i === 1 ? 0.28 : 0));
      limb(g, curve([x, y + 2], [x, y - s * 0.3], [x + dx * s * 0.4, y - s * 0.45], [tx, ty], 10), Math.max(1.2, s * 0.07), 0.6, "rgba(48,36,32,.9)");
      for (let k = 0; k < 46; k += 1) {
        const a = rnd(0, TAU);
        const r = Math.sqrt(rnd()) * s * 0.3;
        g.fillStyle = rgba(rnd() < 0.3 ? "32,52,48" : hue, rnd(0.5, 0.9));
        g.beginPath();
        g.ellipse(tx + Math.cos(a) * r, ty + Math.sin(a) * r * 0.62, Math.max(0.9, s * rnd(0.035, 0.065)), Math.max(0.6, s * 0.028), rnd(-0.5, 0.5), 0, TAU);
        g.fill();
      }
    });
  }

  function leaf(g, x, y, angle, len, color) {
    const ex = x + Math.cos(angle) * len;
    const ey = y + Math.sin(angle) * len;
    const nx = -Math.sin(angle) * len * 0.12;
    const ny = Math.cos(angle) * len * 0.12;
    const mx = x + (ex - x) * 0.4;
    const my = y + (ey - y) * 0.4;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(mx + nx, my + ny, ex, ey);
    g.quadraticCurveTo(mx - nx, my - ny, x, y);
    g.fill();
  }

  // Trúc: thân chia đốt, lá rủ từng cụm
  function bamboo(g, x, y, s, dir) {
    const culms = [[0.2, 0.17, 1.02, 0.5], [-0.08, 0.04, 1.2, 1], [0.08, -0.1, 0.86, 0.9], [-0.22, -0.16, 0.6, 0.85]];
    culms.forEach(([off, tilt, tall, alpha]) => {
      const spine = curve([x + dir * off * s, y], [x + dir * (off + tilt * 0.1) * s, y - tall * s * 0.35], [x + dir * (off + tilt * 0.45) * s, y - tall * s * 0.7], [x + dir * (off + tilt) * s, y - tall * s], 42);
      for (let j = 0; j < 42; j += 7) {
        const w = s * 0.036 * (1 - (j / 42) * 0.55) * (0.7 + alpha * 0.3);
        limb(g, spine.slice(j, j + 7), w, w * 0.92, rgba("52,88,72", alpha * 0.95));
        limb(g, spine.slice(j, j + 7), w * 0.24, w * 0.2, rgba("168,188,148", alpha * 0.55));
        const [px, py] = spine[j + 6];
        g.strokeStyle = rgba(INK, alpha * 0.8);
        g.lineWidth = 1.4;
        g.beginPath();
        g.ellipse(px, py, w * 0.66, w * 0.2, 0, 0, Math.PI);
        g.stroke();
        if (j < 14) continue;
        const side = (j / 7) % 2 ? 1 : -1;
        const tx = px + side * s * rnd(0.05, 0.11);
        const ty = py - s * rnd(0.02, 0.07);
        limb(g, [[px, py], [(px + tx) / 2, ty], [tx, ty]], 1.6, 0.6, rgba("40,66,54", alpha));
        for (let l = 0; l < 5; l += 1) {
          const a = Math.PI / 2 - side * rnd(0.15, 1.35) + (l - 2) * 0.22;
          leaf(g, tx + rnd(-3, 3), ty + rnd(-3, 3), a, s * rnd(0.11, 0.2), rgba(rnd() < 0.4 ? "68,108,84" : "28,58,48", alpha * rnd(0.8, 0.95)));
        }
      }
      const [ex, ey] = spine[42];
      for (let l = 0; l < 4; l += 1) leaf(g, ex, ey, -Math.PI / 2 + dir * (l - 1) * 0.6, s * rnd(0.08, 0.14), rgba("40,78,60", alpha * 0.9));
    });
  }

  function flower(g, x, y, r, turn) {
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * TAU + turn;
      const px = x + Math.cos(a) * r * 0.62;
      const py = y + Math.sin(a) * r * 0.62;
      const tint = g.createRadialGradient(x, y, 0, px, py, r);
      tint.addColorStop(0, "rgba(190,62,86,.95)");
      tint.addColorStop(1, "rgba(246,196,198,.94)");
      g.fillStyle = tint;
      g.beginPath();
      g.ellipse(px, py, r * 0.62, r * 0.5, a, 0, TAU);
      g.fill();
    }
    g.strokeStyle = "rgba(128,36,40,.85)";
    g.lineWidth = 0.6;
    g.fillStyle = "#e8c35c";
    for (let k = 0; k < 6; k += 1) {
      const a = k * 1.05 + turn;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5);
      g.stroke();
      g.fillRect(x + Math.cos(a) * r * 0.5 - 0.6, y + Math.sin(a) * r * 0.5 - 0.6, 1.3, 1.3);
    }
  }

  // Cành đào vươn từ mép tranh: cành gập khúc, nhánh con, hoa chùm và nụ
  function blossom(g, x, y, s, dir) {
    const wood = "rgba(52,32,30,.95)";
    const main = jag([[x, y], [x + dir * s * 0.3, y + s * 0.07], [x + dir * s * 0.55, y + s * 0.22], [x + dir * s * 0.92, y + s * 0.26]], 4, 0.09);
    const arms = [[main, s * 0.062]];
    [[0.2, 0.2, 0.3], [0.4, -0.18, 0.2], [0.55, 0.25, 0.24], [0.74, -0.16, 0.2]].forEach(([at, dy, dx]) => {
      const [bx, by] = main[Math.floor(at * (main.length - 1))];
      arms.push([jag([[bx, by], [bx + dir * dx * s * 0.45, by + dy * s * 0.6], [bx + dir * dx * s, by + dy * s]], 3, 0.12), s * 0.024]);
    });
    const tips = [];
    arms.forEach(([pts, w]) => {
      limb(g, pts, w, 1, wood);
      for (let i = 3; i < pts.length; i += 3) {
        const [px, py] = pts[i];
        const tx = px + rnd(-0.05, 0.05) * s;
        const ty = py + rnd(-0.07, 0.07) * s;
        limb(g, [[px, py], [(px + tx) / 2 + rnd(-4, 4), (py + ty) / 2], [tx, ty]], 2, 0.6, wood);
        tips.push([tx, ty]);
      }
    });
    tips.forEach(([tx, ty]) => {
      const n = Math.floor(rnd(1, 4));
      for (let k = 0; k < n; k += 1) flower(g, tx + rnd(-9, 9), ty + rnd(-9, 9), s * rnd(0.018, 0.031), rnd(0, TAU));
      if (rnd() < 0.6) {
        g.fillStyle = "rgba(184,60,82,.95)";
        g.beginPath();
        g.ellipse(tx + rnd(-12, 12), ty + rnd(-12, 12), s * 0.008, s * 0.012, rnd(-1, 1), 0, TAU);
        g.fill();
      }
    });
  }

  // Khối đá góc cạnh: mặt trên đón sáng, mặt bên nứt dọc, đáy không phẳng
  function boulder(g, x, y, rx, ry) {
    const corners = [[-1, 0], [-0.86, -0.62], [-0.42, -0.74], [-0.2, -1.05], [0.3, -0.9], [0.52, -1], [0.9, -0.55], [1, -0.05], [0.4, 0.28], [-0.35, 0.2]];
    const pts = jag(corners.map(([px, py]) => [x + (px + rnd(-0.16, 0.16)) * rx, y + (py + rnd(-0.14, 0.14)) * ry]).concat([[x - rx, y]]), 2, 0.12);
    const fill = g.createLinearGradient(x - rx * 0.4, y - ry, x + rx * 0.3, y + ry * 0.3);
    fill.addColorStop(0, "rgb(142,154,134)");
    fill.addColorStop(0.4, "rgb(66,94,92)");
    fill.addColorStop(1, "rgb(24,40,46)");
    g.fillStyle = fill;
    trace(g, pts);
    g.fill();
    brush(g, pts.slice(0, Math.floor(pts.length * 0.7)), 1.6, 0.8);
    for (let i = 0; i < 5; i += 1) {
      const sx = x + rnd(-0.7, 0.7) * rx;
      const sy = y - rnd(0.3, 0.8) * ry;
      brush(g, [[sx, sy], [sx + rnd(-3, 3), sy + ry * 0.3], [sx + rnd(-5, 5), sy + ry * rnd(0.45, 0.8)]], rnd(0.8, 1.8), rnd(0.35, 0.65));
    }
  }

  // Khe núi: vực tối, thác nhiều bậc chảy ra từ dưới phiến đá, hai vách ép lại
  function gorge(g, x, top, bottom, k, sprites) {
    const len = bottom - top;
    const path = [[0, 0, 3], [3, 0.14, 4], [5, 0.3, 4.5], [-9, 0.36, 7], [-8, 0.6, 7], [5, 0.66, 10], [3, 0.84, 10], [-2, 1, 15]].map(([dx, q, half]) => [x + dx * k, top + q * len, half * k]);

    // Vực sâu phía trên nguồn và dọc lòng khe
    const cleft = g.createLinearGradient(0, top - len * 0.34, 0, top);
    cleft.addColorStop(0, "rgba(16,32,40,0)");
    cleft.addColorStop(1, "rgba(16,32,40,.9)");
    g.fillStyle = cleft;
    trace(g, jag([[x - 3 * k, top - len * 0.34], [x + 14 * k, top + 6], [x - 14 * k, top + 6]], 3, 0.14));
    g.fill();
    path.forEach(([px, py, half]) => wash(g, sprites[0], px, py, half * 9, len * 0.34, 0.42, rnd(-0.2, 0.2)));

    const edge = (side) => jag(path.map(([px, py, half]) => [px + side * half, py]), 2, 0.08);
    const left = edge(-1);
    const right = edge(1);
    const water = g.createLinearGradient(0, top, 0, bottom);
    water.addColorStop(0, "rgba(214,228,226,.92)");
    water.addColorStop(0.4, "rgba(250,249,240,.98)");
    water.addColorStop(1, "rgba(248,246,236,.96)");
    g.fillStyle = water;
    trace(g, left.concat(right.slice().reverse()));
    g.fill();
    for (let i = 0; i < 46; i += 1) {
      const j = Math.floor(rnd(0, path.length - 1));
      const [ax, ay, ah] = path[j];
      const [bx, by, bh] = path[j + 1];
      const q = rnd(-0.8, 0.8);
      brush(g, [[ax + q * ah, ay], [(ax + bx) / 2 + q * ((ah + bh) / 2), (ay + by) / 2], [bx + q * bh, by]], rnd(0.6, 1.3), rnd(0.18, 0.45), "70,112,128");
    }

    // Hai vách đá ôm lấy dòng nước
    [[-1, left], [1, right]].forEach(([side, rim]) => {
      const inner = rim.map(([px, py]) => [px - side * 0.8, py]);
      const outer = jag([[x + side * 17 * k, top - len * 0.16], [x + side * 40 * k, top + len * 0.22], [x + side * 34 * k, top + len * 0.55], [x + side * 58 * k, top + len * 0.82], [x + side * 52 * k, bottom]], 3, 0.14);
      const wall = g.createLinearGradient(x, 0, x + side * 54 * k, 0);
      wall.addColorStop(0, "rgba(22,42,50,.96)");
      wall.addColorStop(0.45, "rgba(52,92,94,.82)");
      wall.addColorStop(1, "rgba(96,132,112,0)");
      g.fillStyle = wall;
      trace(g, [[x + side * 5 * k, top - len * 0.2]].concat(inner, outer.reverse()));
      g.fill();
      brush(g, inner, 2.2, 0.8);
    });

    // Phiến đá che nguồn, đá chắn ở mỗi bậc và dưới chân thác
    boulder(g, x - 3 * k, top + 3 * k, 15 * k, 13 * k);
    boulder(g, x + 11 * k, top + 1 * k, 8 * k, 9 * k);
    [[-2, 0.34, 6, 6], [-15, 0.37, 8, 7], [-1, 0.645, 6, 6], [-19, 0.66, 9, 8], [17, 0.68, 7, 7]].forEach(([dx, q, rx, ry]) => boulder(g, x + dx * k, top + len * q + 3 * k, rx * k, ry * k));
    [[0.34, -6, 16], [0.645, -2, 20], [1, 0, 36]].forEach(([q, dx, r]) => {
      for (let i = 0; i < 60; i += 1) {
        g.fillStyle = `rgba(250,248,238,${rnd(0.25, 0.75)})`;
        g.beginPath();
        g.arc(x + (dx + rnd(-r, r)) * k, top + len * q - Math.abs(rnd(-r, r)) * 0.34 * k, rnd(0.8, 3) * k, 0, TAU);
        g.fill();
      }
    });
    [[-31, 1.0, 17, 17], [30, 1.01, 20, 14], [-52, 1.02, 12, 10], [50, 1.02, 11, 9]].forEach(([dx, q, rx, ry]) => boulder(g, x + dx * k, top + len * q, rx * k, ry * k));
    cliffPine(g, x - 25 * k, top + len * 0.1, 30 * k, 0.8);
    cliffPine(g, x + 27 * k, top + len * 0.44, 24 * k, -0.8);
    return path;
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
  }

  function paintStrokes(item) {
    const g = item.g;
    for (const s of item.strokes) {
      const len = s.pts.length - 1;
      for (let i = 0; i < len; i += 1) {
        const q = (i + 0.5) / len;
        const press = (0.3 + 0.7 * Math.sin(Math.PI * q)) * (0.8 + 0.3 * Math.sin(i * 0.9 + len));
        g.strokeStyle = rgba(s.color, s.alpha);
        g.lineWidth = Math.max(0.35, s.size * press);
        g.beginPath();
        g.moveTo(s.pts[i][0], s.pts[i][1]);
        g.lineTo(s.pts[i + 1][0], s.pts[i + 1][1]);
        g.stroke();
      }
    }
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
      // Cây chỉ mọc ở gờ đá thoải, theo cụm
      const ledges = [];
      for (let i = 4; i < rim.length - 4; i += 3) {
        const [x, y] = rim[i];
        const slope = Math.abs((rim[i + 3][1] - rim[i - 3][1]) / (Math.abs(rim[i + 3][0] - rim[i - 3][0]) + 1));
        if (y < high - tall * 0.08 && slope < 1.1 && ledges.every((l) => Math.hypot(l[0] - x, l[1] - y) > half * 0.3)) ledges.push([x, y]);
      }
      const size = Math.min(tall * 0.13, 46) * (depth === 1 ? 0.7 : 1);
      ledges.slice(0, 6).forEach(([x, y], i) => {
        const lean = x < cx ? -1 : 1;
        cliffPine(d, x, y + 4, size * rnd(0.8, 1.15), lean * rnd(0.3, 0.8));
        if (i % 2 === 0) {
          // Gốc cây đặt đúng trên sống núi gần đó, chìm vào đá để thân luôn chạm núi
          const tx = x - lean * size * 0.55;
          const on = rim.reduce((m, q) => (Math.abs(q[0] - tx) < Math.abs(m[0] - tx) ? q : m));
          leafTree(d, on[0], on[1] + 7, size * 0.6, i % 4 ? "176,112,58" : "62,112,94");
        }
      });
    }
    return { rim, summit, base, tall };
  }

  function compose() {
    seed = 23;
    layers = [];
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

    // Thác chảy ra từ khe của chủ sơn
    const k = Math.min(Math.max(Math.min(w / 1280, h / 720) * 1.15, 0.75), 1.6);
    const fx = main.summit[0] - hw(0.19) * 0.16;
    const ftop = main.summit[1] + main.tall * 0.4;
    const ravine = bloomPart([fx - 90 * k, ftop - (h * 0.82 - ftop) * 0.36, fx + 90 * k, h * 0.82 + 20], 5.4, 1.4);
    fall = { path: gorge(ravine, fx, ftop, h * 0.815, k, sprites), k };

    const unit = Math.min(h * 0.22, w * 0.3);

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
    const stand = rock(w * 0.04, h * 1.04, unit * 1.15, unit * 0.75, 7.2);
    rock(w * 0.99, h * 1.05, unit * 0.95, unit * 0.6, 7.4);
    const s2 = unit * 1.5;
    const perch = bloomPart([0, 0, w, h], 8.1, 2.2);
    pine(perch, stand.summit[0] + unit * 0.05, stand.summit[1] + unit * 0.1, s2, 0.8);
    cliffPine(perch, unit * 0.12, stand.summit[1] + unit * 0.3, unit * 0.34, -0.5);
    boulder(perch, stand.summit[0] + unit * 0.3, stand.summit[1] + unit * 0.3, unit * 0.2, unit * 0.14);
    const grass = bloomPart([w * 0.93 - unit * 0.9, h - unit * 1.8, w, h], 8.6, 1.8);
    bamboo(grass, w * 0.93, h * 1.02, unit * 1.3, 1);
    const pond = bloomPart([0, h * 0.9, w, h], 9, 1.6);
    [[0.26, 0.95, 0.2], [0.32, 0.975, 0.26], [0.23, 0.99, 0.15], [0.7, 0.965, 0.2], [0.76, 0.99, 0.16]].forEach(([x, y, r]) => lotus(pond, x * w, y * h, unit * r, sprites));
    const reach = Math.min(unit * 1.7, w * 0.42);
    const bough = bloomPart([w * 1.01 - reach * 1.15, 0, w, h * 0.15 + reach * 0.8], 9.3, 2.0, [0, 1, 2, 3, 4].map((i) => [w - (i / 4) * reach, h * 0.15 + reach * 0.2, i * 0.12]));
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
    layers.forEach((l) => {
      if (l.strokes) paintStrokes(l);
      put(ag, l);
      l.c.width = l.c.height = 1;
    });
    layers = [];
    art = ac;
  }

  const put = (g, l) => g.drawImage(l.c, l.x, l.y, l.w, l.h);

  // Cả tranh hiện nhanh qua các mảng mực loang
  function paintArt(t) {
    const p = clamp(t / DRAW);
    if (p >= 1) {
      ctx.drawImage(art, 0, 0, width, height);
      return;
    }
    if (p <= 0) return;
    mctx.clearRect(0, 0, width, height);
    const reach = Math.hypot(width, height) * 0.62;
    [[0.5, 0.55, 0], [0.14, 0.7, 0.05], [0.76, 0.5, 0.08], [0.3, 0.3, 0.14], [0.93, 0.8, 0.16], [0.6, 0.85, 0.2], [0.08, 0.15, 0.24], [0.9, 0.12, 0.26], [0.45, 0.1, 0.3]].forEach(([x, y, delay], i) => {
      const q = clamp((p - delay) / (1 - delay));
      if (q <= 0) return;
      const size = reach * (1 - Math.pow(1 - q, 2));
      wash(mctx, blooms[i % 3], x * width, y * height, size, size, 1, i * 1.7);
    });
    const [tc, tg] = brushed;
    tg.globalCompositeOperation = "copy";
    tg.drawImage(art, 0, 0, width, height);
    tg.globalCompositeOperation = "destination-in";
    tg.drawImage(mask, 0, 0, width, height);
    ctx.drawImage(tc, 0, 0, width, height);
    ctx.globalAlpha = ease(clamp((p - 0.55) / 0.45));
    ctx.drawImage(art, 0, 0, width, height);
    ctx.globalAlpha = 1;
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

  // Làn khói mực xám đen mờ: nhiều cụm khói mềm trôi chậm, đậm nhạt thở theo nhịp
  function makeSmoke() {
    const [c, g] = sheet(256, 128, 1);
    const core = g.createRadialGradient(128, 64, 0, 128, 64, 128);
    core.addColorStop(0, "rgba(58,64,70,.9)");
    core.addColorStop(0.4, "rgba(58,64,70,.4)");
    core.addColorStop(1, "rgba(58,64,70,0)");
    g.setTransform(1, 0, 0, 0.5, 0, 32);
    g.fillStyle = core;
    g.fillRect(0, 0, 256, 256);
    return c;
  }

  function smoke(t, alive) {
    const lanes = [[0.4, 7, 0.075, 0], [0.58, -5, 0.06, 2.6], [0.5, 4, 0.05, 5.1]];
    lanes.forEach(([y, v, a, phase], n) => {
      for (let i = 0; i < 6; i += 1) {
        const w = width * (0.34 + 0.12 * Math.sin(i * 2.1 + n));
        const span = width + w;
        const x = ((((t * v + i * span * 0.17 + n * 90) % span) + span) % span) - w;
        const cy = height * y + Math.sin(t * 0.22 + i * 1.7 + phase) * height * 0.03 + Math.sin(i * 3.1 + n) * height * 0.035;
        const breath = 0.6 + 0.4 * Math.sin(t * 0.3 + i * 1.3 + phase);
        ctx.globalAlpha = a * breath * alive;
        ctx.drawImage(smokeSprite, x, cy - height * 0.07, w, height * 0.14);
      }
    });
    ctx.globalAlpha = 1;
  }

  // ===== Tranh đen trắng sau khi rơi: sương mù dày, vách đá có thác bên trái, tùng cổ hai bên, đảo đá và thuyền nhỏ =====
  function getLightFog() {
    if (!lightFog.length) lightFog = [31, 32, 33].map((k) => makeFog(k, true));
    return lightFog;
  }

  function gray(c) {
    const g = c.getContext("2d");
    const img = g.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
      d[i] = v * 0.97;
      d[i + 1] = v * 0.99;
      d[i + 2] = Math.min(255, v * 1.03);
    }
    g.putImageData(img, 0, 0);
  }

  // Cành tùng vươn từ mép tranh: thân xoắn, nhánh con, tán lá kim sẫm xếp từng tầng
  function pineBranch(g, x0, y0, len, dir, s, droop, sprites) {
    const main = curve([x0, y0], [x0 + dir * len * 0.3, y0 - s * 0.1], [x0 + dir * len * 0.66, y0 + droop * 0.6], [x0 + dir * len, y0 + droop], 30);
    limb(g, main, s * 0.085, 1.2, "rgba(30,26,24,.95)");
    const pads = [];
    [0.3, 0.46, 0.62, 0.78, 0.94].forEach((q, n) => {
      const [bx, by] = main[Math.floor(q * (main.length - 1))];
      const up = n % 2 ? 1 : -1;
      const l = s * rnd(0.22, 0.4) * (1 - q * 0.4);
      const ex = bx + dir * l * rnd(0.6, 1.1);
      const ey = by + up * s * rnd(0.12, 0.32);
      limb(g, curve([bx, by], [bx + dir * l * 0.3, by + up * s * 0.05], [bx + dir * l * 0.7, ey - up * s * 0.04], [ex, ey], 14), s * 0.032, 0.8, "rgba(30,26,24,.92)");
      pads.push([ex, ey - s * 0.02, s * rnd(0.2, 0.3)]);
    });
    pads.push([main[main.length - 1][0], main[main.length - 1][1] - s * 0.04, s * 0.28]);
    pads.forEach(([px, py, half]) => {
      wash(g, sprites[0], px, py + s * 0.01, half * 3.4, half * 1.7, 0.42, rnd(-0.3, 0.3));
      // Cành con mảnh xoắn quanh tán
      for (let k = 0; k < 7; k += 1) {
        const a = rnd(-0.9, 0.5) + (dir < 0 ? Math.PI : 0);
        const l = half * rnd(0.7, 1.6);
        brush(g, curve([px, py + half * 0.2], [px + Math.cos(a) * l * 0.3, py + Math.sin(a) * l * 0.2 + 4], [px + Math.cos(a) * l * 0.7, py + Math.sin(a) * l * 0.5 - 4], [px + Math.cos(a) * l, py + Math.sin(a) * l * 0.55], 9), rnd(0.8, 1.8), rnd(0.5, 0.85), INK);
      }
      needlePad(g, px, py, half, s * 0.1);
      needlePad(g, px - dir * half * 0.35, py + s * 0.035, half * 0.85, s * 0.09);
      needlePad(g, px + dir * half * 0.3, py - s * 0.03, half * 0.7, s * 0.08);
    });
  }

  function composeMono() {
    seed = 41;
    layers = [];
    const w = width;
    const h = height;
    monoTop = Math.min(128, h * 0.18);
    const unit = Math.min(h * 0.22, w * 0.3);
    const lf = getLightFog();
    const ink = makeBloom(INK, 1);
    const [ac, g] = sheet();
    const D = "rgba(26,30,31,";

    const mist = (x, y, mw, mh, a) => {
      g.globalAlpha = a;
      g.drawImage(lf[Math.floor(rnd(0, 3)) % 3], x, y, mw, mh);
      g.globalAlpha = 1;
    };
    const smudge = (x, y, sw, sh, a, rot = rnd(-0.3, 0.3)) => wash(g, ink, x, y, sw, sh, a, rot);
    const ragged = (pts, fill, a) => {
      g.fillStyle = fill;
      g.globalAlpha = a;
      trace(g, pts);
      g.fill();
      g.globalAlpha = 1;
    };

    // Cụm lá tùng: những nét bút ngắn bung xòe, chỗ đặc chỗ thưa
    const foliage = (x, y, r) => {
      smudge(x, y - r * 0.1, r * 2.4, r * 1.2, 0.22);
      const n = Math.round(r * 2.2);
      for (let k = 0; k < n; k += 1) {
        const a = rnd(-Math.PI * 1.05, 0.15);
        const d = r * Math.sqrt(rnd());
        const px = x + Math.cos(a) * d * 1.25;
        const py = y + Math.sin(a) * d * 0.62 + rnd(0, r * 0.18);
        const ang = a + rnd(-0.8, 0.8);
        const len = r * rnd(0.14, 0.38);
        g.strokeStyle = D + rnd(0.3, 0.88) + ")";
        g.lineWidth = rnd(0.8, 2.4);
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len * 0.7);
        g.stroke();
      }
      for (let k = 0; k < n * 0.22; k += 1) {
        const px = x + rnd(-r, r);
        const py = y + rnd(-r * 0.1, r * 0.5);
        g.strokeStyle = D + rnd(0.3, 0.6) + ")";
        g.lineWidth = rnd(0.7, 1.4);
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + rnd(-4, 4), py + rnd(4, r * 0.4));
        g.stroke();
      }
    };

    // Cành xoắn: thân thuôn, rẽ nhánh nhỏ dần, đầu cành có cụm lá
    const twig = (x, y, ang, len, wd, depth, fr) => {
      const pts = [[x, y]];
      let a = ang;
      const seg = Math.max(5, Math.round(len / 9));
      for (let i = 1; i <= seg; i += 1) {
        a += rnd(-0.34, 0.34);
        const [px, py] = pts[i - 1];
        pts.push([px + Math.cos(a) * (len / seg), py + Math.sin(a) * (len / seg)]);
      }
      limb(g, pts, wd, Math.max(0.7, wd * 0.42), D + (depth > 1 ? 0.92 : 0.85) + ")");
      const [ex, ey] = pts[pts.length - 1];
      if (depth > 0) {
        const kids = depth > 1 ? 3 : 2;
        for (let k = 0; k < kids; k += 1) {
          const q = rnd(0.35, 0.95);
          const [bx, by] = pts[Math.floor(q * (pts.length - 1))];
          twig(bx, by, a + rnd(-1.15, 1.15) - (k % 2 ? 0.25 : -0.1), len * rnd(0.36, 0.6), wd * 0.5, depth - 1, fr);
        }
        twig(ex, ey, a + rnd(-0.4, 0.4), len * 0.5, wd * 0.45, depth - 1, fr);
      } else {
        foliage(ex, ey - fr * 0.1, fr * rnd(0.7, 1.15));
      }
    };
    const pine = (x, y, dir, len, wd, fr, depth = 3) => {
      const ang = dir > 0 ? -0.06 : Math.PI + 0.06;
      twig(x, y, ang, len, wd, depth, fr);
    };

    // Trời xám xanh nhạt, mây trắng dày
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#9fb0bc");
    grad.addColorStop(0.25, "#dfe5e8");
    grad.addColorStop(0.5, "#f1f3f3");
    grad.addColorStop(0.75, "#e2eceb");
    grad.addColorStop(1, "#dbe9e6");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    const cor = g.createRadialGradient(w * 0.3, 0, 0, w * 0.3, 0, w * 0.3);
    cor.addColorStop(0, "rgba(130,158,180,.6)");
    cor.addColorStop(1, "rgba(130,158,180,0)");
    g.fillStyle = cor;
    g.fillRect(0, 0, w, h * 0.5);
    for (let i = 0; i < 16; i += 1) mist(rnd(0.25, 0.95) * w - w * 0.2, rnd(0, 0.34) * h, rnd(0.35, 0.7) * w, rnd(0.16, 0.3) * h, rnd(0.5, 0.85));
    for (let i = 0; i < 9; i += 1) smudge(rnd(0.5, 1) * w, rnd(0.05, 0.3) * h, rnd(0.18, 0.34) * w, rnd(0.04, 0.09) * h, 0.05, 0);

    // Núi xa nhiều lớp: đỉnh nhọn, vách đá có nét cứa, chân tan trong sương
    const range = (x0, x1, base, H, peaks, tone, hatch, snow) => {
      const ys = [];
      const xs = [];
      const step = w * 0.012;
      for (let x = x0; x <= x1; x += step) {
        let y = 0;
        peaks.forEach(([px, ph, pw]) => {
          y = Math.max(y, ph * Math.exp(-Math.pow(Math.abs((x - px * w) / (pw * w)), 1.35)));
        });
        y += rnd(-0.03, 0.03) * (y > 0.05 ? 1 : 0.2) + Math.sin(x * 0.05) * 0.02 + Math.sin(x * 0.17) * 0.015;
        const tp = Math.min(1, (x - x0) / ((x1 - x0) * 0.16));
        xs.push(x);
        ys.push(base - Math.max(0, y) * H * tp + (1 - tp) * H * 0.35);
      }
      const top = xs.map((x, i) => [x, ys[i]]);
      g.save();
      trace(g, top.concat([[x1, base + h * 0.3], [x0, base + h * 0.3]]));
      g.clip();
      const gr = g.createLinearGradient(0, base - H, 0, base + H * 0.15);
      gr.addColorStop(0, `rgba(${tone},.95)`);
      gr.addColorStop(0.6, `rgba(${tone},.55)`);
      gr.addColorStop(1, `rgba(${tone},0)`);
      g.fillStyle = gr;
      g.fillRect(x0, base - H - 10, x1 - x0, H * 1.3);
      // Mảng mực sẫm ở sườn tối và nét cứa dọc sườn
      for (let i = 0; i < hatch * 0.18; i += 1) {
        const k = Math.floor(rnd(0, xs.length));
        smudge(xs[k] + rnd(-20, 40), ys[k] + rnd(0, H * 0.55), rnd(40, 120), rnd(30, 110), rnd(0.1, 0.24));
      }
      for (let i = 0; i < hatch; i += 1) {
        const k = Math.floor(rnd(0, xs.length));
        const sx = xs[k] + rnd(-8, 8);
        const sy = ys[k] + rnd(2, H * 0.65);
        const lean = (xs[k] - peaks.reduce((b, p) => (Math.abs(p[0] * w - xs[k]) < Math.abs(b - xs[k]) ? p[0] * w : b), 0)) * 0.0016;
        const l = rnd(10, 46);
        g.strokeStyle = rnd() < 0.22 ? "rgba(236,240,242,.3)" : D + rnd(0.1, 0.34) + ")";
        g.lineWidth = rnd(0.6, 1.8);
        g.beginPath();
        g.moveTo(sx, sy);
        g.quadraticCurveTo(sx + lean * l + rnd(-3, 3), sy + l * 0.5, sx + lean * l * 2 + rnd(-4, 4), sy + l);
        g.stroke();
      }
      if (false) {
        for (let i = 0; i < 10; i += 1) {
          const k = Math.floor(rnd(2, xs.length - 2));
          smudge(xs[k], ys[k] + rnd(4, H * 0.25), rnd(24, 60), rnd(12, 30), 0, 0);
          g.globalAlpha = 0.35;
          g.fillStyle = "#f4f7f8";
          g.beginPath();
          g.ellipse(xs[k], ys[k] + rnd(4, H * 0.22), rnd(10, 28), rnd(4, 11), rnd(-0.4, 0.4), 0, TAU);
          g.fill();
          g.globalAlpha = 1;
        }
      }
      g.restore();
      // Nét bút đậm men theo đường sống núi và vài cây nhỏ trên đỉnh
      g.strokeStyle = D + "0.4)";
      g.lineWidth = 1.2;
      g.beginPath();
      top.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
      for (let i = 0; i < 9; i += 1) {
        const k = Math.floor(rnd(1, xs.length - 1));
        twig(xs[k], ys[k] + 2, -1.57 + rnd(-0.3, 0.3), rnd(8, 16), 1.2, 0, rnd(4, 8));
      }
    };
    // Lớp xa nhất, nhạt
    range(w * 0.38, w + 20, h * 0.54, h * 0.3, [[0.62, 0.55, 0.07], [0.78, 0.9, 0.08], [0.93, 1, 0.07], [1.0, 0.8, 0.05]], "128,140,148", 140, false);
    smudge(w * 0.76, h * 0.36, w * 0.34, h * 0.07, 0.28, -0.05);
    for (let i = 0; i < 3; i += 1) mist(w * rnd(0.4, 0.9), h * rnd(0.34, 0.46), w * rnd(0.4, 0.6), h * rnd(0.1, 0.16), rnd(0.55, 0.8));
    // Lớp giữa, đỉnh nhọn xanh nhạt phủ tuyết
    range(w * 0.45, w * 0.95, h * 0.68, h * 0.26, [[0.55, 0.45, 0.05], [0.62, 0.3, 0.03], [0.72, 1, 0.07], [0.79, 0.5, 0.03], [0.86, 0.6, 0.06]], "92,106,116", 190, true);
    smudge(w * 0.7, h * 0.52, w * 0.3, h * 0.05, 0.2, 0.05);
    for (let i = 0; i < 7; i += 1) mist(w * 0.3 + rnd(0, w * 0.2), h * rnd(0.38, 0.66), w * rnd(0.25, 0.4), h * rnd(0.16, 0.26), rnd(0.7, 0.95));
    for (let i = 0; i < 4; i += 1) mist(w * rnd(0.4, 1.0) - w * 0.2, h * rnd(0.42, 0.62), w * rnd(0.4, 0.7), h * rnd(0.14, 0.24), rnd(0.55, 0.85));
    // Lớp gần: sườn núi sẫm thấp ở chân phải
    range(w * 0.78, w + 20, h * 0.8, h * 0.2, [[0.9, 0.8, 0.06], [1.0, 1, 0.07]], "58,66,72", 160, false);
    for (let i = 0; i < 3; i += 1) mist(w * rnd(0.55, 1.0) - w * 0.2, h * rnd(0.66, 0.8), w * rnd(0.4, 0.6), h * rnd(0.12, 0.2), rnd(0.55, 0.8));

    // Đảo đá nhỏ có cây tùng, bóng đổ xuống nước
    const ix = w * 0.62;
    const iy = h * 0.745;
    const isl = jag([[ix - w * 0.1, iy + h * 0.05], [ix - w * 0.06, iy + h * 0.005], [ix - w * 0.02, iy - h * 0.035], [ix + w * 0.01, iy - h * 0.045], [ix + w * 0.05, iy - h * 0.01], [ix + w * 0.1, iy + h * 0.03], [ix + w * 0.12, iy + h * 0.055]], 4, 0.06);
    g.save();
    trace(g, isl);
    g.clip();
    const ig = g.createLinearGradient(0, iy - h * 0.05, 0, iy + h * 0.06);
    ig.addColorStop(0, "rgba(30,34,38,1)");
    ig.addColorStop(1, "rgba(96,106,110,.6)");
    g.fillStyle = ig;
    g.fillRect(ix - w * 0.12, iy - h * 0.06, w * 0.26, h * 0.13);
    for (let i = 0; i < 40; i += 1) {
      const sx = ix + rnd(-w * 0.09, w * 0.1);
      const sy = iy + rnd(-h * 0.04, h * 0.04);
      g.strokeStyle = rnd() < 0.3 ? "rgba(220,226,228,.25)" : D + "0.3)";
      g.lineWidth = rnd(0.6, 1.4);
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + rnd(8, 30), sy + rnd(-4, 6));
      g.stroke();
    }
    g.restore();
    twig(ix + w * 0.005, iy - h * 0.04, -1.5, unit * 0.2, 2.4, 1, unit * 0.1);
    smudge(ix + w * 0.01, iy + h * 0.07, w * 0.2, h * 0.025, 0.14, 0);
    for (let i = 0; i < 4; i += 1) mist(w * rnd(0.3, 0.85), h * rnd(0.7, 0.84), w * rnd(0.4, 0.7), h * rnd(0.12, 0.2), rnd(0.3, 0.5));

    // Vách đá phía sau (nhạt, có rừng cây trên đỉnh) và vách sẫm phía trước
    const [cc, cg] = sheet();
    const rockFill = (pts, c0, c1, c2, x0, x1, strokes) => {
      cg.save();
      trace(cg, pts);
      cg.clip();
      const gr = cg.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, c0);
      gr.addColorStop(0.55, c1);
      gr.addColorStop(1, c2);
      cg.fillStyle = gr;
      cg.fillRect(0, 0, w * 0.5, h);
      for (let i = 0; i < 18; i += 1) wash(cg, ink, rnd(x0, x1), rnd(0, h * 0.78), rnd(60, 200), rnd(60, 220), rnd(0.08, 0.22));
      for (let i = 0; i < strokes; i += 1) {
        const sx = rnd(x0, x1);
        const sy = rnd(-10, h * 0.76);
        const pts2 = [];
        let px = sx;
        let py = sy;
        const sl = rnd(30, 150);
        for (let k = 0; k < 6; k += 1) {
          px += rnd(-5, 7);
          py += sl / 6;
          pts2.push([px, py]);
        }
        cg.strokeStyle = rnd() < 0.28 ? `rgba(232,236,238,${rnd(0.08, 0.24)})` : `rgba(12,16,18,${rnd(0.14, 0.45)})`;
        cg.lineWidth = rnd(0.6, 2.4);
        cg.beginPath();
        cg.moveTo(sx, sy);
        pts2.forEach(([a, b]) => cg.lineTo(a, b));
        cg.stroke();
      }
      // Thớ đá ngang xếp tầng và vài mảng sáng nơi ánh sáng chiếu vào
      for (let i = 0; i < strokes * 0.3; i += 1) {
        const sx = rnd(x0, x1);
        const sy = rnd(0, h * 0.78);
        cg.strokeStyle = rnd() < 0.4 ? `rgba(228,233,235,${rnd(0.06, 0.18)})` : `rgba(10,14,16,${rnd(0.1, 0.3)})`;
        cg.lineWidth = rnd(0.6, 1.6);
        cg.beginPath();
        cg.moveTo(sx, sy);
        cg.lineTo(sx + rnd(14, 60), sy + rnd(-4, 8));
        cg.stroke();
      }
      cg.restore();
    };
    const backEdge = jag([[w * 0.16, -6], [w * 0.2, h * 0.025], [w * 0.27, h * 0.045], [w * 0.325, h * 0.07], [w * 0.36, h * 0.105], [w * 0.365, h * 0.17], [w * 0.345, h * 0.3], [w * 0.36, h * 0.48], [w * 0.355, h * 0.66], [w * 0.375, h * 0.73], [w * 0.35, h * 0.775], [w * 0.15, h * 0.78]], 4, 0.04);
    rockFill(backEdge, "#4a5154", "#8f989b", "#c7cdcf", w * 0.15, w * 0.37, 220);
    const frontEdge = jag([[-12, -12], [w * 0.17, -12], [w * 0.2, h * 0.05], [w * 0.225, h * 0.17], [w * 0.245, h * 0.3], [w * 0.255, h * 0.4], [w * 0.275, h * 0.55], [w * 0.255, h * 0.67], [w * 0.285, h * 0.74], [w * 0.22, h * 0.775], [w * 0.1, h * 0.77], [-12, h * 0.78]], 4, 0.05);
    rockFill(frontEdge, "#1e2325", "#3b4245", "#7d868a", 0, w * 0.26, 320);
    cg.globalCompositeOperation = "destination-out";
    const melt = cg.createLinearGradient(0, h * 0.6, 0, h * 0.78);
    melt.addColorStop(0, "rgba(0,0,0,0)");
    melt.addColorStop(1, "rgba(0,0,0,.28)");
    cg.fillStyle = melt;
    cg.fillRect(0, h * 0.6, w * 0.5, h * 0.22);
    cg.globalCompositeOperation = "source-over";
    // Bóng vách phản chiếu xuống mặt hồ
    const wl = h * 0.775;
    g.save();
    g.beginPath();
    g.rect(0, wl, w * 0.5, h - wl);
    g.clip();
    g.globalAlpha = 0.3;
    g.translate(0, 2 * wl);
    g.scale(1, -1);
    g.drawImage(cc, 0, 0, w, h);
    g.restore();
    g.drawImage(cc, 0, 0, w, h);
    // Tùng nhỏ bám trên các gờ đá của vách
    twig(w * 0.2, h * 0.31, -0.5, unit * 0.2, 2.6, 2, unit * 0.09);
    twig(w * 0.265, h * 0.43, -2.5, unit * 0.18, 2.2, 2, unit * 0.08);
    twig(w * 0.12, h * 0.52, -0.6, unit * 0.2, 2.4, 2, unit * 0.09);
    twig(w * 0.28, h * 0.58, -2.4, unit * 0.15, 2, 1, unit * 0.07);
    // Rừng cây trên đỉnh vách
    for (let i = 0; i < 9; i += 1) foliage(w * rnd(0.27, 0.355), h * rnd(0.055, 0.1), unit * rnd(0.12, 0.22));
    twig(w * 0.345, h * 0.1, -2.2, unit * 0.3, 3, 2, unit * 0.1);
    twig(w * 0.33, h * 0.08, -1.2, unit * 0.22, 2.4, 1, unit * 0.09);
    for (let i = 0; i < 6; i += 1) mist(rnd(-0.1, 0.25) * w, h * (0.2 + i * 0.07), w * rnd(0.3, 0.5), h * rnd(0.1, 0.16), rnd(0.12, 0.3));

    // Thác nước đổ ra từ khe nứt trên đỉnh vách: có hẻm sẫm, bậc đá, bọt trắng và hơi nước
    const fx = w * 0.322;
    const ftop = h * 0.092;
    const fbot = h * 0.76;
    const fw = Math.max(6, w * 0.0105);
    const fy = (q) => ftop + (fbot - ftop) * q;
    // Hẻm sẫm hai bên dòng nước
    g.save();
    const gorge = g.createLinearGradient(0, ftop - 8, 0, fy(0.85));
    gorge.addColorStop(0, "rgba(14,18,20,.78)");
    gorge.addColorStop(0.6, "rgba(30,36,38,.4)");
    gorge.addColorStop(1, "rgba(30,36,38,0)");
    g.fillStyle = gorge;
    g.filter = "blur(5px)";
    trace(g, jag([[fx - fw * 2.2, ftop - 10], [fx + fw * 2.2, ftop - 10], [fx + fw * 2.9, fy(0.3)], [fx + fw * 2.4, fy(0.55)], [fx + fw * 3.4, fy(0.85)], [fx - fw * 3.2, fy(0.85)], [fx - fw * 2.2, fy(0.5)], [fx - fw * 2.8, fy(0.3)]], 3, 0.1));
    g.fill();
    g.filter = "none";
    g.restore();
    // Mép đá nhô ra ở miệng thác
    [[-1, 0], [1, 0.012]].forEach(([d, o]) => {
      g.fillStyle = "rgba(18,22,24,.9)";
      trace(g, [[fx + d * fw * 0.55, ftop - 6], [fx + d * fw * 2.8, ftop - 9], [fx + d * fw * 3.2, ftop + 8 + o * h], [fx + d * fw * 1.4, ftop + 5]]);
      g.fill();
    });
    // Dòng nước: nhiều sợi trắng, rộng dần khi rơi, xen vệt tối của đá phía sau
    g.save();
    g.shadowColor = "rgba(255,255,255,.8)";
    g.shadowBlur = 10;
    for (let k = 0; k < 7; k += 1) {
      const off = (k / 6 - 0.5) * fw * 1.4;
      const pts = [];
      for (let i = 0; i <= 24; i += 1) {
        const q = i / 24;
        pts.push([fx + off * (1 + q * 0.9) + Math.sin(q * 9 + k * 2.1) * fw * 0.08 * (1 + q), fy(q)]);
      }
      const sg = g.createLinearGradient(0, ftop, 0, fbot);
      sg.addColorStop(0, `rgba(255,255,255,${0.9 - Math.abs(k - 3) * 0.04})`);
      sg.addColorStop(0.75, "rgba(246,250,250,.7)");
      sg.addColorStop(1, "rgba(246,250,250,0)");
      g.strokeStyle = sg;
      g.lineWidth = fw * rnd(0.18, 0.3) * (k === 3 ? 1.6 : 1);
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    }
    g.restore();
    for (let i = 0; i < 9; i += 1) {
      const q = rnd(0.04, 0.8);
      g.strokeStyle = `rgba(40,46,50,${rnd(0.18, 0.4)})`;
      g.lineWidth = rnd(0.8, 1.6);
      g.beginPath();
      const px = fx + rnd(-fw * 0.9, fw * 0.9);
      g.moveTo(px, fy(q));
      g.lineTo(px + rnd(-1, 1), fy(q) + rnd(14, 46));
      g.stroke();
    }
    // Bậc đá chặn dòng, bọt trắng tung lên
    [0.3, 0.5, 0.68].forEach((q) => {
      const y = fy(q);
      g.fillStyle = "rgba(30,36,38,.55)";
      trace(g, [[fx - fw * 2.6, y + 3], [fx - fw * 0.9, y - 2], [fx - fw * 0.3, y + 4], [fx - fw * 1.6, y + 9]]);
      g.fill();
      for (let i = 0; i < 5; i += 1) mist(fx - fw * 2.4 + rnd(0, fw * 4), y - 10, fw * rnd(2, 4), 26, rnd(0.4, 0.7));
    });
    // Làn hơi nước bốc lên ở chân thác
    for (let i = 0; i < 6; i += 1) mist(fx - w * 0.09 + rnd(-30, 30), fy(rnd(0.75, 0.98)) - 30, w * rnd(0.12, 0.2), h * rnd(0.1, 0.16), rnd(0.6, 0.9));
    const Y = (y) => monoTop + (y * (h - monoTop)) / h;
    monoFall = { x: fx, top: Y(ftop), bottom: Y(fbot), w: fw };

    // Biển sương trắng phủ chân vách và mặt hồ, mặt nước ngả lục nhạt
    for (let i = 0; i < 30; i += 1) mist(rnd(-0.3, 0.9) * w, h * (0.56 + (i % 8) * 0.06) + rnd(-14, 14), rnd(0.5, 1.0) * w, rnd(0.18, 0.32) * h, 0.3 + 0.3 * ((i % 4) / 3));
    const wat = g.createLinearGradient(0, h * 0.78, 0, h);
    wat.addColorStop(0, "rgba(214,234,230,0)");
    wat.addColorStop(1, "rgba(206,230,226,.55)");
    g.fillStyle = wat;
    g.fillRect(0, h * 0.78, w, h * 0.22);

    // Bóng núi và đảo đá phản chiếu xuống mặt hồ phía phải
    const rax = h * 0.79;
    const [sc, sg] = sheet();
    sg.drawImage(ac, 0, 0, w, h);
    g.save();
    g.beginPath();
    g.rect(w * 0.38, rax, w * 0.62, h - rax);
    g.clip();
    g.filter = "blur(2.5px)";
    g.globalAlpha = 0.5;
    g.translate(0, 2 * rax);
    g.scale(1, -1);
    g.drawImage(sc, 0, 0, w, h);
    g.restore();
    const rf = g.createLinearGradient(0, rax, 0, rax + h * 0.16);
    rf.addColorStop(0, "rgba(222,236,234,.05)");
    rf.addColorStop(1, "rgba(222,236,234,.92)");
    g.fillStyle = rf;
    g.fillRect(w * 0.38, rax, w * 0.62, h * 0.16);
    for (let i = 0; i < 26; i += 1) {
      const ly = rax + rnd(2, h * 0.13);
      const lx = rnd(0.4, 0.95) * w;
      g.strokeStyle = `rgba(244,249,249,${rnd(0.4, 0.8)})`;
      g.lineWidth = rnd(0.9, 2.2);
      g.beginPath();
      g.moveTo(lx, ly);
      g.lineTo(lx + rnd(30, 120), ly);
      g.stroke();
    }

    // Chân vách: đá tảng sẫm chạm mặt nước, gợn sóng và làn sương mỏng
    const [rc, rg] = sheet();
    [[0.31, 0.775, 0.34, 0.17], [0.24, 0.79, 0.4, 0.2], [0.12, 0.8, 0.5, 0.22], [0.355, 0.8, 0.22, 0.12], [0.03, 0.8, 0.5, 0.2]].forEach(([x, y, a, b]) => boulder(rg, w * x, h * y, unit * a, unit * b));
    // Bóng đá dưới nước: lật ngược, nhòe, mờ dần theo độ sâu và vỡ thành vệt sóng
    const axis = h * 0.795;
    g.save();
    g.beginPath();
    g.rect(0, axis, w * 0.55, h - axis);
    g.clip();
    g.filter = "blur(3px)";
    g.globalAlpha = 0.55;
    g.translate(0, 2 * axis);
    g.scale(1, -1);
    g.drawImage(rc, 0, 0, w, h);
    g.restore();
    const fade = g.createLinearGradient(0, axis, 0, axis + h * 0.1);
    fade.addColorStop(0, "rgba(222,236,234,0)");
    fade.addColorStop(1, "rgba(222,236,234,.75)");
    g.fillStyle = fade;
    g.fillRect(0, axis, w * 0.55, h * 0.1);
    for (let i = 0; i < 14; i += 1) {
      g.strokeStyle = "rgba(240,246,246,.7)";
      g.lineWidth = rnd(1, 2.2);
      g.beginPath();
      const ly = axis + rnd(3, h * 0.07);
      const lx = rnd(0.03, 0.4) * w;
      g.moveTo(lx, ly);
      g.lineTo(lx + rnd(30, 110), ly);
      g.stroke();
    }
    g.drawImage(rc, 0, 0, w, h);
    for (let i = 0; i < 46; i += 1) {
      const rx = rnd(0.02, 0.52) * w;
      const ry = wl + rnd(2, h * 0.2);
      g.strokeStyle = `rgba(255,255,255,${rnd(0.25, 0.6)})`;
      g.lineWidth = rnd(0.8, 1.6);
      g.beginPath();
      g.moveTo(rx, ry);
      g.lineTo(rx + rnd(20, 90), ry + rnd(-1, 1));
      g.stroke();
      g.strokeStyle = `rgba(80,96,100,${rnd(0.05, 0.14)})`;
      g.beginPath();
      g.moveTo(rx + 6, ry + 2);
      g.lineTo(rx + rnd(30, 80), ry + 2);
      g.stroke();
    }
    for (let i = 0; i < 4; i += 1) mist(rnd(-0.05, 0.3) * w, wl - h * 0.06, w * rnd(0.25, 0.4), h * 0.12, rnd(0.45, 0.7));

    // Tiền cảnh: tùng cổ vươn từ hai bên, ghềnh đá sẫm góc phải
    pine(-30, h * 0.66, 1, w * 0.27, unit * 0.09, unit * 0.2, 3);
    pine(-30, h * 0.4, 1, w * 0.12, unit * 0.06, unit * 0.17, 2);
    pine(-30, h * 0.9, 1, w * 0.1, unit * 0.04, unit * 0.12, 2);
    pine(w + 30, h * 0.1, -1, w * 0.16, unit * 0.07, unit * 0.18, 3);
    pine(w + 30, h * 0.74, -1, w * 0.1, unit * 0.05, unit * 0.15, 2);
    const rocks = [[0.92, 1.03, 1.3, 0.8], [0.76, 1.05, 0.9, 0.42], [0.99, 0.9, 0.7, 0.85]];
    rocks.forEach(([x, y, a, b]) => boulder(g, w * x, h * y, unit * a, unit * b));
    for (let i = 0; i < 4; i += 1) mist(w * rnd(0.6, 1.0) - w * 0.2, h * rnd(0.84, 1.0), w * 0.5, h * 0.16, rnd(0.3, 0.5));

    // Nén cả bố cục xuống dưới menu và dải thông báo
    const [fc, fz] = sheet();
    fz.drawImage(ac, 0, 0, ac.width, Math.max(2, ac.height * 0.01), 0, 0, w, monoTop + 2);
    fz.drawImage(ac, 0, 0, ac.width, ac.height, 0, monoTop, w, h - monoTop);
    gray(fc);
    monoArt = fc;
  }

  function setMode(m) {
    if (m === "mono" && !monoArt) composeMono();
    mode = m;
  }

  function sceneMono(t) {
    ctx.drawImage(monoArt, 0, 0, width, height);
    const alive = ease(clamp(t / 1.5));

    // Sương trôi chậm qua mặt hồ và chân núi
    [[0.56, 6, 0.4, 0], [0.7, -4, 0.45, 1], [0.84, 5, 0.4, 2]].forEach(([y, v, a, k], i) => {
      const bw = width * 0.9;
      const span = width + bw;
      const x = ((((t * v + i * span * 0.37) % span) + span) % span) - bw;
      ctx.globalAlpha = a * alive;
      ctx.drawImage(lightFog[k % 3], x, height * y - height * 0.12, bw, height * 0.26);
    });

    // Nước chảy trên thác
    if (monoFall) {
      const { x, top, bottom, w } = monoFall;
      ctx.globalAlpha = alive;
      ctx.lineCap = "round";
      for (let i = 0; i < 16; i += 1) {
        const p = (t * 0.45 + i * 0.0625) % 1;
        const y = top + p * (bottom - top);
        ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - p)})`;
        ctx.lineWidth = 1 + (i % 3) * 0.5;
        ctx.beginPath();
        ctx.moveTo(x + Math.sin(i * 5) * w * 0.35, y);
        ctx.lineTo(x + Math.sin(i * 5) * w * 0.35, y + 12 + p * 22);
        ctx.stroke();
      }
    }

    ctx.globalAlpha = 1;
  }

  function scene(t) {
    if (mode === "mono" && monoArt) {
      sceneMono(t);
      return;
    }
    ctx.drawImage(paper, 0, 0, width, height);

    // Vầng nhật nhạt có quầng
    const rise = ease(clamp((t - 0.8) / 2.5));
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

    const alive = ease(clamp((t - 1.4) / 2));
    smoke(t, alive);

    // Mây mù lững lờ
    [[0.63, 10, 0.5], [0.72, -7, 0.55], [0.8, 5, 0.45], [0.48, -4, 0.3]].forEach(([y, v, a], i) => {
      const w = width * 0.8;
      const span = width + w;
      const x = ((((t * v + i * span * 0.29) % span) + span) % span) - w;
      ctx.globalAlpha = a * alive;
      ctx.drawImage(mist, x, height * y - height * 0.055, w, height * 0.11);
    });

    // Nước chảy theo các bậc trong khe và bọt dưới chân
    ctx.globalAlpha = alive;
    ctx.lineWidth = 1.3;
    const { path, k } = fall;
    const head = path[0][1];
    const foot = path[path.length - 1][1];
    const at = (y) => {
      let j = 0;
      while (j < path.length - 2 && path[j + 1][1] < y) j += 1;
      const [ax, ay, ah] = path[j];
      const [bx, by, bh] = path[j + 1];
      const q = clamp((y - ay) / (by - ay));
      return [ax + (bx - ax) * q, ah + (bh - ah) * q];
    };
    for (let i = 0; i < 34; i += 1) {
      const p = (t * 0.38 + i * 0.137) % 1;
      const y = head + p * (foot - head);
      const y2 = Math.min(y + (8 + p * 14) * k, foot);
      const q = Math.sin(i * 7.3) * 0.75;
      const [x1, h1] = at(y);
      const [x2, h2] = at(y2);
      ctx.strokeStyle = i % 3 ? "rgba(84,130,146,.42)" : "rgba(255,255,250,.9)";
      ctx.beginPath();
      ctx.moveTo(x1 + q * h1, y);
      ctx.lineTo(x2 + q * h2, y2);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.55 * alive;
    ctx.drawImage(mist, path[path.length - 1][0] - 70 * k, foot - 14 + Math.sin(t * 2) * 2, 140 * k, 26);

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
    const R = Math.hypot(width, height) * (panelMode ? 0.55 : 1);
    // [x, y, lúc rơi, cỡ chấm, cỡ loang cuối]
    const spots = [
      [0.5, 0.46, 0.15, 74, 1.0], [0.3, 0.33, 0.65, 52, 0.75], [0.69, 0.6, 1.05, 60, 0.8], [0.64, 0.25, 1.4, 38, 0.6],
      [0.33, 0.7, 1.65, 46, 0.7], [0.83, 0.4, 1.85, 30, 0.65], [0.15, 0.53, 2.0, 34, 0.65], [0.52, 0.82, 2.15, 28, 0.7],
      [0.12, 0.14, 2.3, 24, 0.7], [0.89, 0.86, 2.4, 40, 0.7], [0.9, 0.11, 2.5, 26, 0.7], [0.08, 0.9, 2.6, 30, 0.7], [0.46, 0.08, 2.7, 22, 0.65]
    ];
    drops = spots.map(([x, y, at, dot, size], i) => ({ x: (panelMode ? 0.2 + x * 0.6 : x) * width, y: (panelMode ? 0.24 + y * 0.56 : y) * height, at, dot: dot * (panelMode ? 0.75 : 1), size: size * R, turn: i * 1.9, sprite: blooms[i % 3], halo: blooms[3 + (i % 2)] }));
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
    if (t < splashLen) {
      drawSplash(t * (panelMode ? PANEL_SPEED : 1));
    }
    // Cuối hiệu ứng: lớp mực mờ tan dần để lại nền giấy, rồi tranh mới loang hiện
    if (splashLen > 0 && t >= splashLen - 0.3 && !ending && !splash.hidden) {
      ending = true;
      splash.style.transition = "opacity 1.1s ease";
      splash.style.opacity = "0";
      fogTimer = setTimeout(() => {
        splash.hidden = true;
        navFade(false);
        window.dispatchEvent(new Event("ink-ready"));
      }, 1150);
    }
    if (t < splashLen - 0.6) ctx.drawImage(paper, 0, 0, width, height);
    // Gần cuối hiệu ứng giọt mực, menu hiện lại ngay trên lớp mực (không bị che)
    if (t >= splashLen - 2.2 && document.body.classList.contains("ink-hide-nav")) document.body.classList.remove("ink-hide-nav");
    if (t >= splashLen - 0.6) scene(Math.max(0, (now - start) / 1000));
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
    monoArt = null;
    if (mode === "mono") composeMono();
  }

  // Giọt mực toàn màn hình chỉ chạy lần đầu vào web; những lần sau chỉ loang tranh ngay trong trang
  function firstVisit() {
    try {
      if (sessionStorage.getItem(SEEN) === "1") return false;
      sessionStorage.setItem(SEEN, "1");
    } catch (e) {
      // không lưu được thì coi như lần đầu
    }
    return true;
  }

  // Sương mù mực: mây khói nhiều lớp, mép tan mềm, cuộn dâng từ dưới lên rồi phủ đen kín trang
  const FOG = 2.1;
  let fogTimer = 0;
  let fogSprites = [];
  let covered = false;
  let busy = false;

  function makeFog(key, light) {
    const w = 384;
    const h = 224;
    const [c, g] = sheet(w, h, 1);
    const hash = (x, y) => {
      const v = Math.sin(x * 127.1 + y * 311.7 + key * 91.3) * 43758.5453;
      return v - Math.floor(v);
    };
    const noise = (x, y) => {
      const i = Math.floor(x);
      const j = Math.floor(y);
      const u = ease(x - i);
      const v = ease(y - j);
      return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
    };
    const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2, y * 2) * 0.25 + noise(x * 4, y * 4) * 0.125 + noise(x * 8, y * 8) * 0.0625;
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        // Uốn miền nhiễu để khói cuộn xoáy tự nhiên
        const wx = x / 70 + (fbm(x / 90 + 5, y / 90) - 0.5) * 1.6;
        const wy = y / 70 + (fbm(x / 90, y / 90 + 9) - 0.5) * 1.6;
        const d = Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2));
        const dens = fbm(wx + key * 3, wy) * 1.25 - d * 0.95 + 0.34;
        const a = Math.pow(clamp(dens * 1.6), 1.5) * clamp((1 - d) * 3);
        const shade = light ? 206 + fbm(wx * 1.7, wy * 1.7 + 4) * 46 : 34 + fbm(wx * 1.7, wy * 1.7 + 4) * 48;
        const k = (y * w + x) * 4;
        img.data[k] = shade;
        img.data[k + 1] = shade + 5;
        img.data[k + 2] = shade + 10;
        img.data[k + 3] = 255 * a * (light ? 0.72 : 0.8);
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  function prepSplash() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    splash.width = Math.round(width * dpr);
    splash.height = Math.round(height * dpr);
    splash.hidden = false;
    splash.style.transition = "none";
    splash.style.opacity = "1";
    splash.style.clipPath = "none";
  }

  function drawFog(p) {
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.globalCompositeOperation = "source-over";
    sctx.clearRect(0, 0, width, height);
    const base = Math.max(width, height);
    for (let i = 0; i < 26; i += 1) {
      // Tám cụm đầu bám hai mép trái/phải, các cụm còn lại rải khắp trang
      const edge = i < 8;
      const fx = edge ? (i % 2 ? 1.02 : -0.02) : ((i * 0.381 + 0.07) % 1) * 1.1 - 0.05;
      const fy = edge ? (i * 0.37 + 0.15) % 1 : (i * 0.619 + 0.13) % 1;
      // Sương tỏa từ cả hai bên vào giữa: càng gần mép càng hiện sớm
      const near = Math.abs(fx - 0.5) * 2;
      const q = clamp((p - (1 - Math.min(1, near)) * 0.42 - (i % 5) * 0.025) / 0.5);
      if (q <= 0) continue;
      const e = ease(q);
      const size = base * (0.5 + 0.55 * e) * (0.85 + (i % 4) * 0.12) * (edge ? 1.15 : 1);
      const x = fx * width + (0.5 - fx) * width * 0.16 * e + Math.sin(p * 1.7 + i * 1.3) * 26;
      const y = fy * height - e * height * 0.03 + Math.cos(p * 1.3 + i) * 14;
      sctx.globalAlpha = Math.min(1, e * 1.05);
      sctx.save();
      sctx.translate(x, y);
      sctx.rotate(Math.sin(i * 2.3) * 0.25 + p * (i % 2 ? 0.08 : -0.08));
      sctx.drawImage(fogSprites[i % 3], -size / 2, -size * 0.3, size, size * 0.6);
      sctx.restore();
    }
    sctx.globalAlpha = Math.pow(clamp((p - 0.55) / 0.45), 1.7);
    sctx.fillStyle = "#050507";
    sctx.fillRect(0, 0, width, height);
    sctx.globalAlpha = 1;
  }

  // Thanh menu nổi trên lớp sương, mờ dần rồi ẩn khi chuyển trang, hiện lại khi vào hẳn trang mới
  function navFade(hide) {
    document.body.classList.toggle("ink-fog", hide);
    document.body.classList.toggle("ink-hide-nav", hide);
  }

  function runFog(done) {
    navFade(true);
    if (!fogSprites.length) fogSprites = [1, 2, 3].map(makeFog);
    prepSplash();
    cancelAnimationFrame(raf);
    clearTimeout(fogTimer);
    const t0 = performance.now();
    const fogFrame = (now) => {
      const p = clamp((now - t0) / (FOG * 1000));
      drawFog(p);
      if (p < 1) raf = requestAnimationFrame(fogFrame);
      else done();
    };
    raf = requestAnimationFrame(fogFrame);
  }

  // Bấm sang Tài liệu: sương phủ đen ngay trên trang đang xem, xong mới chuyển trang
  function onNavClick(event) {
    const link = event.target.closest && event.target.closest(`a[href="#${PAGE}"]`);
    if (!link || window.location.hash === `#${PAGE}`) return;
    event.preventDefault();
    if (busy) return;
    busy = true;
    runFog(() => {
      covered = true;
      busy = false;
      window.location.hash = PAGE;
    });
  }

  function open() {
    // Giọt mực luôn toàn màn hình (đổi FULL_EVERY_TIME thành false để các lần sau chạy bản khung nhỏ)
    const full = FULL_EVERY_TIME || firstVisit();
    panelMode = !full;
    ending = false;
    document.body.classList.add("ink-mode");
    document.body.classList.toggle("ink-quick", !full);
    canvas.hidden = true;
    if (covered) {
      covered = false;
      fogTimer = setTimeout(() => build(full), 30);
      return;
    }
    // Vào thẳng bằng đường dẫn hoặc nút quay lại: sương phủ rồi mới dựng tranh
    runFog(() => {
      fogTimer = setTimeout(() => build(full), 30);
    });
  }

  function build(full) {
    if (!smokeSprite) smokeSprite = makeSmoke();
    if (!blooms.length) {
      blooms = [5, 6, 7].map((k) => makeDrop("255,255,255", k)).concat([8, 9].map((k) => makeDrop("120,138,152", k)));
    }
    resize();
    prepareDrops();
    canvas.hidden = false;
    ctx.clearRect(0, 0, width, height);
    splashLen = full ? SPLASH : SPLASH / PANEL_SPEED;
    intro = performance.now();
    start = intro + (splashLen + 0.3) * 1000;
    if (!full) {
      // Các lần sau: màn đen thu lại thành khung giữa trang, giọt mực rơi trong khung
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.fillStyle = "#050507";
      sctx.fillRect(0, 0, splash.width, splash.height);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        splash.style.transition = "clip-path 0.9s cubic-bezier(.45,0,.2,1)";
        splash.style.clipPath = PANEL_CLIP;
      }));
    }
    raf = requestAnimationFrame(frame);
  }

  function close() {
    document.body.classList.remove("ink-mode", "ink-quick");
    mode = "color";
    monoArt = null;
    window.dispatchEvent(new Event("ink-closed"));
    canvas.hidden = true;
    splash.hidden = true;
    cancelAnimationFrame(raf);
    clearTimeout(fogTimer);
    covered = busy = false;
    navFade(false);
    splash.style.opacity = "1";
    splash.style.clipPath = "none";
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
    if (App.sonVanKy) App.sonVanKy.mount(page);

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

    document.addEventListener("click", onNavClick, true);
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

  App.ink = { init, lightFog: getLightFog, setMode };
})(window.App = window.App || {});
