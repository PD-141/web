// Lời chúc Giáng Sinh bằng hạt sáng ở trang chủ, hiển thị đến hết ngày 27/12/2026 (giờ Việt Nam).
(function (App) {
  const END = Date.parse("2026-12-28T00:00:00+07:00");
  const TITLE = "Chúc Mừng Giáng Sinh";
  const SUB = [
    "Dù bên bạn có nắng hay mưa,",
    "lòng có bão hay hoa,",
    "thì vẫn luôn chúc bạn",
    "một đời bình an, vạn điều dịu dàng."
  ];
  const FONT = "'Great Vibes', cursive";
  const original = App.announcements.showHomeNotice;
  // Nhớ trong phiên duyệt web: chuyển trang, quay lại, tải lại đều không chạy lại lời chúc
  const KEY = "pd.xmasGreeting";
  let played = false;
  try {
    played = sessionStorage.getItem(KEY) === "1";
  } catch (e) {
    played = false;
  }
  let active = false;

  const onHome = () => ["", "#home"].includes(window.location.hash);
  const clamp = (v) => Math.max(0, Math.min(1, v));

  function surface(w, h, scale) {
    const c = document.createElement("canvas");
    c.width = Math.ceil(w * scale);
    c.height = Math.ceil(h * scale);
    const x = c.getContext("2d");
    x.scale(scale, scale);
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = "#fff";
    return [c, x];
  }

  function sample(canvas, step) {
    const { width, height } = canvas;
    const data = canvas.getContext("2d").getImageData(0, 0, width, height).data;
    const points = [];
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        if (data[(y * width + x) * 4 + 3] > 120) points.push([x, y]);
      }
    }
    return points;
  }

  const sprites = ["191,228,255", "255,209,232", "255,230,168"].map((rgb) => {
    const [c, x] = surface(32, 32, 1);
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, `rgba(${rgb},0.9)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    return c;
  });

  async function play() {
    played = active = true;
    try {
      sessionStorage.setItem(KEY, "1");
    } catch (e) {
      // bỏ qua nếu trình duyệt chặn lưu phiên
    }
    if (App.butterflies) App.butterflies.play();
    const canvas = document.createElement("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `${TITLE}. ${SUB.join(" ")}`);
    canvas.className = "greeting-canvas";
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:9999;pointer-events:none;transition:background-color 1s";
    document.body.appendChild(canvas);

    await Promise.race([
      document.fonts.load(`100px ${FONT}`, TITLE),
      new Promise((resolve) => setTimeout(resolve, 2500))
    ]).catch(() => {});

    const w = window.innerWidth;
    const h = window.innerHeight;
    const small = w < 640;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    const [titleCanvas, tx] = surface(w, h, 1);
    const lines = small ? ["Chúc Mừng", "Giáng Sinh"] : [TITLE];
    tx.font = `100px ${FONT}`;
    const widest = Math.max(...lines.map((line) => tx.measureText(line).width));
    const size = Math.min(160, (100 * w * 0.86) / widest);
    const lineHeight = size * 1.2;
    const subSize = Math.max(15, Math.min(24, w / 48));

    const [subCanvas, sx] = surface(w, h, dpr);
    sx.font = `italic ${subSize}px system-ui, sans-serif`;
    const subLines = [];
    SUB.forEach((text) => {
      let row = "";
      text.split(" ").forEach((word) => {
        const next = `${row} ${word}`.trim();
        if (row && sx.measureText(next).width > w * 0.86) {
          subLines.push(row);
          row = word;
        } else {
          row = next;
        }
      });
      subLines.push(row);
    });

    const top = (h - lines.length * lineHeight - (subLines.length + 1) * subSize * 1.6) / 2;
    tx.font = `${size}px ${FONT}`;
    lines.forEach((line, i) => tx.fillText(line, w / 2, top + lineHeight * (i + 0.5)));
    const subTop = top + lines.length * lineHeight + subSize;
    sx.shadowColor = "#9cf";
    sx.shadowBlur = 10;
    subLines.forEach((line, i) => sx.fillText(line, w / 2, subTop + i * subSize * 1.6));

    const make = (x, y, radius) => {
      const px = still ? x : Math.random() * w;
      const py = still ? y : Math.random() * h;
      return {
        sx: px, sy: py, tx: x, ty: y, x: px, y: py, vx: 0, vy: 0,
        r: radius * (0.7 + Math.random() * 0.8),
        delay: Math.random() * 0.9,
        swirl: (Math.random() - 0.5) * 120,
        seed: Math.random() * 40,
        sprite: sprites[(Math.random() * sprites.length) | 0]
      };
    };

    let points = sample(titleCanvas, small ? 2 : 3);
    const limit = small ? 1800 : 3200;
    if (points.length > limit) {
      const keep = limit / points.length;
      points = points.filter(() => Math.random() < keep);
    }
    const particles = points.map(([x, y]) => make(x, y, small ? 2.6 : 3.4));

    let start = 0;
    let last = 0;
    let burst = 0;
    const events = ["pointerdown", "keydown", "wheel", "touchstart"];

    // Tan rã kiểu pháo hoa: hạt văng ra từ tâm nổ gần nhất rồi rơi và mờ dần.
    function dissolve() {
      if (burst) return;
      burst = performance.now();
      canvas.style.backgroundColor = "rgba(3,5,18,0)";
      sample(subCanvas, Math.round(4 * dpr)).forEach(([x, y]) => {
        const p = make(x / dpr, y / dpr, 2.2);
        p.x = p.tx;
        p.y = p.ty;
        particles.push(p);
      });
      if (still) return;
      const centers = [0.15, 0.32, 0.5, 0.68, 0.85].map((f) => [w * f, top + lines.length * lineHeight * (0.3 + Math.random() * 0.4)]);
      particles.forEach((p) => {
        const [cx, cy] = centers.reduce((a, b) => (Math.abs(b[0] - p.x) < Math.abs(a[0] - p.x) ? b : a));
        const angle = Math.atan2(p.y - cy, p.x - cx) + (Math.random() - 0.5) * 0.9;
        const speed = 60 + Math.random() * 340;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed;
      });
    }

    function onResize() {
      if (window.innerWidth !== w) dissolve();
    }

    function finish() {
      events.forEach((type) => window.removeEventListener(type, dissolve, true));
      window.removeEventListener("resize", onResize);
      canvas.remove();
      active = false;
      if (onHome()) original();
    }

    function draw(p, alpha) {
      ctx.globalAlpha = clamp(alpha);
      ctx.drawImage(p.sprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }

    function frame(now) {
      if (!start) start = last = now;
      const t = (now - start) / 1000;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (!burst && (t > 7.5 || !onHome())) dissolve();

      // Khi đang nổ thì xóa dần để tạo vệt đuôi.
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = burst ? 0.28 : 1;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";

      if (burst) {
        const age = Math.max(0, (now - burst) / 1000);
        if (age > 1.8) return finish();
        const drag = Math.exp(-2.2 * dt);
        particles.forEach((p) => {
          p.vx *= drag;
          p.vy = p.vy * drag + (still ? 0 : 150 * dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          draw(p, (1 - age / 1.8) * (0.6 + 0.4 * Math.sin(now / 60 + p.seed)));
        });
      } else {
        particles.forEach((p) => {
          const k = clamp((t - p.delay) / 1.9);
          const e = 1 - Math.pow(1 - k, 3);
          p.x = p.sx + (p.tx - p.sx) * e + Math.sin(k * Math.PI) * p.swirl;
          p.y = p.sy + (p.ty - p.sy) * e;
          draw(p, clamp(t * 2) * (0.75 + 0.25 * Math.sin(t * 2.4 + p.seed)));
        });
        ctx.globalAlpha = clamp(t - 2.2);
        ctx.drawImage(subCanvas, 0, 0, w, h);
      }
      requestAnimationFrame(frame);
    }

    canvas.style.backgroundColor = "rgba(3,5,18,0.7)";
    window.addEventListener("resize", onResize);
    setTimeout(() => {
      if (canvas.isConnected) events.forEach((type) => window.addEventListener(type, dissolve, { capture: true, passive: true }));
    }, 700);
    requestAnimationFrame(frame);
  }

  // Lời chúc chạy trước, bảng thông báo trang chủ hiện sau khi lời chúc tan.
  App.announcements.showHomeNotice = function () {
    if (active) return;
    if (!played && Date.now() < END) {
      play();
      return;
    }
    original();
  };
})(window.App = window.App || {});
