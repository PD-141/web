(function (App) {
  // Bật/tắt hiệu ứng bướm: true = bật, false = tắt
  const ENABLED = false;
  const TAU = Math.PI * 2;
  const COUNT = 16; // trước: 8
  const WING_MAX = 1.35; // biên độ vỗ cánh (rad)
  const PALETTE = [
    [255, 150, 200],
    [150, 205, 255],
    [255, 215, 120],
    [190, 150, 255],
    [140, 255, 195],
    [255, 165, 110]
  ];

  const sprites = PALETTE.map((rgb) => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.3, `rgba(${rgb},0.85)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    return c;
  });

  // Đường viền một bên cánh (cánh trên + cánh dưới), mỗi đoạn là một đường cong Bezier
  const CURVES = [
    [[0.03, -0.12], [0.3, -0.62], [0.78, -0.92], [1.02, -0.66]],
    [[1.02, -0.66], [1.16, -0.44], [0.86, -0.06], [0.48, 0.02]],
    [[0.48, 0.02], [0.82, 0.12], [0.78, 0.56], [0.48, 0.62]],
    [[0.48, 0.62], [0.24, 0.66], [0.07, 0.36], [0.03, 0.12]]
  ];
  const OUTLINE = CURVES.flatMap(([p0, p1, p2, p3]) =>
    Array.from({ length: 14 }, (_, i) => {
      const t = i / 14;
      const u = 1 - t;
      return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
    })
  );
  OUTLINE.push(CURVES[CURVES.length - 1][3]);
  const EDGE_WIDTH = 1.5; // độ dày nét viền (px), bằng nhau cho mọi con

  function inside(x, y) {
    let hit = false;
    for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i, i += 1) {
      const [xi, yi] = OUTLINE[i];
      const [xj, yj] = OUTLINE[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  }

  // Hạt lấp lánh chỉ nằm bên trong viền để mép cánh không bị lem
  function makeWing() {
    const list = [];
    while (list.length < 48) {
      const x = Math.random() * 1.1;
      const y = -0.85 + Math.random() * 1.5;
      if (inside(x, y)) list.push([x, y, 0.7 + Math.random() * 0.6]);
    }
    return list;
  }

  // Đường bay: xuất phát từ một cạnh bất kỳ, bay xuyên màn hình sang cạnh đối diện ở vị trí ngẫu nhiên,
  // luân phiên các hướng để bướm rải đều khắp trang chứ không đi chung một đường
  function route(w, h, i) {
    const m = 50;
    const side = (i + Math.floor(Math.random() * 2)) % 4; // 0 trái, 1 dưới, 2 phải, 3 trên
    const edge = (s, k) => (s === 0 ? [-m, k * h] : s === 1 ? [k * w, h + m] : s === 2 ? [w + m, k * h] : [k * w, -m]);
    const [x0, y0] = edge(side, 0.08 + Math.random() * 0.84);
    const [x1, y1] = edge((side + 2 + (Math.random() < 0.3 ? 1 : 0)) % 4, 0.08 + Math.random() * 0.84);
    return { x0, y0, x1, y1 };
  }

  function play() {
    if (!ENABLED) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:55;pointer-events:none";
    document.body.appendChild(canvas);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ctx = canvas.getContext("2d");
    let w = 0;
    let h = 0;

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    const size = Math.max(16, Math.min(30, Math.min(w, h) * 0.042));
    const flyers = [];
    for (let i = 0; i < COUNT; i += 1) {
      const color = i % PALETTE.length;
      // Góc nhìn ngẫu nhiên: 0 = nhìn từ trên xuống (cánh xòe phẳng),
      // ~1.25 rad = gần như nhìn từ bên hông (cánh vỗ lên xuống)
      const roll = (0.1 + Math.random() * 1.15) * (Math.random() < 0.5 ? 1 : -1);
      // Kích cỡ ngẫu nhiên, nhỏ hơn trước (trước: 0.8–1.3 × size)
      const sizeK = 0.4 + Math.random() * 0.45;
      flyers.push({
        color,
        wing: makeWing(),
        delay: 0.5 + i * 0.3 + Math.random() * 0.5,
        duration: 3.6 + Math.random() * 2,
        ...route(w, h, i),
        sway: (0.07 + Math.random() * 0.1) * h,
        waves: 2 + Math.random() * 3,
        seed: Math.random() * TAU,
        rate: 11 + Math.random() * 5,
        roll,
        cosR: Math.cos(roll),
        sinR: Math.sin(roll),
        sizeK,
        scale: size * sizeK,
        carry: 0,
        x: 0,
        y: 0,
        angle: 0,
        flap: 1,
        alpha: 0,
        live: false
      });
    }

    const dust = [];
    let start = 0;
    let last = 0;

    function pose(f, u) {
      const dx = f.x1 - f.x0;
      const dy = f.y1 - f.y0;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const wave = Math.sin(u * TAU * f.waves * 0.5 + f.seed) * f.sway * Math.sin(Math.PI * u);
      return [f.x0 + dx * u + nx * wave, f.y0 + dy * u + ny * wave];
    }

    function frame(now) {
      if (!start) start = last = now;
      const t = (now - start) / 1000;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";

      let running = false;
      flyers.forEach((f) => {
        const u = (t - f.delay) / f.duration;
        if (u >= 1) {
          f.live = false;
          return;
        }
        running = true;
        if (u < 0) return;

        f.live = true;
        const [x, y] = pose(f, u);
        const [ax, ay] = pose(f, Math.min(1, u + 0.02));
        f.x = x;
        f.y = y;
        f.angle = Math.atan2(ay - y, ax - x) + Math.PI / 2;
        f.alpha = Math.min(1, u * 10, (1 - u) * 10);

        // c ∈ [-1, 1]: pha vỗ cánh. th = góc cánh so với mặt phẳng ngang.
        const c = Math.cos(t * f.rate + f.seed);
        const th = WING_MAX * c;
        const cosT = Math.cos(th);
        const sinT = Math.sin(th);
        f.flap = Math.abs(c);

        const cos = Math.cos(f.angle);
        const sin = Math.sin(f.angle);
        const sprite = sprites[f.color];
        const place = (lx, ly) => [x + (lx * cos - ly * sin) * f.scale, y + (lx * sin + ly * cos) * f.scale];
        // Chiếu điểm cánh theo góc nhìn: roll=0 -> từ trên xuống, roll~90° -> từ bên hông
        // Hai cánh đối xứng qua thân, khép/mở cùng một lúc nên không bao giờ đập lệch
        const wingX = (lx, side) => side * lx * cosT;

        f.wing.forEach(([lx, ly, k]) => {
          [1, -1].forEach((side) => {
            const [sx, sy] = place(wingX(lx, side), ly);
            const far = false;
            const r = 1.6 * k * (f.scale / 22) * (far ? 0.9 : 1);
            ctx.globalAlpha = f.alpha * (0.55 + 0.45 * f.flap) * (far ? 0.7 : 1);
            ctx.drawImage(sprite, sx - r, sy - r, r * 2, r * 2);
          });
        });

        // Viền cánh: tô nền nhạt, quầng màu rồi nét sáng mảnh ở trên cùng
        const rgb = PALETTE[f.color];
        ctx.globalCompositeOperation = "source-over";
        ctx.lineJoin = ctx.lineCap = "round";
        [1, -1].forEach((side) => {
          const dim = 1;
          ctx.beginPath();
          OUTLINE.forEach(([lx, ly]) => ctx.lineTo(...place(wingX(lx, side), ly)));
          ctx.closePath();
          ctx.globalAlpha = f.alpha * dim * 0.2;
          ctx.fillStyle = `rgb(${rgb})`;
          ctx.fill();
          ctx.globalAlpha = f.alpha * dim * 0.55;
          ctx.strokeStyle = `rgb(${rgb})`;
          ctx.lineWidth = EDGE_WIDTH * 2.6;
          ctx.stroke();
          ctx.globalAlpha = f.alpha * dim;
          ctx.strokeStyle = `rgb(${rgb.map((v) => Math.round(v + (255 - v) * 0.6))})`;
          ctx.lineWidth = EDGE_WIDTH;
          ctx.stroke();
        });
        ctx.globalCompositeOperation = "lighter";

        // Thân: 7 hạt (trước: 9)
        for (let i = -3; i <= 3; i += 1) {
          const [bx, by] = place(0, i * 0.11);
          const r = 1.5 * (f.scale / 22);
          ctx.globalAlpha = f.alpha;
          ctx.drawImage(sprite, bx - r, by - r, r * 2, r * 2);
        }

        // Bụi phấn: thưa hơn (trước: 46/s), con nhỏ thì rơi ít bụi hơn
        f.carry += dt * 24 * (0.5 + f.sizeK * 0.5);
        while (f.carry >= 1 && dust.length < 1600) {
          f.carry -= 1;
          const [lx, ly] = f.wing[(Math.random() * f.wing.length) | 0];
          const [dx, dy] = place(wingX(lx, Math.random() < 0.5 ? 1 : -1), ly);
          dust.push({
            x: dx,
            y: dy,
            vx: (Math.random() - 0.5) * 22,
            vy: 6 + Math.random() * 20,
            life: 0,
            max: 1.3 + Math.random() * 1.4,
            r: (1 + Math.random() * 1.6) * (0.6 + f.sizeK * 0.4),
            color: f.color
          });
        }
        f.carry = Math.min(f.carry, 3);
      });

      for (let i = dust.length - 1; i >= 0; i -= 1) {
        const p = dust[i];
        p.life += dt;
        if (p.life >= p.max) {
          dust.splice(i, 1);
          continue;
        }
        p.vy += 26 * dt;
        p.vx *= Math.exp(-0.8 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const k = 1 - p.life / p.max;
        const r = p.r * (0.6 + 0.6 * k) * 1.8;
        ctx.globalAlpha = k * k * 0.9;
        ctx.drawImage(sprites[p.color], p.x - r, p.y - r, r * 2, r * 2);
      }

      if (running || dust.length) {
        requestAnimationFrame(frame);
      } else {
        window.removeEventListener("resize", resize);
        canvas.remove();
      }
    }

    requestAnimationFrame(frame);
  }

  App.butterflies = { play };
})(window.App = window.App || {});
