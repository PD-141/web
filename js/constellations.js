// 12 chòm sao hoàng đạo hiện ngẫu nhiên trên nền trời:
// sao bật sáng -> tơ mỏng nối lần lượt -> hạt vẽ dần hình biểu tượng -> tan ra
(function (App) {
  const TAU = Math.PI * 2;

  // stars: toạ độ trong khung 100x100; links: thứ tự nối (chỉ số sao); art: nét vẽ con vật/nhân vật tượng trưng (SVG path, chỉ dùng lệnh M tuyệt đối)
  const SIGNS = [
    { name: "Bạch Dương", stars: [[12, 58], [30, 34], [50, 48], [70, 34], [88, 58]], links: "0-1-2-3-4",
      art: "M30 34 C24 28 14 34 8 46 C6 51 10 55 15 53 L22 52 C25 56 29 57 31 56 M30 34 C36 26 48 28 48 38 C48 47 36 49 33 42 C31 37 37 33 41 37 C43 40 40 43 38 41 M45 33 C56 30 70 30 80 38 C88 40 90 46 86 50 C88 58 84 64 80 66 M31 56 C32 64 38 68 44 68 C52 72 64 70 70 64 C74 68 78 68 80 66 M36 65 L30 76 L34 88 L39 88 L36 77 L44 69 M50 70 L48 80 L50 90 L55 90 L54 80 L57 70 M70 64 L68 76 L62 87 L67 89 L74 77 L76 68 M80 66 L84 76 L81 89 L86 89 L90 76 L86 60 M16 46 C17 44 19 44 20 46 M8 46 C11 48 13 49 15 49 M28 36 C24 38 22 42 25 43 C28 42 29 39 30 37" },
    { name: "Kim Ngưu", stars: [[10, 14], [32, 40], [42, 62], [50, 76], [62, 58], [70, 38], [90, 14]], links: "0-1-2-3-4-5-6",
      art: "M22 40 C30 28 42 24 52 30 C64 34 78 32 86 38 C92 42 92 50 88 56 M22 40 C16 42 10 50 8 60 C6 68 12 72 18 70 C22 70 25 66 25 62 C30 60 32 56 32 52 M20 42 C12 40 6 32 8 22 C10 30 16 34 24 36 M26 38 C32 36 38 30 36 20 C34 28 28 32 22 34 M24 42 C30 40 34 42 34 46 C30 48 26 46 24 42 M15 53 h3 M9 64 h2 M14 66 h2 M32 52 C32 62 36 68 40 70 C50 74 62 66 70 64 C74 68 80 68 84 64 M38 69 L34 80 L34 90 L40 90 L41 81 L46 71 M48 72 L50 82 L46 90 L52 90 L56 81 L56 70 M70 64 L68 76 L64 90 L70 90 L74 78 L77 67 M84 64 L86 76 L84 90 L90 90 L92 76 L88 56 M87 38 C96 40 96 54 94 68 C92 72 94 78 97 76 C99 72 97 68 94 68" },
    { name: "Song Tử", stars: [[28, 12], [30, 42], [20, 88], [42, 86], [70, 44], [72, 12], [58, 86], [82, 88]], links: "0-1-2,1-3,1-4-5,4-6,4-7",
      art: "M33 14 C33 7 43 7 43 14 C43 22 33 22 33 14 M32 12 C32 2 46 3 46 14 C47 24 42 30 46 38 C38 36 36 28 39 22 M35 21 L34 26 C28 27 25 32 26 38 L30 46 C28 52 24 56 23 62 L18 88 L14 92 L22 92 L30 66 L34 58 M40 22 L41 26 C46 28 46 34 43 40 L41 46 C43 52 46 56 45 64 L42 90 L48 92 L40 93 L37 66 L34 58 M28 32 C22 40 18 48 16 58 L19 60 C22 52 26 44 31 39 M42 32 C46 36 48 40 50 44 M30 46 C34 48 38 48 41 46 M 67.0 14 C 67.0 7 57.0 7 57.0 14 C 57.0 22 67.0 22 67.0 14 M 68.0 12 C 68.0 2 54.0 3 54.0 14 C 53.0 24 58.0 30 54.0 38 C 62.0 36 64.0 28 61.0 22 M 65.0 21 L 66.0 26 C 72.0 27 75.0 32 74.0 38 L 70.0 46 C 72.0 52 76.0 56 77.0 62 L 82.0 88 L 86.0 92 L 78.0 92 L 70.0 66 L 66.0 58 M 60.0 22 L 59.0 26 C 54.0 28 54.0 34 57.0 40 L 59.0 46 C 57.0 52 54.0 56 55.0 64 L 58.0 90 L 52.0 92 L 60.0 93 L 63.0 66 L 66.0 58 M 72.0 32 C 78.0 40 82.0 48 84.0 58 L 81.0 60 C 78.0 52 74.0 44 69.0 39 M 58.0 32 C 54.0 36 52.0 40 50.0 44 M 70.0 46 C 66.0 48 62.0 48 59.0 46" },
    { name: "Cự Giải", stars: [[16, 20], [36, 46], [50, 56], [66, 46], [84, 20], [50, 86]], links: "0-1-2-3-4,2-5",
      art: "M50 44 C64 44 72 50 70 59 C68 68 60 73 50 73 C40 73 32 68 30 59 C28 50 36 44 50 44 M40 52 C44 55 56 55 60 52 M44 66 C48 68 52 68 56 66 M36 52 C28 50 20 44 20 34 C12 32 8 22 14 13 C18 7 26 8 29 13 L22 20 L31 19 C34 26 30 33 25 34 C26 40 31 45 39 47 M33 56 C24 52 16 52 10 58 L4 70 C11 62 17 58 23 59 L32 61 M33 62 C24 62 16 66 13 74 L11 87 C17 76 22 70 28 69 L36 67 M37 67 C30 70 25 76 25 82 L27 93 C30 82 34 76 42 71 M43 46 L41 37 M41 34 C44 34 44 38 41 38 C38 38 38 34 41 34 M 64.0 52 C 72.0 50 80.0 44 80.0 34 C 88.0 32 92.0 22 86.0 13 C 82.0 7 74.0 8 71.0 13 L 78.0 20 L 69.0 19 C 66.0 26 70.0 33 75.0 34 C 74.0 40 69.0 45 61.0 47 M 67.0 56 C 76.0 52 84.0 52 90.0 58 L 96.0 70 C 89.0 62 83.0 58 77.0 59 L 68.0 61 M 67.0 62 C 76.0 62 84.0 66 87.0 74 L 89.0 87 C 83.0 76 78.0 70 72.0 69 L 64.0 67 M 63.0 67 C 70.0 70 75.0 76 75.0 82 L 73.0 93 C 70.0 82 66.0 76 58.0 71 M 57.0 46 L 59.0 37 M 59.0 34 C 56.0 34 56.0 38 59.0 38 C 62.0 38 62.0 34 59.0 34" },
    { name: "Sư Tử", stars: [[30, 18], [18, 34], [28, 52], [44, 44], [58, 56], [84, 50], [72, 80], [46, 74]], links: "0-1-2-3-4-5-6-7-4",
      art: "M74 18 C70 14 64 16 64 21 C56 20 52 28 56 33 C50 37 51 45 57 47 C55 55 62 60 68 57 C70 64 78 62 80 56 M74 18 C80 14 88 18 89 26 C95 30 97 36 94 40 C96 44 92 48 87 46 C84 50 80 50 78 47 M74 18 C73 14 77 11 80 15 M80 28 h3 M94 38 L90 39 L90 43 M87 46 L84 43 M75 22 C68 26 66 36 70 42 C72 46 76 48 78 47 M57 40 C46 40 34 36 24 40 C16 42 14 50 16 56 C14 64 18 68 16 74 L12 86 L20 88 L22 82 L27 72 L30 62 M30 62 C40 60 50 62 58 56 M28 58 C34 64 32 72 30 78 L30 88 L38 88 L36 80 L40 62 M62 58 L62 74 L60 88 L68 88 L70 78 L70 62 M76 60 L80 74 L82 86 L90 86 L86 80 L82 58 M20 42 C6 38 2 52 8 62 C10 68 8 74 4 76 C10 80 16 74 12 68 C6 56 10 46 18 48" },
    { name: "Xử Nữ", stars: [[50, 10], [44, 32], [20, 46], [50, 52], [78, 40], [34, 78], [68, 82]], links: "0-1-2,1-3-4,3-5,3-6",
      art: "M45 14 C45 6 57 6 57 14 C57 23 45 23 45 14 M44 12 C44 2 60 2 61 14 C63 26 72 30 70 42 C68 50 76 54 80 60 C70 60 62 52 63 42 C63 34 57 30 55 24 M44 14 C40 22 46 28 40 34 M48 22 L48 27 C42 28 38 31 38 36 L42 46 C42 50 39 54 39 60 C38 70 42 78 40 92 L46 93 M54 22 L54 27 C59 29 61 33 58 38 L55 46 C57 52 62 56 61 64 C60 74 52 80 52 92 L46 93 M46 93 C48 80 48 70 49 60 M39 36 C32 40 28 48 30 56 L40 60 L41 58 L34 53 C34 48 37 44 41 42 M58 36 C64 40 66 46 72 46 C76 44 80 40 82 36 C82 40 80 46 74 50 C66 52 61 46 56 42 M42 46 C46 48 52 48 55 46" },
    { name: "Thiên Bình", stars: [[50, 12], [18, 30], [10, 62], [32, 62], [82, 30], [68, 62], [90, 62], [50, 86]], links: "0-1-2-3-1,0-4-5-6-4,0-7",
      art: "M50 8 C54 8 54 16 50 16 C46 16 46 8 50 8 M48 16 L47 34 C44 38 47 42 48 44 L47 76 C44 80 45 82 40 84 L34 86 L34 90 L66 90 L66 86 L60 84 C55 82 56 80 53 76 L52 44 C53 42 56 38 53 34 L52 16 M47 28 C38 22 30 34 18 30 C14 29 14 25 18 25 C21 26 20 29 18 30 M53 28 C62 22 70 34 82 30 C86 29 86 25 82 25 C79 26 80 29 82 30 M18 30 L5 62 M18 30 L31 62 M18 30 L18 62 M3 62 L33 62 C31 76 5 76 3 62 M82 30 L69 62 M82 30 L95 62 M82 30 L82 62 M67 62 L97 62 C95 76 69 76 67 62 M38 94 L62 94" },
    { name: "Thiên Yết", stars: [[12, 16], [22, 34], [36, 40], [44, 58], [46, 76], [62, 86], [80, 78], [84, 58]], links: "0-1-2-3-4-5-6-7",
      art: "M30 28 C38 24 46 30 46 38 C44 46 32 46 28 40 C24 34 26 30 30 28 M32 30 C24 28 16 26 16 18 C8 18 6 8 14 4 L13 12 L20 6 C26 10 24 18 20 19 C22 23 27 25 34 26 M42 30 C42 22 46 16 52 16 C52 8 62 4 68 10 L60 11 L66 17 C60 22 54 20 54 18 C50 22 48 26 45 33 M44 42 C50 44 52 50 50 54 C56 58 56 64 52 68 C58 74 62 80 70 81 C80 82 86 74 85 66 M36 45 C38 50 40 54 42 58 C44 64 44 70 46 76 C52 88 66 93 78 90 C90 86 96 74 92 64 C92 58 88 54 84 56 C80 58 80 64 85 66 M84 56 C82 48 86 44 92 42 C88 48 90 52 92 56 M46 48 C44 49 42 49 40 50 M50 60 C48 61 46 62 43 63 M54 74 L47 72 M64 81 L62 90 M76 82 L80 89 M86 74 L93 76 M30 42 L20 46 L16 54 M32 44 L26 54 L24 64 M46 36 L56 36 L62 30 M47 42 L58 46 L66 42 M34 34 h2 M39 33 h2" },
    { name: "Nhân Mã", stars: [[14, 86], [34, 66], [50, 50], [88, 12], [64, 16], [84, 36], [20, 44], [56, 80]], links: "0-1-2-3-4,3-5,6-1-7",
      art: "M52 12 C52 5 62 5 62 12 C62 20 52 20 52 12 M53 10 C58 2 68 6 64 16 C68 18 70 22 74 22 M55 19 L54 23 C48 24 46 28 46 34 L48 46 C48 50 46 52 44 54 M60 19 L61 23 C66 26 66 32 62 38 L60 50 M54 26 C46 30 36 26 24 24 M54 32 C46 34 40 32 32 28 M61 26 C66 34 58 38 44 30 L30 26 M22 4 C36 10 36 40 20 50 M22 4 L38 27 L20 50 M14 24 L46 28 M14 24 L19 21 M14 24 L19 28 M44 54 C40 56 40 62 44 66 C50 70 62 68 70 66 C74 72 82 72 86 66 C90 58 84 50 76 50 C70 52 66 52 60 50 M44 66 L36 72 L26 70 L24 76 L38 79 L50 69 M52 68 L48 80 L38 86 L41 91 L54 84 L60 68 M70 66 L66 78 L70 92 L75 92 L73 79 L79 70 M82 69 L84 80 L92 90 L96 87 L89 77 L86 66 M84 53 C94 48 98 58 94 68 C92 74 94 78 98 80 C90 80 86 72 90 64" },
    { name: "Ma Kết", stars: [[12, 18], [30, 36], [42, 64], [58, 84], [80, 70], [70, 46], [50, 40]], links: "0-1-2-3-4-5-6-1",
      art: "M28 24 C22 24 14 34 9 44 C7 49 12 53 17 50 C22 50 26 46 30 46 M28 24 C28 14 36 4 52 4 C42 8 36 14 34 26 M34 26 C40 18 50 16 60 20 C50 20 42 22 37 30 M28 24 C32 22 36 24 37 30 C42 34 48 38 56 38 C68 38 80 46 82 58 M17 36 h3 M30 30 C36 28 40 32 36 34 M14 50 C14 56 16 60 20 62 C19 56 20 52 22 49 M30 46 C28 54 30 62 36 66 C44 74 52 72 58 78 C66 86 80 86 84 76 C86 70 84 62 82 58 M32 60 L24 70 L14 68 L13 74 L26 77 L38 68 M38 68 L36 80 L26 86 L30 91 L42 84 L46 71 M84 76 C90 78 96 74 98 66 C92 68 90 66 88 62 C94 58 94 52 92 46 C88 52 84 56 82 58 M48 40 C52 50 50 62 44 70 M62 48 C66 50 66 54 62 56 M70 56 C74 58 74 62 70 64 M58 62 C62 64 62 68 58 70 M70 70 C73 72 73 76 70 78" },
    { name: "Bảo Bình", stars: [[14, 16], [34, 26], [52, 22], [46, 46], [28, 62], [52, 72], [72, 60], [88, 82]], links: "0-1-2-3-4-5-6-7",
      art: "M62 12 C62 5 72 5 72 12 C72 20 62 20 62 12 M63 9 C68 0 80 6 76 18 C78 24 84 26 86 32 C76 32 72 26 71 19 M65 19 L64 24 C56 26 52 30 52 36 M70 19 L71 24 C78 28 78 36 74 44 L72 52 C78 60 80 72 76 90 L84 92 L70 93 L68 70 L62 60 M56 46 C54 54 56 58 62 60 C60 70 50 74 42 80 L46 90 L40 86 L36 78 C42 72 50 68 52 62 M22 14 C30 10 40 18 38 24 M22 14 C18 16 18 20 22 22 C10 26 6 40 14 48 C22 56 36 52 40 42 C44 34 42 28 38 24 C34 26 24 22 22 14 M15 24 C4 24 4 40 14 40 M64 26 C54 24 46 16 38 16 M52 36 C48 38 42 38 40 36 M36 48 C44 54 36 62 30 66 C22 72 26 80 16 84 C10 86 6 90 4 94 M40 46 C50 56 42 66 34 72 C28 78 32 86 22 90 C16 92 14 94 12 97 M32 52 C30 60 20 64 18 72 C16 78 10 78 6 82" },
    { name: "Song Ngư", stars: [[14, 14], [24, 40], [28, 66], [50, 88], [68, 68], [78, 44], [86, 16]], links: "0-1-2-3-4-5-6",
      art: "M50 10 C62 8 76 16 78 30 C80 40 76 48 70 54 C70 44 66 36 60 30 C54 24 46 22 40 22 C38 16 42 11 50 10 M70 54 C72 60 80 64 84 70 C76 70 72 66 68 62 C66 68 60 72 54 72 C62 66 64 60 66 54 L70 54 M47 16 C48 14 51 15 50 17 C49 19 46 18 47 16 M40 19 C34 18 32 14 28 14 M41 22 C36 24 34 28 30 28 M56 12 C60 18 60 22 58 28 M64 18 C66 24 66 30 63 33 M72 26 C72 32 70 36 68 40 M75 36 C82 38 86 46 86 52 C80 50 76 48 73 46 M56 27 C52 32 50 36 44 38 C48 32 50 28 50 24 M 50.0 90.0 C 38.0 92.0 24.0 84.0 22.0 70.0 C 20.0 60.0 24.0 52.0 30.0 46.0 C 30.0 56.0 34.0 64.0 40.0 70.0 C 46.0 76.0 54.0 78.0 60.0 78.0 C 62.0 84.0 58.0 89.0 50.0 90.0 M 30.0 46.0 C 28.0 40.0 20.0 36.0 16.0 30.0 C 24.0 30.0 28.0 34.0 32.0 38.0 C 34.0 32.0 40.0 28.0 46.0 28.0 C 38.0 34.0 36.0 40.0 34.0 46.0 L 30.0 46.0 M 53.0 84.0 C 52.0 86.0 49.0 85.0 50.0 83.0 C 51.0 81.0 54.0 82.0 53.0 84.0 M 60.0 81.0 C 66.0 82.0 68.0 86.0 72.0 86.0 M 59.0 78.0 C 64.0 76.0 66.0 72.0 70.0 72.0 M 44.0 88.0 C 40.0 82.0 40.0 78.0 42.0 72.0 M 36.0 82.0 C 34.0 76.0 34.0 70.0 37.0 67.0 M 28.0 74.0 C 28.0 68.0 30.0 64.0 32.0 60.0 M 25.0 64.0 C 18.0 62.0 14.0 54.0 14.0 48.0 C 20.0 50.0 24.0 52.0 27.0 54.0 M 44.0 73.0 C 48.0 68.0 50.0 64.0 56.0 62.0 C 52.0 68.0 50.0 72.0 50.0 76.0" }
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
    const step = total / 900;
    const points = [];
    parts.forEach(({ path, length }) => {
      for (let s = 0; s <= length; s += step) {
        const { x, y } = path.getPointAtLength(s);
        points.push({ x, y });
      }
    });
    return points.map((p, i) => ({
      move: !i || Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y) > step * 2.5,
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

    // Hình biểu tượng: nét mảnh được vẽ dần, điểm thêm hạt sáng, sau đó tan ra
    const formed = clamp((t - 4.4) / 3.6);
    const count = Math.floor(formed * show.dots.length);
    const at = (p) => [x + (p.x + p.dx * gone * gone) * k, y + (p.y + p.dy * gone * gone) * k];
    ctx.globalAlpha = 0.5 * fade * fade;
    ctx.strokeStyle = "#bcd6f5";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < count; i += 1) {
      const p = show.dots[i];
      if (p.move || gone > 0.45) ctx.moveTo(...at(p));
      else ctx.lineTo(...at(p));
    }
    ctx.stroke();
    for (let i = 0; i < count; i += 1) {
      // Khi đang vẽ: mọi điểm ở đầu nét đều sáng; về sau chỉ giữ hạt thưa
      const head = formed < 1 && count - i < 40;
      if (!head && i % 7 && gone === 0) continue;
      const p = show.dots[i];
      const twinkle = 0.55 + 0.45 * Math.sin(clock * 2.4 + p.phase);
      dot(...at(p), head ? p.size * 1.3 : p.size, twinkle * fade * (head ? 0.9 : 0.6));
    }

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
