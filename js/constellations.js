// 12 chòm sao hoàng đạo hiện ngẫu nhiên trên nền trời:
// sao bật sáng -> tơ mỏng nối lần lượt -> hạt tụ lại thành hình tượng trưng -> tan ra
// Hình nằm ở assets/images/zodiac/1.webp ... 12.webp, đúng thứ tự trong SIGNS
(function (App) {
  const TAU = Math.PI * 2;

  // stars: toạ độ trong khung 100x100; links: thứ tự nối (chỉ số sao)
  const SIGNS = [
    { name: "Bạch Dương", stars: [[12, 58], [30, 34], [50, 48], [70, 34], [88, 58]], links: "0-1-2-3-4" },
    { name: "Kim Ngưu", stars: [[10, 14], [32, 40], [42, 62], [50, 76], [62, 58], [70, 38], [90, 14]], links: "0-1-2-3-4-5-6" },
    { name: "Song Tử", stars: [[28, 12], [30, 42], [20, 88], [42, 86], [70, 44], [72, 12], [58, 86], [82, 88]], links: "0-1-2,1-3,1-4-5,4-6,4-7" },
    { name: "Cự Giải", stars: [[16, 20], [36, 46], [50, 56], [66, 46], [84, 20], [50, 86]], links: "0-1-2-3-4,2-5" },
    { name: "Sư Tử", stars: [[30, 18], [18, 34], [28, 52], [44, 44], [58, 56], [84, 50], [72, 80], [46, 74]], links: "0-1-2-3-4-5-6-7-4" },
    { name: "Xử Nữ", stars: [[50, 10], [44, 32], [20, 46], [50, 52], [78, 40], [34, 78], [68, 82]], links: "0-1-2,1-3-4,3-5,3-6" },
    { name: "Thiên Bình", stars: [[50, 12], [18, 30], [10, 62], [32, 62], [82, 30], [68, 62], [90, 62], [50, 86]], links: "0-1-2-3-1,0-4-5-6-4,0-7" },
    { name: "Bọ Cạp", stars: [[12, 16], [22, 34], [36, 40], [44, 58], [46, 76], [62, 86], [80, 78], [84, 58]], links: "0-1-2-3-4-5-6-7" },
    { name: "Nhân Mã", stars: [[14, 86], [34, 66], [50, 50], [88, 12], [64, 16], [84, 36], [20, 44], [56, 80]], links: "0-1-2-3-4,3-5,6-1-7" },
    { name: "Ma Kết", stars: [[12, 18], [30, 36], [42, 64], [58, 84], [80, 70], [70, 46], [50, 40]], links: "0-1-2-3-4-5-6-1" },
    { name: "Bảo Bình", stars: [[14, 16], [34, 26], [52, 22], [46, 46], [28, 62], [52, 72], [72, 60], [88, 82]], links: "0-1-2-3-4-5-6-7" },
    { name: "Song Ngư", stars: [[14, 14], [24, 40], [28, 66], [50, 88], [68, 68], [78, 44], [86, 16]], links: "0-1-2-3-4-5-6" }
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

  // Tải hình và lấy mẫu các điểm sáng để làm đích cho hạt
  function load(sign) {
    if (sign.art) return sign.art;
    const art = { img: new Image(), dots: [], ready: false };
    art.img.onload = () => {
      const w = 110;
      const h = Math.round((w * art.img.height) / art.img.width);
      const temp = document.createElement("canvas");
      temp.width = w;
      temp.height = h;
      const g = temp.getContext("2d");
      g.drawImage(art.img, 0, 0, w, h);
      const data = g.getImageData(0, 0, w, h).data;
      const bright = [];
      for (let i = 0; i < w * h; i += 1) {
        const light = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.5 + data[i * 4 + 2] * 0.2;
        if (light > 110) bright.push(i);
      }
      art.dots = Array.from({ length: Math.min(520, bright.length) }, () => {
        const i = bright[Math.floor(Math.random() * bright.length)];
        return {
          x: (i % w) / w,
          y: Math.floor(i / w) / h,
          at: Math.random(),
          size: random(2.2, 5),
          phase: random(0, TAU),
          dx: random(-0.16, 0.16),
          dy: random(-0.2, 0.1)
        };
      });
      art.ready = true;
    };
    art.img.src = `assets/images/zodiac/${SIGNS.indexOf(sign) + 1}.webp`;
    sign.art = art;
    return art;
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
    shows[slot] = { sign, size, x, y, start: clock + delay, edges: edges(sign.links), art: load(sign) };
  }

  function dot(x, y, size, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = Math.min(alpha, 1);
    ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
  }

  // Trả về true khi chòm sao đã tan hết
  function draw(show) {
    // Đợi hình tải xong mới bắt đầu
    if (!show.art.ready) {
      show.start = Math.max(show.start, clock);
      return false;
    }
    const t = clock - show.start;
    if (t < 0) return false;
    if (t > 15) return true;

    const { sign, size, x, y, art } = show;
    const k = size / 100;
    const gone = ease(clamp((t - 11.5) / 3.5));
    const fade = 1 - gone;
    const pos = sign.stars.map(([sx, sy]) => [x + sx * k, y + sy * k]);

    // Tơ mỏng nối lần lượt từng cặp sao
    const drawn = clamp((t - 1.6) / 3.4) * show.edges.length;
    // Tơ mờ bớt khi hình đã hiện để không rối
    ctx.globalAlpha = 0.6 * fade * (1 - 0.6 * clamp((t - 6) / 2));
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

    // Hạt bay vào đúng chỗ, hình hiện rõ dần, cuối cùng tan thành hạt
    const w = size * 1.3;
    const h = (w * art.img.height) / art.img.width;
    const left = x + (size - w) / 2;
    const top = y + (size - h) / 2;
    const solid = ease(clamp((t - 6.2) / 2.2)) * (1 - clamp((t - 11.5) / 1.8));
    if (solid > 0) {
      ctx.globalAlpha = 0.85 * solid;
      ctx.drawImage(art.img, left, top, w, h);
    }
    const formed = clamp((t - 4.2) / 3.2);
    art.dots.forEach((p) => {
      const born = ease(clamp((formed * 1.6 - p.at) / 0.6));
      if (!born) return;
      const away = 1 - born + gone;
      const twinkle = 0.6 + 0.4 * Math.sin(clock * 2.4 + p.phase);
      const alpha = born * twinkle * fade * (0.9 - 0.6 * solid);
      dot(left + (p.x + p.dx * away) * w, top + (p.y + p.dy * away) * h, p.size, alpha);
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
    ctx.fillText(sign.name, x + size / 2, y + size * 1.15 + 16);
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
