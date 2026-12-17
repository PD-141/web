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
  let flat = null;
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

  function layer(from, time) {
    const [c, g] = sheet();
    layers.push({ c, from, time });
    return g;
  }

  // Một dãy núi gồm nhiều đỉnh: [vị trí, độ cao, độ rộng]
  function range(peaks, base, color, tone, from, sprites) {
    const spread = Math.min(Math.max(900 / width, 1), 2);
    const bumps = Array.from({ length: 128 }, () => rnd(-1, 1));
    const noise = (x, s) => {
      const p = x / s;
      const i = Math.floor(p);
      const f = ease(p - i);
      return bumps[i & 127] * (1 - f) + bumps[(i + 1) & 127] * f;
    };
    const pts = [];
    for (let x = -6; x <= width + 6; x += 3) {
      let h = 0;
      peaks.forEach(([px, ph, pw]) => {
        const d = Math.abs(x / width - px) / (pw * spread);
        h = Math.max(h, ph * Math.exp(-Math.pow(d, 2.2)));
      });
      const rough = clamp(h * 8);
      pts.push([x, base - h * height + (noise(x, 71) * 15 + noise(x + 333, 23) * 8 + noise(x + 999, 7) * 2.5) * rough]);
    }
    const floor = base + height * 0.05;

    const fill = layer(from + 0.6, 2.4);
    fill.save();
    fill.beginPath();
    fill.moveTo(-6, floor);
    pts.forEach(([x, y]) => fill.lineTo(x, y));
    fill.lineTo(width + 6, floor);
    fill.clip();
    const top = Math.min(...pts.map((p) => p[1]));
    const body = fill.createLinearGradient(0, top, 0, floor);
    body.addColorStop(0, rgba(color, tone * 0.95));
    body.addColorStop(0.55, rgba(color, tone * 0.45));
    body.addColorStop(1, rgba(color, 0));
    fill.fillStyle = body;
    fill.fillRect(0, 0, width, height);
    // Mảng đậm nhạt loang trong lòng núi
    pts.forEach(([x, y], i) => {
      if (i % 9) return;
      const s = rnd(30, 110);
      wash(fill, sprites[i % 2], x, y + rnd(0, s * 0.5), s * 0.8, s, tone * rnd(0.15, 0.55));
      if (rnd() < 0.3) wash(fill, sprites[2], x, y + rnd(30, 110), rnd(20, 50), rnd(50, 130), rnd(0.2, 0.55), 0);
    });
    // Vân đá "thuân pháp" chảy theo sườn
    pts.forEach(([x, y], i) => {
      if (i % 5 || i < 3 || i > pts.length - 4) return;
      const lean = pts[i + 3][1] > pts[i - 3][1] ? 1 : -1;
      const len = rnd(14, 60);
      const sx = x + rnd(-8, 8);
      const sy = y + rnd(8, 60);
      brush(fill, curve([sx, sy], [sx + lean * len * 0.2, sy + len * 0.35], [sx + lean * len * 0.25, sy + len * 0.7], [sx + lean * len * 0.5, sy + len], 14), rnd(1, 3), tone * 0.4, color);
    });
    fill.restore();

    const line = layer(from, 2.2);
    line.shadowColor = rgba(color, tone);
    line.shadowBlur = 7;
    // Chỉ kẻ sống núi ở phần cao, chân núi để tan vào sương
    let run = [];
    pts.concat([[0, floor]]).forEach(([x, y]) => {
      if (y < base - height * 0.055) run.push([x, y]);
      else {
        if (run.length > 4) brush(line, run, 2.4, Math.min(tone * 0.85, 0.66), color);
        run = [];
      }
    });
    line.shadowBlur = 0;
    // Chấm rêu và cây nhỏ trên sống núi
    pts.forEach(([x, y], i) => {
      if (y > base - height * 0.04 || rnd() > 0.07) return;
      for (let k = 0; k < 9; k += 1) {
        line.fillStyle = rgba(INK, tone * rnd(0.35, 0.9));
        line.beginPath();
        line.ellipse(x + rnd(-9, 9), y + rnd(-5, 6), rnd(1, 3.4), rnd(0.7, 1.8), 0, 0, TAU);
        line.fill();
      }
    });
    return pts;
  }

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

  function compose() {
    seed = 11;
    layers = [];
    flat = null;
    const w = width;
    const h = height;
    const sprites = [makeBloom(INK, 1), makeBloom(BLUE, 2), makeBloom("240,236,224", 3), makeBloom(JADE, 4)];

    // Giấy xuyến chỉ
    const [pc, p] = sheet();
    paper = pc;
    const tone = p.createLinearGradient(0, 0, 0, h);
    tone.addColorStop(0, "#dfe2dc");
    tone.addColorStop(0.45, "#f0ebdd");
    tone.addColorStop(1, "#e2dccb");
    p.fillStyle = tone;
    p.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 190; i += 1) {
      p.strokeStyle = `rgba(116,102,76,${rnd(0.02, 0.1)})`;
      p.lineWidth = rnd(0.35, 0.9);
      const x = rnd(0, w);
      const y = rnd(0, h);
      p.beginPath();
      p.moveTo(x, y);
      p.quadraticCurveTo(x + rnd(-4, 4), y + rnd(-3, 3), x + rnd(-8, 8), y + rnd(-3, 3));
      p.stroke();
    }

    // Mây mực trên trời
    const sky = layer(0, 4);
    for (let i = 0; i < 16; i += 1) {
      wash(sky, sprites[i % 3 ? 1 : 3], rnd(0, w), rnd(h * 0.02, h * 0.34), rnd(w * 0.2, w * 0.5), rnd(h * 0.06, h * 0.18), rnd(0.07, 0.17), 0);
    }

    range([[0.06, 0.24, 0.07], [0.2, 0.17, 0.08], [0.38, 0.34, 0.05], [0.47, 0.22, 0.07], [0.7, 0.2, 0.09], [0.86, 0.3, 0.06], [0.98, 0.2, 0.07]], h * 0.66, "108,134,152", 0.42, 0.1, sprites);
    range([[0.0, 0.3, 0.08], [0.13, 0.18, 0.06], [0.58, 0.28, 0.05], [0.66, 0.44, 0.045], [0.75, 0.2, 0.07]], h * 0.73, BLUE, 0.68, 1.1, sprites);
    const cliff = range([[0.03, 0.2, 0.1], [0.17, 0.27, 0.05], [0.27, 0.11, 0.07], [0.84, 0.25, 0.055], [0.95, 0.34, 0.07]], h * 0.81, INK, 0.72, 2.2, sprites);

    // Thác nước đổ từ vách bên phải
    const fx = w * 0.85;
    const near = cliff.reduce((a, b) => (Math.abs(b[0] - fx) < Math.abs(a[0] - fx) ? b : a));
    fall = { x: fx, top: near[1] + 8, bottom: h * 0.82, w: Math.max(9, w * 0.012) };
    const water = layer(3.6, 1.4);
    const stream = water.createLinearGradient(0, fall.top, 0, fall.bottom);
    stream.addColorStop(0, "rgba(246,244,236,.95)");
    stream.addColorStop(1, "rgba(246,244,236,.6)");
    water.fillStyle = stream;
    water.beginPath();
    water.moveTo(fx - fall.w * 0.4, fall.top);
    water.bezierCurveTo(fx - fall.w * 0.2, h * 0.7, fx - fall.w, h * 0.76, fx - fall.w * 1.4, fall.bottom);
    water.lineTo(fx + fall.w * 1.4, fall.bottom);
    water.bezierCurveTo(fx + fall.w, h * 0.74, fx + fall.w * 0.5, h * 0.68, fx + fall.w * 0.4, fall.top);
    water.fill();

    const unit = Math.min(h * 0.22, w * 0.3);

    // Lầu các trên đỉnh, cầu vòm bắc qua suối
    const house = layer(3.8, 1.6);
    const px = w * 0.17;
    const seat = cliff.reduce((a, b) => (Math.abs(b[0] - px) < Math.abs(a[0] - px) ? b : a));
    pavilion(house, px, seat[1] + 6, unit * 0.5, 3);
    pavilion(house, w * 0.76, h * 0.8, unit * 0.42, 1);
    bridge(house, w * 0.64, h * 0.82, unit * 0.55);

    // Mặt hồ: bóng núi phản chiếu và gợn nước
    const lake = layer(3.2, 2.4);
    const shore = h * 0.82;
    lake.save();
    lake.beginPath();
    lake.rect(0, shore, w, h - shore);
    lake.clip();
    lake.globalAlpha = 0.17;
    lake.translate(0, shore * 2);
    lake.scale(1, -1);
    layers.slice(1, 7).forEach((l) => lake.drawImage(l.c, 0, 0, w, h));
    lake.restore();
    for (let i = 0; i < 90; i += 1) {
      const x = rnd(0, w);
      const y = rnd(shore + 3, h);
      const len = rnd(18, 110);
      brush(lake, curve([x, y], [x + len * 0.3, y - 1.5], [x + len * 0.7, y + 1.5], [x + len, y], 14), rnd(0.8, 2), rnd(0.12, 0.34), BLUE);
    }

    // Tiền cảnh
    const front = layer(4.6, 2.6);
    const bank = (x, y, bw, bh) => {
      wash(front, sprites[0], x, y, bw, bh, 0.95, 0);
      wash(front, sprites[1], x + bw * 0.1, y + bh * 0.1, bw * 0.9, bh * 0.8, 0.8, 0);
    };
    bank(w * 0.03, h * 0.99, unit * 2.6, unit * 0.95);
    bank(w * 0.98, h * 0.99, unit * 2.4, unit * 0.8);
    pine(front, w * 0.07, h * 0.94, unit * 1.45, 1, sprites);
    pine(front, w * 0.01, h * 0.97, unit * 0.8, -0.4, sprites);
    bamboo(front, w * 0.93, h * 1.01, unit * 1.35, 1);
    blossom(front, w * 1.01, h * 0.15, Math.min(unit * 1.7, w * 0.42), -1);
    [[0.25, 0.95, 0.2], [0.31, 0.975, 0.26], [0.22, 0.99, 0.15], [0.7, 0.965, 0.2], [0.76, 0.99, 0.16]].forEach(([x, y, r]) => lotus(front, x * w, y * h, unit * r, sprites));

    const [mc, mg] = sheet(512, 128, 1);
    const glow = mg.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, "rgba(243,240,230,.95)");
    glow.addColorStop(1, "rgba(243,240,230,0)");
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

    petals = Array.from({ length: w < 700 ? 16 : 30 }, () => ({ x: rnd(), y: rnd(), s: rnd(6, 13), v: rnd(0.025, 0.06), p: rnd(0, TAU) }));
    flecks = Array.from({ length: w < 700 ? 30 : 60 }, () => ({ x: rnd(), y: rnd(0.1, 0.9), r: rnd(0.6, 1.8), p: rnd(0, TAU) }));
  }

  // Hiện dần một lớp từ trái qua phải, mép loang không đều và mềm
  function reveal(l, p) {
    if (p <= 0) return;
    if (p >= 1) {
      ctx.drawImage(l.c, 0, 0, width, height);
      return;
    }
    // Phủ mặt nạ chuyển sắc xiên để mép nét vẽ tan mềm, không lộ ô
    const soft = Math.min(width * 0.24, 280);
    const edge = p * (width + soft * 2) - soft;
    const [tc, tg] = brushed;
    tg.globalCompositeOperation = "copy";
    tg.drawImage(l.c, 0, 0, width, height);
    tg.globalCompositeOperation = "destination-in";
    const fade = tg.createLinearGradient(edge - soft / 2, 0, edge + soft / 2, soft * 0.45);
    fade.addColorStop(0, "#000");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    tg.fillStyle = fade;
    tg.fillRect(0, 0, width, height);
    ctx.drawImage(tc, 0, 0, width, height);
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
    const rise = ease(clamp((t - 0.6) / 3));
    const sx = width * 0.28;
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

    const done = t > 7.6;
    if (done && !flat) {
      // Vẽ xong thì gộp các lớp làm một để đỡ tốn máy
      const [c, g] = sheet();
      layers.forEach((l) => g.drawImage(l.c, 0, 0, width, height));
      flat = c;
      layers = [];
    }
    if (flat) ctx.drawImage(flat, 0, 0, width, height);
    else layers.forEach((l) => reveal(l, clamp((t - l.from) / l.time)));

    const alive = ease(clamp((t - 3.5) / 3));
    ribbon(t, 0.4, wisps[0], 0, 0.085 * alive);
    ribbon(t, 0.6, wisps[1], 2.4, 0.07 * alive);

    // Mây mù lững lờ
    [[0.6, 10, 0.55], [0.7, -7, 0.7], [0.8, 5, 0.6], [0.45, -4, 0.35]].forEach(([y, v, a], i) => {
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
    const fly = ((t * 30) % (width + 360)) - 180;
    const cs = Math.min(Math.max(width * 0.02, 13), 27);
    [[0, 0, 1], [-70, 30, 0.74], [-118, -14, 0.62]].forEach(([dx, dy, k], i) => {
      crane(fly + dx, height * 0.27 + dy + Math.sin(t * 0.8 + i) * 8, cs * k, Math.sin(t * 2.6 + i * 1.3));
    });

    // Cánh đào rơi và bụi kim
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
    flat = null;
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
