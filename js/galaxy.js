(function (App) {
  const canvas = document.getElementById("galaxy");
  const ctx = canvas.getContext("2d");
  const TAU = Math.PI * 2;
  const TINTS = ["255,255,255", "200,220,255", "255,235,210"];
  // Màu nền cũ (tím / xanh / hồng) đã tắt, bỏ dấu // để bật lại
  const BLOBS = [
    // [0.2, 0.25, 0.55, "110,70,220", 0.24],
    // [0.82, 0.2, 0.5, "60,120,255", 0.2],
    // [0.65, 0.82, 0.6, "220,80,170", 0.16],
    // [0.08, 0.85, 0.42, "60,200,230", 0.12]
  ];

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    stars: [],
    shooters: [],
    backdrop: null,
    glow: null,
    last: 0,
    clock: 0,
    nextShot: 2,
    running: false,
    resizeTimer: 0
  };

  const random = (min, max) => min + Math.random() * (max - min);
  const gaussian = () => Math.random() + Math.random() + Math.random() - 1.5;

  function createGlowSprite() {
    const sprite = document.createElement("canvas");
    sprite.width = 64;
    sprite.height = 64;
    const g = sprite.getContext("2d");
    const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.18, "rgba(220,235,255,0.8)");
    gradient.addColorStop(0.5, "rgba(160,190,255,0.18)");
    gradient.addColorStop(1, "rgba(160,190,255,0)");
    g.fillStyle = gradient;
    g.fillRect(0, 0, 64, 64);
    return sprite;
  }

  function createBackdrop(width, height, dpr) {
    const layer = document.createElement("canvas");
    layer.width = Math.round(width * dpr);
    layer.height = Math.round(height * dpr);
    const g = layer.getContext("2d");
    g.scale(dpr, dpr);

    // const base = g.createLinearGradient(0, 0, width, height);
    // base.addColorStop(0, "#03040d");
    // base.addColorStop(0.5, "#0a0821");
    // base.addColorStop(1, "#04050f");
    // g.fillStyle = base;
    g.fillStyle = "#000000";
    g.fillRect(0, 0, width, height);

    BLOBS.forEach(([x, y, size, rgb, alpha]) => {
      const radius = size * Math.max(width, height);
      const gradient = g.createRadialGradient(x * width, y * height, 0, x * width, y * height, radius);
      gradient.addColorStop(0, `rgba(${rgb},${alpha})`);
      gradient.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gradient;
      g.fillRect(0, 0, width, height);
    });

    for (let i = 0; i < 2600; i += 1) {
      const t = Math.random();
      const x = -0.1 * width + t * 1.2 * width;
      const y = height * (0.9 - t * 0.8) + gaussian() * height * 0.1;
      const size = random(0.4, 1.3);
      g.fillStyle = `rgba(210,220,255,${random(0.05, 0.32)})`;
      g.fillRect(x, y, size, size);
    }

    return layer;
  }

  function createStars(width, height) {
    const count = Math.round(Math.min(Math.max((width * height) / 5200, 120), 450));
    return Array.from({ length: count }, () => {
      const depth = Math.random();
      return {
        x: random(0, width),
        y: random(0, height),
        depth,
        radius: 0.35 + depth * 1.1,
        speed: 2 + depth * 9,
        phase: random(0, TAU),
        pulse: random(0.6, 2.4),
        glow: Math.random() < 0.07,
        tint: TINTS[Math.floor(Math.random() * TINTS.length)]
      };
    });
  }

  function spawnShooter() {
    const angle = (Math.PI / 180) * random(24, 46);
    const speed = random(700, 1200);
    state.shooters.push({
      x: state.width * random(0.25, 1),
      y: random(-20, state.height * 0.35),
      vx: -Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      length: random(120, 240),
      life: 0,
      maxLife: random(0.9, 1.5)
    });
  }

  function resize() {
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    canvas.width = Math.round(state.width * state.dpr);
    canvas.height = Math.round(state.height * state.dpr);
    state.backdrop = createBackdrop(state.width, state.height, state.dpr);
    state.stars = createStars(state.width, state.height);
    state.shooters = [];
  }

  function drawStars(dt) {
    state.stars.forEach((star) => {
      star.x -= star.speed * dt;
      star.y += star.speed * 0.25 * dt;
      if (star.x < -4) star.x = state.width + 4;
      if (star.y > state.height + 4) star.y = -4;

      const wave = 0.5 + 0.5 * Math.sin(state.clock * star.pulse + star.phase);
      const alpha = (0.35 + 0.65 * wave) * (0.4 + star.depth * 0.6);

      if (star.glow) {
        const size = 16 + star.depth * 18;
        ctx.globalAlpha = 0.25 + 0.55 * wave;
        ctx.drawImage(state.glow, star.x - size / 2, star.y - size / 2, size, size);
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = `rgba(${star.tint},${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, TAU);
      ctx.fill();
    });
  }

  function drawShooters(dt) {
    state.shooters = state.shooters.filter((shot) => {
      shot.life += dt;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      return shot.life < shot.maxLife && shot.x > -300 && shot.y < state.height + 300;
    });

    state.shooters.forEach((shot) => {
      const fade = 1 - Math.pow(shot.life / shot.maxLife, 3);
      const speed = Math.hypot(shot.vx, shot.vy);
      const tailX = shot.x - (shot.vx / speed) * shot.length;
      const tailY = shot.y - (shot.vy / speed) * shot.length;
      const gradient = ctx.createLinearGradient(tailX, tailY, shot.x, shot.y);
      gradient.addColorStop(0, "rgba(255,255,255,0)");
      gradient.addColorStop(1, `rgba(255,255,255,${fade})`);

      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(shot.x, shot.y);
      ctx.stroke();

      ctx.globalAlpha = fade;
      ctx.drawImage(state.glow, shot.x - 10, shot.y - 10, 20, 20);
      ctx.globalAlpha = 1;
    });
  }

  function frame(now) {
    if (!state.running) return;

    const dt = Math.min((now - state.last) / 1000, 0.05);
    state.last = now;
    state.clock += dt;

    if (state.clock >= state.nextShot) {
      spawnShooter();
      state.nextShot = state.clock + random(2.5, 7);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(state.backdrop, 0, 0);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    drawStars(dt);
    drawShooters(dt);

    requestAnimationFrame(frame);
  }

  function run() {
    if (state.running || state.paused) return;
    state.running = true;
    state.last = performance.now();
    requestAnimationFrame(frame);
  }

  function start() {
    state.glow = createGlowSprite();
    resize();
    run();

    window.addEventListener("resize", () => {
      clearTimeout(state.resizeTimer);
      state.resizeTimer = setTimeout(resize, 150);
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        state.running = false;
      } else {
        run();
      }
    });
  }

  // Dừng vẽ khi nền khác đang che kín
  function setPaused(value) {
    state.paused = value;
    if (value) state.running = false;
    else run();
  }

  App.galaxy = { start, setPaused };
})(window.App = window.App || {});
