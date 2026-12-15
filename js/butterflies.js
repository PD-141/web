(function (App) {
  const TAU = Math.PI * 2;
  const COUNT = 8;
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

  function ellipse(list, cx, cy, rx, ry, rot, count) {
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * TAU;
      const r = i % 2 ? 1 : Math.sqrt(Math.random());
      const ex = Math.cos(a) * rx * r;
      const ey = Math.sin(a) * ry * r;
      list.push([cx + ex * cos - ey * sin, cy + ex * sin + ey * cos, 0.7 + Math.random() * 0.6]);
    }
  }

  function makeWing() {
    const list = [];
    ellipse(list, 0.52, -0.32, 0.52, 0.36, -0.55, 84);
    ellipse(list, 0.36, 0.3, 0.34, 0.28, 0.5, 54);
    return list;
  }

  function play() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:9998;pointer-events:none";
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

    const size = Math.max(20, Math.min(42, Math.min(w, h) * 0.058));
    const flyers = [];
    for (let i = 0; i < COUNT; i += 1) {
      const color = i % PALETTE.length;
      flyers.push({
        color,
        wing: makeWing(),
        delay: 0.8 + i * 0.85 + Math.random() * 0.5,
        duration: 7 + Math.random() * 3,
        x0: -50 + Math.random() * w * 0.16,
        y0: h * (0.84 + Math.random() * 0.14) + 40,
        x1: w * (0.84 + Math.random() * 0.14) + 50,
        y1: -50 + Math.random() * h * 0.16,
        sway: (0.04 + Math.random() * 0.05) * h,
        waves: 2 + Math.random() * 2,
        seed: Math.random() * TAU,
        rate: 11 + Math.random() * 5,
        scale: size * (0.8 + Math.random() * 0.5),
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
        f.flap = Math.abs(Math.cos(t * f.rate + f.seed));

        const cos = Math.cos(f.angle);
        const sin = Math.sin(f.angle);
        const sprite = sprites[f.color];
        const place = (lx, ly) => [x + (lx * cos - ly * sin) * f.scale, y + (lx * sin + ly * cos) * f.scale];

        f.wing.forEach(([lx, ly, k]) => {
          const px = lx * (0.12 + 0.88 * f.flap);
          [1, -1].forEach((side) => {
            const [sx, sy] = place(px * side, ly);
            const r = 1.7 * k * (f.scale / 22);
            ctx.globalAlpha = f.alpha * (0.55 + 0.45 * f.flap);
            ctx.drawImage(sprite, sx - r, sy - r, r * 2, r * 2);
          });
        });

        for (let i = -4; i <= 4; i += 1) {
          const [bx, by] = place(0, i * 0.09);
          const r = 1.8 * (f.scale / 22);
          ctx.globalAlpha = f.alpha;
          ctx.drawImage(sprites[f.color], bx - r, by - r, r * 2, r * 2);
        }

        f.carry += dt * 46;
        while (f.carry >= 1 && dust.length < 1600) {
          f.carry -= 1;
          const [lx, ly] = f.wing[(Math.random() * f.wing.length) | 0];
          const [dx, dy] = place(lx * f.flap * (Math.random() < 0.5 ? 1 : -1), ly);
          dust.push({
            x: dx,
            y: dy,
            vx: (Math.random() - 0.5) * 22,
            vy: 6 + Math.random() * 20,
            life: 0,
            max: 1.3 + Math.random() * 1.4,
            r: 1 + Math.random() * 1.6,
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
