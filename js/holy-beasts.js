// Icon pixel Tứ Thánh Thú (Thanh Long, Bạch Hổ, Chu Tước, Huyền Vũ) biến hóa dần từ con này sang con khác.
(function () {
  const N = 16;
  const SPRITES = [
    {
      // Thanh Long
      pal: { g: "#34d399", d: "#047857", l: "#a7f3d0", y: "#fde047", r: "#fb7185", w: "#ffffff", k: "#052e16" },
      half: true,
      rows: [
        "y..y....",
        ".yyd....",
        "dggggggg",
        "ggyykggg",
        "gggkkggg",
        "dgggggdd",
        "w.dgllll",
        "w.dglrll",
        ".w.dllll",
        "..dglwll",
        "..dgglww",
        "...ddggg",
        "....dddd",
        "........",
        "........",
        "........",
      ],
    },
    {
      // Bạch Hổ
      pal: { w: "#f8fafc", k: "#0f172a", g: "#cbd5e1", b: "#38bdf8", p: "#f472b6" },
      half: true,
      rows: [
        "..kk....",
        ".kwwk...",
        ".kwgwkkw",
        "kwwwwwkw",
        "kwwwwwww",
        "kwwbbkww",
        "kwwbbwww",
        "kkwwwwww",
        ".kwwwwpp",
        ".kwwwwwk",
        "..kwwwwk",
        "..kwwwwk",
        "...kwwww",
        "....kkww",
        "......kk",
        "........",
      ],
    },
    {
      // Chu Tước
      pal: { r: "#ef4444", o: "#fb923c", y: "#fde047", d: "#991b1b", k: "#1c1917", w: "#ffffff" },
      half: true,
      rows: [
        ".......o",
        "......oy",
        ".....orr",
        "....orkr",
        "...orrry",
        "o..orrrr",
        "oo.orrrr",
        "roororrr",
        "rroorrrd",
        ".rrorrdd",
        "..rrrodd",
        "...yroyy",
        "..yoyoyy",
        "..y.yo.y",
        "...y..y.",
        "........",
      ],
    },
    {
      // Huyền Vũ
      pal: { b: "#1e3a8a", c: "#3b82f6", k: "#0f172a", t: "#64748b", s: "#16a34a", y: "#fde047", w: "#ffffff" },
      rows: [
        "................",
        "......kkkk......",
        "....kkbbbbkk....",
        "...kbbcbbcbbk...",
        "..kbcbbbbbbcbk..",
        "..kbbbcbbcbbbk..",
        ".kbbcbbbbbbcbbk.",
        ".kbbbbcbbcbbbkkt",
        ".kkbcbbbbbbckktw",
        "..kkkkkkkkkkk.tt",
        "..tt.tt..tt.tt..",
        "..tt.tt..tt.tt..",
        "sss.....sssss...",
        ".sssssssssss....",
        "................",
        "................",
      ],
    },
  ].map((s) => ({
    pal: s.pal,
    rows: s.rows.map((r) => (s.half ? r + r.split("").reverse().join("") : (r + ".".repeat(N)).slice(0, N))),
  }));

  function toGrid(s) {
    const grid = [];
    s.rows.forEach((row, y) => {
      for (let x = 0; x < N; x++) {
        const ch = row[x];
        const hex = ch === "." ? null : s.pal[ch];
        if (!hex) { grid.push(null); continue; }
        grid.push([parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]);
      }
    });
    return grid;
  }
  const GRIDS = SPRITES.map(toGrid);

  const canvas = document.getElementById("holyBeasts");
  if (!canvas) return;
  canvas.width = N;
  canvas.height = N;
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // mỗi điểm ảnh có "ngưỡng" riêng (lan từ giữa ra ngoài + nhiễu) nên hình biến hóa dần dần
  const th = [];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5) / 11;
      th.push(Math.min(0.99, d * 0.55 + Math.random() * 0.45));
    }
  }

  const HOLD = 2200;
  const MORPH = 1500;
  const SPAN = 0.3;

  function draw(a, b, p) {
    const img = ctx.createImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      const ga = GRIDS[a][i];
      const gb = GRIDS[b][i];
      const k = Math.max(0, Math.min(1, (p - th[i] * (1 - SPAN)) / SPAN));
      let r = 0, g = 0, bl = 0, al = 0;
      const wa = ga ? 1 - k : 0;
      const wb = gb ? k : 0;
      const w = wa + wb;
      if (w > 0) {
        r = ((ga ? ga[0] * wa : 0) + (gb ? gb[0] * wb : 0)) / w;
        g = ((ga ? ga[1] * wa : 0) + (gb ? gb[1] * wb : 0)) / w;
        bl = ((ga ? ga[2] * wa : 0) + (gb ? gb[2] * wb : 0)) / w;
        al = Math.min(1, w) * 255;
      }
      img.data.set([r, g, bl, al], i * 4);
    }
    ctx.putImageData(img, 0, 0);
  }

  if (reduce) { draw(0, 0, 0); return; }
  const start = performance.now();
  function frame(now) {
    const cycle = HOLD + MORPH;
    const t = Math.max(0, now - start);
    const idx = Math.floor(t / cycle) % GRIDS.length;
    const local = t % cycle;
    const p = local < HOLD ? 0 : (local - HOLD) / MORPH;
    draw(idx, (idx + 1) % GRIDS.length, p < 0 ? 0 : p);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
