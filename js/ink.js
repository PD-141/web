// Trang "Tài liệu" phong cách thủy mặc:
// các giọt mực nhỏ xuống nền đen, loang dần thành màu giấy
(function (App) {
  const PAGE = "documents";
  const TAU = Math.PI * 2;
  const SPLASH = 5.6; // giây cho hiệu ứng giọt mực mở đầu

  let canvas, ctx, splash, sctx, mask, mctx, tint, paper;
  let raf = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let intro = 0;
  let blooms = [];
  let drops = [];
  let seed = 23;

  // Ngẫu nhiên có hạt giống để tranh giữ nguyên dáng khi vẽ lại
  const rnd = (a = 0, b = 1) => {
    seed = (seed * 16807) % 2147483647;
    return a + (seed / 2147483647) * (b - a);
  };
  const clamp = (v) => Math.min(Math.max(v, 0), 1);
  const ease = (v) => v * v * (3 - 2 * v);
  const rgba = (c, a) => `rgba(${c},${a})`;
  function sheet(w = width, h = height, scale = dpr) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    const g = c.getContext("2d");
    g.scale(scale, scale);
    g.lineCap = g.lineJoin = "round";
    return [c, g];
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

  // Giấy xuyến chỉ ngả màu thời gian
  function makePaper() {
    seed = 23;
    const w = width;
    const h = height;
    const [pc, p] = sheet();
    paper = pc;
    const tone = p.createLinearGradient(0, 0, 0, h);
    tone.addColorStop(0, "#dcdcd0");
    tone.addColorStop(0.42, "#f1ebda");
    tone.addColorStop(1, "#e0d7c0");
    p.fillStyle = tone;
    p.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i += 1) {
      wash(p, blooms[i % 4 === 0 ? 5 : i % 3], rnd(0, w), rnd(0, h), rnd(120, 420), rnd(90, 300), i % 4 ? 0.16 : 0.035);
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
      if (t > SPLASH - 0.6) ctx.drawImage(paper, 0, 0, width, height);
      raf = requestAnimationFrame(frame);
    } else {
      splash.hidden = true;
      ctx.drawImage(paper, 0, 0, width, height);
    }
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
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    [mask, mctx] = sheet(width, height, 0.5);
    tint = sheet(width, height, 1);
    makePaper();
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
        blooms = [5, 6, 7].map((k) => makeDrop("255,255,255", k)).concat([8, 9].map((k) => makeDrop("120,138,152", k)), makeDrop("78,118,118", 13));
      }
      resize();
      prepareDrops();
      ctx.clearRect(0, 0, width, height);
      intro = performance.now();
      raf = requestAnimationFrame(frame);
    });
  }

  function close() {
    document.body.classList.remove("ink-mode");
    canvas.hidden = true;
    splash.hidden = true;
    cancelAnimationFrame(raf);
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
        if (splash.hidden) ctx.drawImage(paper, 0, 0, width, height);
      }
    });
    update();
  }

  App.ink = { init };
})(window.App = window.App || {});
