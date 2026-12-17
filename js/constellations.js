// 12 chòm sao hoàng đạo hiện ngẫu nhiên trên nền trời:
// sao bật sáng -> tơ mỏng nối lần lượt -> hạt vẽ dần hình biểu tượng -> tan ra
(function (App) {
  const TAU = Math.PI * 2;

  // stars: toạ độ trong khung 100x100; links: thứ tự nối (chỉ số sao); art: nét vẽ biểu tượng (SVG path)
  const SIGNS = [
    { name: "Bạch Dương", stars: [[12, 58], [30, 34], [50, 48], [70, 34], [88, 58]], links: "0-1-2-3-4",
      art: "M50 84 C44 62 44 40 34 30 C22 18 6 28 10 44 C13 56 28 56 30 44 M50 84 C56 62 56 40 66 30 C78 18 94 28 90 44 C87 56 72 56 70 44 M44 84 Q50 92 56 84" },
    { name: "Kim Ngưu", stars: [[10, 14], [32, 40], [42, 62], [50, 76], [62, 58], [70, 38], [90, 14]], links: "0-1-2-3-4-5-6",
      art: "M12 12 C14 36 26 40 36 38 Q50 32 64 38 C74 40 86 36 88 12 M36 38 C26 46 28 56 34 58 C36 74 40 88 50 88 C60 88 64 74 66 58 C72 56 74 46 64 38 M36 46 L22 48 Q26 56 34 54 M64 46 L78 48 Q74 56 66 54 M40 55 h6 M54 55 h6 M44 76 h2 M54 76 h2" },
    { name: "Song Tử", stars: [[28, 12], [30, 42], [20, 88], [42, 86], [70, 44], [72, 12], [58, 86], [82, 88]], links: "0-1-2,1-3,1-4-5,4-6,4-7",
      art: "M20 24 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M60 24 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M30 35 V64 L20 90 M30 64 L42 90 M70 35 V64 L58 90 M70 64 L80 90 M14 58 L30 42 L50 56 L70 42 L86 58" },
    { name: "Cự Giải", stars: [[16, 20], [36, 46], [50, 56], [66, 46], [84, 20], [50, 86]], links: "0-1-2-3-4,2-5",
      art: "M28 62 C30 40 70 40 72 62 C70 80 30 80 28 62 M32 50 C14 46 8 30 18 18 C24 14 28 20 24 26 L34 24 C38 34 30 40 22 34 M68 50 C86 46 92 30 82 18 C76 14 72 20 76 26 L66 24 C62 34 70 40 78 34 M30 68 L14 76 L10 86 M36 76 L26 90 M70 68 L86 76 L90 86 M64 76 L74 90 M42 46 L40 38 M58 46 L60 38" },
    { name: "Sư Tử", stars: [[30, 18], [18, 34], [28, 52], [44, 44], [58, 56], [84, 50], [72, 80], [46, 74]], links: "0-1-2-3-4-5-6-7-4",
      art: "M14 40 L8 28 L20 28 L20 14 L32 20 L40 8 L46 20 L60 16 L56 30 L68 36 L56 44 L62 58 L48 56 L44 68 L34 58 L22 64 L24 50 Z M26 34 C28 22 46 24 46 38 C46 50 28 52 26 34 M32 36 h2 M40 36 h2 M34 44 l3 3 l3 -3 M50 62 C66 56 82 66 80 84 M44 68 L42 88 h8 M80 84 L84 90 h-12 M62 74 L60 90 h8 M76 62 C96 58 96 34 86 30 C82 24 90 18 94 24" },
    { name: "Xử Nữ", stars: [[50, 10], [44, 32], [20, 46], [50, 52], [78, 40], [34, 78], [68, 82]], links: "0-1-2,1-3-4,3-5,3-6",
      art: "M40 18 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M41 14 C28 22 34 42 24 52 M59 14 C72 22 66 42 76 52 M46 29 L42 54 L26 90 Q50 96 74 90 L58 54 L54 29 M44 36 L28 52 L40 56 M56 36 L72 46 L82 24 M82 24 l-6 -4 M82 24 l6 -4 M80 32 l-7 -3 M80 32 l8 -1" },
    { name: "Thiên Bình", stars: [[50, 12], [18, 30], [10, 62], [32, 62], [82, 30], [68, 62], [90, 62], [50, 86]], links: "0-1-2-3-1,0-4-5-6-4,0-7",
      art: "M50 12 V86 M32 90 Q50 80 68 90 Z M16 28 Q50 18 84 28 M46 12 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M18 28 L6 60 M18 28 L30 60 M4 60 Q18 78 32 60 Z M82 28 L70 60 M82 28 L94 60 M68 60 Q82 78 96 60 Z" },
    { name: "Thiên Yết", stars: [[12, 16], [22, 34], [36, 40], [44, 58], [46, 76], [62, 86], [80, 78], [84, 58]], links: "0-1-2-3-4-5-6-7",
      art: "M24 34 C32 24 46 32 42 44 C38 54 22 48 24 34 M26 30 C10 30 6 18 14 8 L18 16 L24 10 M40 28 C38 14 48 8 58 12 L50 16 L56 22 M40 46 C54 54 42 74 56 82 C72 92 90 78 84 58 M84 58 L76 62 M84 58 L92 66 M28 46 L16 54 M36 52 L28 66 M46 40 L60 40 M48 50 L62 56" },
    { name: "Nhân Mã", stars: [[14, 86], [34, 66], [50, 50], [88, 12], [64, 16], [84, 36], [20, 44], [56, 80]], links: "0-1-2-3-4,3-5,6-1-7",
      art: "M14 86 L86 14 M86 14 L68 18 M86 14 L82 32 M14 86 L12 74 M14 86 L26 88 M22 78 L20 66 M22 78 L34 80 M30 14 C70 18 84 50 84 82 M30 14 L84 82" },
    { name: "Ma Kết", stars: [[12, 18], [30, 36], [42, 64], [58, 84], [80, 70], [70, 46], [50, 40]], links: "0-1-2-3-4-5-6-1",
      art: "M30 32 C24 14 34 6 46 6 M38 30 C38 18 50 14 60 18 M30 32 C18 36 14 46 16 54 C24 58 32 52 36 46 M30 32 C40 28 46 34 46 42 C58 44 70 52 68 66 C66 80 50 80 52 68 C54 60 64 62 66 68 M68 66 C76 76 86 76 94 66 C92 80 94 88 98 92 C86 92 78 88 74 78 M36 46 C34 62 26 66 30 82 L22 88 M26 34 h2" },
    { name: "Bảo Bình", stars: [[14, 16], [34, 26], [52, 22], [46, 46], [28, 62], [52, 72], [72, 60], [88, 82]], links: "0-1-2-3-4-5-6-7",
      art: "M20 14 L46 8 M22 16 C8 30 16 50 34 50 C52 48 58 30 44 12 M20 22 C6 22 8 38 20 36 M46 46 C58 52 54 62 66 64 M10 70 q10 -9 20 0 t20 0 t20 0 t20 0 M10 86 q10 -9 20 0 t20 0 t20 0 t20 0" },
    { name: "Song Ngư", stars: [[14, 14], [24, 40], [28, 66], [50, 88], [68, 68], [78, 44], [86, 16]], links: "0-1-2-3-4-5-6",
      art: "M24 8 C8 22 8 46 24 62 C40 46 40 22 24 8 M24 62 L14 76 Q24 70 34 76 Z M20 22 h2 M76 92 C60 78 60 54 76 38 C92 54 92 78 76 92 M76 38 L66 24 Q76 30 86 24 Z M78 78 h2 M24 76 C34 94 62 40 76 24" }
  ];

  let canvas;
  let ctx;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let raf = 0;
  let clock = 0;
  let last = 0;
  let queue = [];
  const shows = [];
  const sprite = document.createElement("canvas");

  const random = (a, b) => a + Math.random() * (b - a);
  const clamp = (v) => Math.min(Math.max(v, 0), 1);
  const ease = (v) => v * v * (3 - 2 * v);

  function makeSprite() {
    sprite.width = sprite.height = 32;
    const g = sprite.getContext("2d");
    const glow = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, "rgba(255,255,255,1)");
    glow.addColorStop(0.2, "rgba(210,232,255,.85)");
    glow.addColorStop(1, "rgba(150,185,255,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, 32, 32);
  }

  // Rải hạt đều dọc theo nét vẽ, giữ thứ tự để hình hiện ra dần
  function sample(d) {
    const parts = d.split(/(?=M)/).map((part) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", part);
      return { path, length: path.getTotalLength() };
    });
    const total = parts.reduce((sum, p) => sum + p.length, 0);
    const step = total / 460;
    const points = [];
    parts.forEach(({ path, length }) => {
      for (let s = 0; s <= length; s += step) {
        const { x, y } = path.getPointAtLength(s);
        points.push({ x: x + random(-0.5, 0.5), y: y + random(-0.5, 0.5) });
      }
    });
    return points.map((p, i) => ({
      ...p,
      at: i / points.length,
      size: random(2.2, 5),
      phase: random(0, TAU),
      dx: random(-16, 16),
      dy: random(-22, 8)
    }));
  }

  function edges(links) {
    return links.split(",").flatMap((chain) => {
      const ids = chain.split("-").map(Number);
      return ids.slice(1).map((to, i) => [ids[i], to]);
    });
  }

  function nextSign() {
    if (!queue.length) queue = SIGNS.slice().sort(() => Math.random() - 0.5);
    return queue.pop();
  }

  // Đặt chòm sao ở hai bên trên màn rộng để không đè lên nội dung giữa trang
  function spawn(slot, delay) {
    const sign = nextSign();
    const wide = width > 900;
    const size = wide ? Math.min(Math.max(width * 0.2, 200), 300) : Math.min(width * 0.68, 280);
    const x = wide
      ? (slot === 0 ? random(16, Math.max(17, width * 0.24 - size * 0.6)) : random(Math.min(width - size - 17, width * 0.76 - size * 0.4), width - size - 16))
      : random(10, width - size - 10);
    const y = random(110, Math.max(111, height - size - 60));
    shows[slot] = { sign, size, x, y, start: clock + delay, edges: edges(sign.links), dots: sample(sign.art) };
  }

  function dot(x, y, size, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = Math.min(alpha, 1);
    ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
  }

  // Trả về true khi chòm sao đã tan hết
  function draw(show) {
    const t = clock - show.start;
    if (t < 0) return false;
    if (t > 15) return true;

    const { sign, size, x, y } = show;
    const k = size / 100;
    const gone = ease(clamp((t - 11.5) / 3.5));
    const fade = 1 - gone;
    const pos = sign.stars.map(([sx, sy]) => [x + sx * k, y + sy * k]);

    // Tơ mỏng nối lần lượt từng cặp sao
    const drawn = clamp((t - 1.6) / 3.4) * show.edges.length;
    ctx.globalAlpha = 0.6 * fade;
    ctx.strokeStyle = "#cfe4ff";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    show.edges.forEach(([a, b], i) => {
      const part = clamp(drawn - i);
      if (!part) return;
      const [ax, ay] = pos[a];
      const [bx, by] = pos[b];
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + (bx - ax) * part, ay + (by - ay) * part);
    });
    ctx.stroke();

    // Hạt hiện dần thành hình biểu tượng, sau đó bay tản ra
    const formed = clamp((t - 4.4) / 3.6);
    show.dots.forEach((p) => {
      const born = clamp((formed * 1.15 - p.at) / 0.15);
      if (!born) return;
      const twinkle = 0.65 + 0.35 * Math.sin(clock * 2.4 + p.phase);
      dot(x + (p.x + p.dx * gone) * k, y + (p.y + p.dy * gone) * k, p.size * (1.6 - born * 0.6), born * twinkle * fade * 0.85);
    });

    // Sao chính lấp lánh, có tia chữ thập
    pos.forEach(([px, py], i) => {
      const born = clamp((t - i * 0.18) / 0.8);
      if (!born) return;
      const twinkle = 0.75 + 0.25 * Math.sin(clock * 3 + i * 1.9);
      const r = 9 * twinkle;
      dot(px, py, 16 * twinkle, born * fade);
      ctx.globalAlpha = 0.7 * born * fade * twinkle;
      ctx.fillStyle = "#fff";
      ctx.fillRect(px - r, py - 0.4, r * 2, 0.8);
      ctx.fillRect(px - 0.4, py - r, 0.8, r * 2);
    });

    ctx.globalAlpha = 0.75 * clamp((t - 6) / 1.5) * fade;
    ctx.fillStyle = "#e8f2ff";
    ctx.font = "italic 15px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(sign.name, x + size / 2, y + size + 16);
    return false;
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += dt;
    ctx.clearRect(0, 0, width, height);
    const slots = width > 900 ? 2 : 1;
    shows.length = slots;
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < slots; i += 1) {
      if (!shows[i]) spawn(i, i * 6 + 0.5);
      if (draw(shows[i])) spawn(i, random(1, 3));
    }
    raf = requestAnimationFrame(frame);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function run() {
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function start() {
    canvas = document.getElementById("constellations");
    ctx = canvas.getContext("2d");
    makeSprite();
    resize();
    let lastWidth = width;
    window.addEventListener("resize", () => {
      resize();
      // Chỉ đặt lại vị trí khi đổi chiều rộng (thanh địa chỉ điện thoại co giãn chiều cao)
      if (width !== lastWidth) shows.length = 0;
      lastWidth = width;
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else run();
    });
    run();
  }

  App.constellations = { start };
})(window.App = window.App || {});
