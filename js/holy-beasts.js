// Icon pixel Tứ Thánh Thú (Thanh Long, Bạch Hổ, Chu Tước, Huyền Vũ): biến hóa dần từ con này sang con khác.
(function () {
  const canvas = document.getElementById("holyBeasts");
  if (!canvas) return;
  const FILES = ["thanh-long", "bach-ho", "chu-tuoc", "huyen-vu"].map((n) => `assets/images/beasts/${n}.png`);
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HOLD = 2600;
  const MORPH = 1800;
  const SPAN = 0.32;

  const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

  Promise.all(FILES.map(load)).then((imgs) => {
    const N = imgs[0].width;
    canvas.width = N;
    canvas.height = N;
    const ctx = canvas.getContext("2d");
    const tmp = document.createElement("canvas");
    tmp.width = N;
    tmp.height = N;
    const tctx = tmp.getContext("2d", { willReadFrequently: true });
    const GRIDS = imgs.map((img) => { tctx.clearRect(0, 0, N, N); tctx.drawImage(img, 0, 0); return tctx.getImageData(0, 0, N, N).data; });

    // mỗi điểm ảnh có ngưỡng riêng: lan từ tâm ra ngoài + nhiễu, nên hình biến hóa dần dần
    const th = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - N / 2, y - N / 2) / (N * 0.72);
      th[y * N + x] = Math.min(0.99, d * 0.5 + Math.random() * 0.5);
    }
    const out = ctx.createImageData(N, N);

    function draw(a, b, p) {
      const A = GRIDS[a], B = GRIDS[b], o = out.data;
      for (let i = 0; i < N * N; i++) {
        const k = Math.max(0, Math.min(1, (p - th[i] * (1 - SPAN)) / SPAN));
        const wa = A[i * 4 + 3] ? 1 - k : 0;
        const wb = B[i * 4 + 3] ? k : 0;
        const w = wa + wb;
        if (w <= 0) { o[i * 4 + 3] = 0; continue; }
        for (let c = 0; c < 3; c++) o[i * 4 + c] = (A[i * 4 + c] * wa + B[i * 4 + c] * wb) / w;
        o[i * 4 + 3] = Math.min(1, w) * 255;
      }
      ctx.putImageData(out, 0, 0);
    }

    if (reduce) { draw(0, 0, 0); return; }
    const start = performance.now();
    function frame(now) {
      const cycle = HOLD + MORPH;
      const t = Math.max(0, now - start);
      const idx = Math.floor(t / cycle) % GRIDS.length;
      const local = t % cycle;
      draw(idx, (idx + 1) % GRIDS.length, local < HOLD ? 0 : (local - HOLD) / MORPH);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }).catch(() => {});
})();
