// Nền trang chủ chọn trong bảng Admin: config.homeBg = { type: "galaxy" | "ink", lines: [] }
// "ink": giấy xuyến chỉ, vết mực loang, thơ bay từ dưới lên, kiếm mực (js/home-swords.js) và giọt mực tan thành khói
(function (App) {
  const TAU = Math.PI * 2;
  const INK = "14,16,20";
  const FONT = "Ma Shan Zheng";
  const STACK = `"${FONT}", "KaiTi", "STKaiti", serif`;
  // Lý Bạch - Hiệp khách hành (侠客行)
  const POEM = [
    "赵客缦胡缨", "吴钩霜雪明", "银鞍照白马", "飒沓如流星", "十步杀一人", "千里不留行", "事了拂衣去", "深藏身与名",
    "闲过信陵饮", "脱剑膝前横", "将炙啖朱亥", "持觞劝侯嬴", "三杯吐然诺", "五岳倒为轻", "眼花耳热后", "意气素霓生",
    "救赵挥金槌", "邯郸先震惊", "千秋二壮士", "烜赫大梁城", "纵死侠骨香", "不惭世上英", "谁能书阁下", "白首太玄经"
  ];
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");

  let canvas, ctx, paper;
  let blots = [];   // hình vết mực vẽ sẵn
  let puffs = [];   // hình cụm khói vẽ sẵn
  let lines = POEM;
  let type = "galaxy"; // nền đang áp dụng (Admin có thể đang xem thử)
  let width = 0;
  let height = 0;
  let dpr = 1;
  let raf = 0;
  let last = 0;
  let clock = 0;
  let running = false;
  let enabled = false;
  let resizeTimer = 0;

  let stains = [], columns = [], swords = [], drops = [], smoke = [], wisps = [];
  let next = {};
  let swordTarget = 1; // số kiếm muốn hiện cùng lúc, ngẫu nhiên 1 - 5
  let lineAt = 0;
  let lanes = [];
  let side = 0;

  const random = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (v) => Math.min(Math.max(v, 0), 1);
  const ease = (v) => v * v * (3 - 2 * v);
  const out = (v) => 1 - Math.pow(1 - clamp(v), 3);
  const ink = (a) => `rgba(${INK},${a})`;

  function layer(w, h, scale = 1) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    const g = c.getContext("2d");
    g.scale(scale, scale);
    g.lineCap = g.lineJoin = "round";
    return [c, g];
  }

  // Vết mực: mép loang theo nhiễu nhiều tầng. soft = cụm khói mờ
  function makeBlot(key, soft) {
    const n = soft ? 128 : 256;
    const [c, g] = layer(n, n);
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
    const [r, gr, b] = INK.split(",").map(Number);
    const s = n / 256;
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        const qx = x / (30 * s);
        const qy = y / (30 * s);
        const dx = x - n / 2 + (fbm(qx, qy) - 0.5) * 44 * s;
        const dy = y - n / 2 + (fbm(qx + 9, qy + 4) - 0.5) * 44 * s;
        const d = Math.hypot(dx, dy) / (n / 2);
        const grain = fbm(x / (18 * s), y / (18 * s) + 7);
        let alpha;
        if (soft) {
          alpha = Math.pow(clamp(1 - d), 1.1) * clamp(grain * 2.6 - 0.55);
        } else {
          const a = Math.atan2(dy, dx);
          const fiber = Math.pow(fbm(Math.cos(a) * 11 + 20, Math.sin(a) * 11 + d * 2.5), 3);
          const edge = 0.5 + (fbm(x / 45, y / 45) - 0.5) * 0.4 + fiber * 0.5;
          const body = ease(clamp((edge - d) / 0.16));
          const rim = Math.exp(-Math.pow((edge - d - 0.07) / 0.045, 2)) * 0.35;
          alpha = clamp(body * (0.4 + grain * 0.6) + rim * body);
        }
        const i = (y * n + x) * 4;
        img.data[i] = r;
        img.data[i + 1] = gr;
        img.data[i + 2] = b;
        img.data[i + 3] = 255 * alpha;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  // Giấy nền kèm vài mảng mực nhạt cố định ở rìa
  function makePaper() {
    const [c, g] = layer(width, height, dpr);
    const base = g.createRadialGradient(width / 2, height * 0.42, 0, width / 2, height / 2, Math.hypot(width, height) * 0.62);
    base.addColorStop(0, "#f3eee2");
    base.addColorStop(0.65, "#e6dfd0");
    base.addColorStop(1, "#c9c2b4");
    g.fillStyle = base;
    g.fillRect(0, 0, width, height);
    const fibres = Math.round((width * height) / 420);
    for (let i = 0; i < fibres; i += 1) {
      const x = random(0, width);
      const y = random(0, height);
      g.strokeStyle = `rgba(110,96,74,${random(0.03, 0.14)})`;
      g.lineWidth = random(0.4, 1);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + random(-6, 6), y + random(-3, 3));
      g.stroke();
    }
    const size = Math.max(width, height);
    [[0, 0.16, 0.55, 0.2], [1, 0.3, 0.42, 0.16], [0.06, 0.92, 0.5, 0.24], [0.95, 0.95, 0.62, 0.22], [0.8, 0.02, 0.3, 0.12]]
      .forEach(([x, y, s, a], i) => {
        const d = size * s;
        g.globalAlpha = a;
        g.drawImage(blots[i % blots.length], x * width - d / 2, y * height - d / 2, d, d);
      });
    g.globalAlpha = 1;
    return c;
  }

  // Màn rộng thì thơ, kiếm, giọt mực ưu tiên hai bên lề để không bị khung thông tin che
  const margin = () => (width - 880) / 2;
  function sideX() {
    side = 1 - side;
    if (margin() < 90) return random(width * 0.06, width * 0.94);
    const x = random(40, margin() - 10);
    return side ? x : width - x;
  }

  function addStain(age = 0) {
    const size = random(0.14, 0.34) * Math.max(width, height);
    const satellites = Array.from({ length: 7 }, () => ({ a: random(0, TAU), far: random(0.34, 0.6), r: random(1, 4.5) }));
    stains.push({ x: sideX(), y: random(height * 0.12, height * 0.95), size, turn: random(0, TAU), sprite: pick(blots), age, life: random(11, 18), alpha: random(0.18, 0.36), squash: random(0.55, 1), satellites });
  }

  // Làn cố định, mỗi làn một tốc độ nên các cột chữ không bao giờ đè lên nhau
  function makeLanes() {
    const narrow = width < 700;
    let xs;
    if (margin() >= 90) {
      const count = Math.max(1, Math.floor(margin() / 95));
      xs = Array.from({ length: count }, (_, i) => (margin() / count) * (i + 0.5)).flatMap((x) => [x, width - x]);
    } else {
      const count = Math.max(3, Math.floor(width / (narrow ? 90 : 120)));
      xs = Array.from({ length: count }, (_, i) => (width / count) * (i + 0.5));
    }
    return xs.map((x) => ({ x, speed: random(24, 42) }));
  }

  function addColumn(progress = 0) {
    const text = [...lines[lineAt % lines.length]];
    const narrow = width < 700;
    const size = Math.round(random(narrow ? 22 : 28, narrow ? 30 : 46));
    const step = size * 1.14;
    const tall = text.length * step + size;
    const y = height - progress * (height + tall);
    // Làn trống: không cột nào trong làn chạm tới vị trí cột mới
    const free = lanes.filter((lane) => !columns.some((col) => col.lane === lane && col.y + col.h + 20 > y && col.y < y + tall + 20));
    if (!free.length) return;
    const lane = pick(free);
    lineAt += 1;
    const [c, g] = layer(size * 2, tall, dpr);
    g.font = `${size}px ${STACK}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = ink(0.6);
    g.shadowBlur = size * 0.16;
    g.fillStyle = ink(0.92);
    text.forEach((ch, i) => g.fillText(ch, size, size / 2 + step * (i + 0.5)));
    columns.push({ sprite: c, lane, x: lane.x, y, w: size * 2, h: tall, speed: lane.speed, alpha: random(0.42, 0.82) * (margin() < 90 ? 0.7 : 1), phase: random(0, TAU) });
  }

  function addPuff(x, y, opt = {}) {
    smoke.push({
      x, y, age: 0, life: random(2, 3.6), size: random(20, 46), grow: random(50, 120), vx: random(-12, 12), vy: random(-30, -6),
      turn: random(0, TAU), spin: random(-0.5, 0.5), alpha: random(0.3, 0.6), sprite: pick(puffs), ...opt
    });
  }

  function addSword(age = 0) {
    const narrow = width < 700;
    const length = narrow ? random(240, 330) : random(340, Math.min(Math.max(height * 0.58, 380), 520));
    const wide = margin() >= 90;
    // Thử nhiều chỗ, lấy chỗ xa các thanh đang hiện nhất
    let best = null;
    for (let i = 0; i < 24; i += 1) {
      const x = wide
        ? (i % 2 ? random(margin() * 0.2, margin() * 0.85) : width - random(margin() * 0.2, margin() * 0.85))
        : random(width * 0.1, width * 0.9);
      const y = random(height * 0.32, height * 0.74);
      const gap = Math.min(1e4, ...swords.map((other) => Math.hypot(other.x - x, (other.y - y) * 0.55)));
      if (!best || gap > best.gap) best = { x, y, gap };
    }
    // Phần lớn mũi hướng lên, thỉnh thoảng chúc xuống
    const angle = (Math.random() < 0.75 ? -1 : 1) * (Math.PI / 2) + random(-0.4, 0.4);
    const blade = App.inkSwords.create({ x: best.x, y: best.y, angle, length, alive: swords });
    blade.age = age;
    swords.push(blade);
  }

  function addDrop() {
    drops.push({ x: sideX(), y: random(height * 0.25, height * 0.8), fall: 0, hit: -1, r: random(4, 7) });
  }

  function splash(d) {
    for (let i = 0; i < 24; i += 1) addPuff(d.x + random(-8, 8), d.y + random(-6, 6), { delay: random(0, 0.9) });
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU + random(-0.4, 0.4);
      wisps.push({ x: d.x, y: d.y, a, speed: random(28, 70), curl: random(-2.4, 2.4), age: 0, life: random(3, 4.6), points: [[d.x, d.y]] });
    }
  }

  function drawStains(dt) {
    stains = stains.filter((s) => (s.age += dt) < s.life);
    stains.forEach((s) => {
      const grow = 0.55 + 0.45 * out(s.age / 5);
      const alpha = s.alpha * clamp(s.age / 1.6) * clamp((s.life - s.age) / 4);
      const d = s.size * grow;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.turn);
      ctx.globalAlpha = alpha;
      ctx.drawImage(s.sprite, -d / 2, (-d * s.squash) / 2, d, d * s.squash);
      ctx.fillStyle = ink(1);
      s.satellites.forEach((p) => {
        ctx.beginPath();
        ctx.arc(Math.cos(p.a) * d * p.far, Math.sin(p.a) * d * p.far, p.r, 0, TAU);
        ctx.fill();
      });
      ctx.restore();
    });
  }

  function drawColumns(dt) {
    columns = columns.filter((col) => (col.y -= col.speed * dt) > -col.h);
    columns.forEach((col) => {
      const fade = clamp((height - col.y) / (height * 0.22)) * clamp((col.y + col.h * 0.6) / (height * 0.3));
      ctx.globalAlpha = col.alpha * fade;
      ctx.drawImage(col.sprite, col.x - col.w / 2 + Math.sin(clock * 0.7 + col.phase) * 5, col.y, col.w, col.h);
    });
  }

  const swordSmoke = (x, y) => addPuff(x, y, { size: random(18, 36), grow: random(30, 70), alpha: random(0.18, 0.38) });
  function drawSwords(dt) {
    swords = swords.filter((blade) => App.inkSwords.draw(ctx, blade, dt, swordSmoke));
  }

  function drawDrops(dt) {
    drops = drops.filter((d) => {
      if (d.hit < 0) {
        d.fall += dt;
        const p = d.fall / 0.85;
        const y = -20 + (d.y + 20) * p * p;
        const long = d.r * (2 + p * 2.6);
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = ink(1);
        ctx.beginPath();
        ctx.moveTo(d.x, y - long);
        ctx.bezierCurveTo(d.x + d.r * 0.3, y - long * 0.45, d.x + d.r, y - d.r * 0.7, d.x + d.r, y);
        ctx.arc(d.x, y, d.r, 0, Math.PI);
        ctx.bezierCurveTo(d.x - d.r, y - d.r * 0.7, d.x - d.r * 0.3, y - long * 0.45, d.x, y - long);
        ctx.fill();
        if (p >= 1) {
          d.hit = 0;
          splash(d);
        }
        return true;
      }
      d.hit += dt;
      const size = d.r * (3 + 11 * out(d.hit / 0.5));
      ctx.globalAlpha = 0.8 * (1 - ease(clamp((d.hit - 0.4) / 2.2)));
      ctx.drawImage(blots[0], d.x - size / 2, d.y - size / 2, size, size);
      ctx.fillStyle = ink(1);
      for (let k = 0; k < 9; k += 1) {
        const a = k * 2.4 + d.r;
        const far = d.r * (3 + ((k * 7) % 5)) * out(d.hit / 0.35);
        ctx.beginPath();
        ctx.arc(d.x + Math.cos(a) * far, d.y + Math.sin(a) * far, 0.7 + (k % 3) * 0.6, 0, TAU);
        ctx.fill();
      }
      return d.hit < 2.6;
    });
  }

  function drawSmoke(dt) {
    wisps = wisps.filter((w) => (w.age += dt) < w.life);
    wisps.forEach((w) => {
      if (w.age < w.life * 0.7) {
        w.a += (w.curl + Math.sin(w.age * 3 + w.curl * 5) * 2) * dt;
        w.x += Math.cos(w.a) * w.speed * dt;
        w.y += (Math.sin(w.a) * w.speed - 18) * dt;
        w.points.push([w.x, w.y]);
        if (w.points.length > 70) w.points.shift();
      }
      const fade = 1 - w.age / w.life;
      ctx.strokeStyle = ink(1);
      [[10, 0.08], [4, 0.16], [1.4, 0.4]].forEach(([line, alpha]) => {
        ctx.globalAlpha = alpha * fade;
        ctx.lineWidth = line * (1 + w.age * 0.5);
        ctx.beginPath();
        w.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      });
    });

    smoke = smoke.filter((p) => p.age < p.life);
    smoke.forEach((p) => {
      if (p.delay > 0) { p.delay -= dt; return; }
      p.age += dt;
      p.x += (p.vx + Math.sin(p.age * 2 + p.turn) * 10) * dt;
      p.y += p.vy * dt;
      p.turn += p.spin * dt;
      const q = clamp(p.age / p.life);
      const d = p.size + p.grow * out(q);
      ctx.save();
      ctx.globalAlpha = p.alpha * clamp(p.age / 0.35) * (1 - ease(q));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.turn);
      ctx.drawImage(p.sprite, -d / 2, -d / 2, d, d * (1 + q * 0.6));
      ctx.restore();
    });
  }

  function render(dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(paper, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = ctx.lineJoin = "round";
    drawStains(dt);
    drawColumns(dt);
    drawSwords(dt);
    drawDrops(dt);
    drawSmoke(dt);
    ctx.globalAlpha = 1;
  }

  function schedule() {
    const due = (name, min, max, action) => {
      if (clock < next[name]) return;
      action();
      next[name] = clock + random(min, max);
    };
    const narrow = width < 700;
    due("stain", 2.5, 4.5, () => stains.length < 6 && addStain());
    due("column", narrow ? 3 : 1.6, narrow ? 4.5 : 2.6, () => columns.length < (narrow ? 5 : 12) && addColumn());
    due("target", 5, 9, () => { swordTarget = 1 + Math.floor(Math.random() * 5); });
    if (!swords.length) addSword();
    if (swords.length < swordTarget) due("sword", 0.7, 1.8, () => addSword());
    due("drop", 3.5, 7.5, addDrop);
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += dt;
    schedule();
    render(dt);
    raf = requestAnimationFrame(frame);
  }

  // Dựng lại toàn bộ cảnh, có sẵn vài vết mực và cột chữ để không bị trống lúc mới vào
  function reset() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    paper = makePaper();
    stains = []; columns = []; swords = []; drops = []; smoke = []; wisps = [];
    for (let i = 0; i < 3; i += 1) addStain(random(3, 7));
    const seeds = width < 700 ? 3 : 6;
    lanes = makeLanes();
    for (let i = 0; i < seeds; i += 1) addColumn(0.18 + (i / seeds) * 0.6);
    swordTarget = 1 + Math.floor(Math.random() * 5);
    addSword(still.matches ? 3 : 0);
    next = { stain: clock + 2, column: clock + 0.5, sword: clock + 1, target: clock + 7, drop: clock + 1.5 };
  }

  function play() {
    if (running || !enabled || document.hidden || still.matches) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  // Chỉ tải đúng những chữ cần dùng; chưa tải được thì tạm dùng chữ Khải của máy
  function loadFont() {
    const text = [...new Set(lines.join(""))].join("");
    const href = `https://fonts.googleapis.com/css2?family=${FONT.replace(/ /g, "+")}&display=swap&text=${encodeURIComponent(text)}`;
    let link = document.getElementById("homeInkFont");
    if (link?.getAttribute("href") === href) return;
    if (!link) document.head.append(link = Object.assign(document.createElement("link"), { id: "homeInkFont", rel: "stylesheet" }));
    link.onload = () => document.fonts.load(`40px "${FONT}"`, text).then(() => {
      if (!enabled) return;
      reset();
      if (!running) render(0);
    }).catch(() => {});
    link.href = href;
  }

  // Bật nền mực khi đang ở trang chủ và Admin chọn "ink"
  function sync() {
    if (!canvas) return;
    const home = document.querySelector('.page[data-page="home"]')?.classList.contains("is-active");
    const on = Boolean(App.isReady && home && type === "ink");
    if (on === enabled) return;
    enabled = on;
    document.body.classList.toggle("home-ink", on);
    canvas.classList.toggle("is-on", on);
    App.galaxy.setPaused(on);
    App.constellations.setPaused(on);
    if (!on) return stop();
    if (!blots.length) {
      blots = [1, 2, 3, 4].map((key) => makeBlot(key));
      puffs = [5, 6, 7, 8].map((key) => makeBlot(key, true));
    }
    loadFont();
    reset();
    render(0);
    play();
  }

  // Admin xem thử hoặc lúc khởi động
  function apply(options = {}) {
    const custom = (options.lines || []).filter(Boolean);
    const nextLines = custom.length ? custom : POEM;
    const changed = nextLines.join("\n") !== lines.join("\n");
    lines = nextLines;
    type = options.type;
    if (enabled && changed && type === "ink") {
      lineAt = 0;
      loadFont();
      reset();
      if (!running) render(0);
    }
    sync();
  }

  function init() {
    canvas = document.getElementById("homeInk");
    ctx = canvas.getContext("2d");
    window.addEventListener("hashchange", sync);
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        // Thanh địa chỉ điện thoại co giãn chiều cao thì không dựng lại cảnh
        if (!enabled || (window.innerWidth === width && Math.abs(window.innerHeight - height) < 120)) return;
        reset();
        if (!running) render(0);
      }, 150);
    });
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : play()));
    apply(App.config.homeBg);
  }

  App.homeBg = { init, apply, sync };
})(window.App = window.App || {});
