// 12 chòm sao hoàng đạo hiện ngẫu nhiên trên nền trời:
// sao bật sáng -> tơ mỏng nối lần lượt -> hạt tụ lại thành hình tượng trưng -> tan ra
// Hình tượng trưng là ký hiệu cung, vẽ bằng nét trong GLYPHS
(function (App) {
  const TAU = Math.PI * 2;

  // Toạ độ sao và đường nối dựng từ dữ liệu trời thật (d3-celestial, giấy phép BSD): bắc ở trên, đông bên trái
  // stars: [x, y, cấp sao] - toạ độ trong khung 100x100; links: thứ tự nối (chỉ số sao)
  const SIGNS = [
    { /* Bạch Dương */ stars: [[6.0,21.7,3.6],[71.7,50.0,2.0],[91.9,67.9,2.6],[94.0,78.3,3.9]],
      links: "0-1-2-3" },
    { /* Kim Ngưu */ stars: [[6.0,30.3,3.0],[45.8,45.7,0.9],[50.6,47.5,3.4],[56.5,48.2,3.6],[54.4,43.0,3.8],[50.7,38.4,3.5],[15.6,10.0,1.6],[69.3,56.8,3.4],[92.3,63.7,3.7],[67.9,74.7,3.9],[94.0,65.5,3.6],[86.4,90.0,4.3]],
      links: "0-1-2-3-4-5-6,3-7-8-9,8-10-11" },
    { /* Song Tử */ stars: [[94.0,48.2,3.3],[85.9,48.7,2.9],[64.7,38.5,3.1],[38.7,16.7,4.4],[17.3,8.8,1.6],[6.0,24.7,1.2],[14.6,30.2,4.1],[29.1,52.1,3.5],[45.1,58.4,4.0],[72.3,75.9,1.9],[64.8,91.2,3.4],[30.6,75.5,3.6]],
      links: "0-1-2-3-4-5-6-7-8-9-10,7-11" },
    { /* Cự Giải */ stars: [[26.6,82.1,4.3],[42.0,53.9,3.9],[43.5,39.0,4.7],[40.2,6.0,4.0],[73.4,94.0,3.5]],
      links: "0-1-2-3,1-4" },
    { /* Sư Tử */ stars: [[79.7,71.4,1.4],[80.0,56.9,3.5],[70.8,47.9,2.0],[32.7,45.1,2.6],[6.0,61.0,2.1],[31.7,60.4,3.3],[72.8,37.2,3.4],[88.8,28.6,3.9],[94.0,35.0,3.0]],
      links: "0-1-2-3-4-5-0,2-6-7-8" },
    { /* Xử Nữ */ stars: [[94.0,36.7,4.0],[91.7,46.3,3.6],[77.3,51.1,3.9],[66.7,52.6,2.7],[53.0,60.5,4.4],[45.7,71.4,1.0],[21.1,61.6,4.1],[7.7,61.2,3.9],[56.7,28.6,2.9],[59.9,43.2,3.4],[41.1,51.0,3.4],[28.0,46.8,4.2],[6.0,46.0,3.7]],
      links: "0-1-2-3-4-5-6-7,8-9-3,4-10-11-12" },
    { /* Thiên Bình */ stars: [[59.2,74.6,3.2],[73.8,35.3,2.8],[46.9,6.0,2.6],[27.6,29.5,3.9],[27.5,86.9,3.6],[26.2,94.0,3.7]],
      links: "0-1-2-3-4-5,1-3" },
    { /* Bọ Cạp */ stars: [[92.3,30.5,2.9],[92.4,17.2,2.3],[88.8,6.0,2.6],[73.4,27.0,2.9],[66.3,29.8,1.1],[60.6,36.3,2.8],[48.9,59.0,2.3],[47.7,73.1,3.0],[45.9,89.4,3.6],[33.9,93.2,3.3],[16.4,94.0,1.9],[7.6,84.2,3.0],[10.7,79.6,2.4],[16.4,71.5,1.6]],
      links: "0-1-2,1-3-4-5-6-7-8-9-10-11-12-13" },
    { /* Nhân Mã */ stars: [[77.3,71.4,3.1],[73.9,63.6,1.8],[77.2,49.8,2.7],[73.6,35.9,2.8],[84.7,23.2,3.8],[38.2,94.0,4.0],[36.9,82.0,4.0],[49.5,48.7,2.6],[61.1,40.0,3.2],[18.9,87.6,4.1],[13.5,67.5,4.4],[12.9,39.5,4.7],[25.8,34.1,4.6],[33.7,32.5,5.0],[40.6,34.6,4.9],[54.6,37.7,2.0],[87.1,52.7,3.0],[46.6,41.9,3.3],[48.1,23.7,3.8],[44.4,21.5,2.9],[38.6,15.2,4.9],[35.6,11.9,3.9],[35.3,6.0,4.5],[53.1,21.7,3.5],[55.5,26.8,4.9]],
      links: "0-1-2-3-4,5-6-7-8-3,9-10-11-12-13-14-15-8-2-16-1-7-17-15-18-19-20-21-22,18-23-24-15" },
    { /* Ma Kết */ stars: [[94.0,21.3,4.3],[90.2,30.4,3.0],[81.9,42.4,4.8],[64.6,72.1,4.1],[59.3,78.7,4.1],[26.9,60.8,3.8],[6.0,36.3,2.9],[12.9,38.1,3.7],[30.3,38.0,4.3],[46.1,39.4,4.1]],
      links: "0-1-2-3-4-5-6-7-8-9-0" },
    { /* Bảo Bình */ stars: [[94.0,50.5,3.8],[91.4,49.2,4.7],[71.5,41.2,2.9],[54.0,30.0,3.0],[45.8,32.2,3.9],[42.1,29.4,3.6],[38.7,29.6,4.0],[30.0,45.1,3.7],[17.1,48.7,4.4],[22.5,73.5,3.7],[53.4,57.9,4.3],[48.2,45.3,4.2],[43.9,26.5,4.8],[15.7,71.7,4.0],[6.0,67.5,4.8]],
      links: "0-1-2-3-4-5-6-7-8-9,2-10,3-11,5-12,13-8-14" },
    { /* Song Ngư */ stars: [[31.4,32.7,4.7],[32.8,21.7,4.5],[29.1,27.2,4.7],[32.1,39.8,4.7],[22.2,50.6,3.6],[14.9,62.6,4.3],[6.0,75.0,3.8],[10.3,74.3,4.6],[16.5,69.9,4.5],[22.1,68.8,4.8],[30.2,66.2,5.2],[35.4,65.7,4.3],[42.3,66.4,4.4],[66.3,67.6,4.0],[75.8,69.7,4.1],[81.7,68.0,4.3],[85.6,69.9,5.0],[87.3,74.0,3.7],[82.6,78.3,5.0],[75.0,77.4,4.5],[72.8,74.1,5.0],[94.0,72.6,4.5]],
      links: "0-1-2-0-3-4-5-6-7-8-9-10-11-12-13-14-15-16-17-18-19-20-14,17-21" }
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

  // Ký hiệu 12 cung (vẽ trong khung 100x100), đúng thứ tự trong SIGNS
  const GLYPHS = [
    "M50 86 V40 C50 22 40 14 29 16 C16 19 14 38 28 44 M50 40 C50 22 60 14 71 16 C84 19 86 38 72 44",
    "M26 14 C36 14 38 40 50 40 C62 40 64 14 74 14 M50 40 a23 23 0 1 0 0.1 0",
    "M20 16 Q50 30 80 16 M20 84 Q50 70 80 84 M36 23 V77 M64 23 V77",
    "M86 30 C68 14 34 16 16 36 M30 29 a11 11 0 1 0 0.1 0 M14 70 C32 86 66 84 84 64 M70 49 a11 11 0 1 0 0.1 0",
    "M32 54 a12 12 0 1 0 0.1 0 M42 62 C40 46 30 32 38 22 C48 8 70 16 68 34 C66 50 54 62 60 76 C64 86 76 86 82 76",
    "M14 28 Q22 18 24 34 V76 M24 36 C30 18 42 18 42 36 V76 M42 36 C48 18 60 18 60 36 V70 C60 82 68 88 76 90 M60 48 C72 34 86 42 82 56 C78 70 68 78 52 86",
    "M14 82 H86 M14 66 H36 C22 52 26 22 50 22 C74 22 78 52 64 66 H86",
    "M12 28 Q20 18 22 34 V74 M22 36 C28 18 40 18 40 36 V74 M40 36 C46 18 58 18 58 36 V66 C58 80 70 80 86 74 M76 64 L88 73 L78 84",
    "M18 82 L82 18 M52 18 H82 V48 M28 46 L54 72",
    "M14 22 Q26 18 28 34 L36 70 L46 34 C50 18 66 22 66 40 C66 56 62 66 62 76 C62 92 40 92 42 80 M62 66 C68 52 88 56 86 70 C84 84 68 84 62 74",
    "M12 42 L28 28 L40 42 L56 28 L68 42 L86 28 M12 72 L28 58 L40 72 L56 58 L68 72 L86 58",
    "M24 14 C44 32 44 68 24 86 M76 14 C56 32 56 68 76 86 M18 50 H82"
  ];

  // Vẽ ký hiệu phát sáng ra ảnh đệm rồi lấy mẫu các điểm làm đích cho hạt
  function load(sign) {
    if (sign.art) return sign.art;
    const img = document.createElement("canvas");
    img.width = img.height = 320;
    const pen = img.getContext("2d");
    pen.translate(64, 64);
    pen.scale(1.92, 1.92);
    pen.lineCap = pen.lineJoin = "round";
    const path = new Path2D(GLYPHS[SIGNS.indexOf(sign)]);
    pen.shadowColor = "#8a6cff";
    pen.shadowBlur = 22;
    pen.strokeStyle = "#b3a2ff";
    pen.lineWidth = 3.2;
    pen.stroke(path);
    pen.shadowBlur = 8;
    pen.strokeStyle = "#e6e0ff";
    pen.lineWidth = 1.4;
    pen.stroke(path);
    const art = { img, dots: [] };
    const w = 110;
    const h = Math.round((w * art.img.height) / art.img.width);
    const temp = document.createElement("canvas");
    temp.width = w;
    temp.height = h;
    const g = temp.getContext("2d");
    g.drawImage(img, 0, 0, w, h);
    const data = g.getImageData(0, 0, w, h).data;
    const bright = [];
    for (let i = 0; i < w * h; i += 1) {
      const light = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.5 + data[i * 4 + 2] * 0.2;
      if (data[i * 4 + 3] > 150 && light > 110) bright.push(i);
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
    const t = clock - show.start;
    if (t < 0) return false;
    if (t > 15) return true;

    const { sign, size, x, y, art } = show;
    const k = size / 100;
    const gone = ease(clamp((t - 11.5) / 3.5));
    const fade = 1 - gone;
    const pos = sign.stars.map(([sx, sy, mag]) => [x + sx * k, y + sy * k, mag]);

    // Tơ mỏng nối lần lượt từng cặp sao
    const drawn = clamp((t - 1.6) / 3.4) * show.edges.length;
    // Tơ mờ bớt khi hình đã hiện để không rối
    ctx.globalAlpha = 0.6 * fade * (1 - 0.3 * clamp((t - 6) / 2));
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
      ctx.globalAlpha = 0.42 * solid; // mờ để hoà vào nền trời
      ctx.drawImage(art.img, left, top, w, h);
    }
    const formed = clamp((t - 4.2) / 3.2);
    art.dots.forEach((p) => {
      const born = ease(clamp((formed * 1.6 - p.at) / 0.6));
      if (!born) return;
      const away = 1 - born + gone;
      const twinkle = 0.6 + 0.4 * Math.sin(clock * 2.4 + p.phase);
      const alpha = born * twinkle * fade * (0.55 - 0.42 * solid);
      dot(left + (p.x + p.dx * away) * w, top + (p.y + p.dy * away) * h, p.size, alpha);
    });

    // Sao chính lấp lánh, có tia chữ thập
    pos.forEach(([px, py, mag], i) => {
      // Sao càng sáng (cấp sao càng nhỏ) thì vẽ càng to
      const scale = Math.min(Math.max(1.35 - mag * 0.17, 0.5), 1.15);
      const born = clamp((t - (i / pos.length) * 1.6) / 0.8);
      if (!born) return;
      const twinkle = 0.75 + 0.25 * Math.sin(clock * 3 + i * 1.9);
      const r = 9 * twinkle * scale;
      dot(px, py, 16 * twinkle * scale, born * fade);
      ctx.globalAlpha = 0.7 * born * fade * twinkle;
      ctx.fillStyle = "#fff";
      ctx.fillRect(px - r, py - 0.4, r * 2, 0.8);
      ctx.fillRect(px - 0.4, py - r, 0.8, r * 2);
    });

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
