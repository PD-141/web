// Trang "Tài liệu": nút Sơn Vân Ký, hiệu ứng sương trắng rơi nhanh, hàng thơ văn thư pháp, chữ Hán bay lên rồi tan
(function (App) {
  const FALL = 3.1; // giây cho hiệu ứng sương trắng rơi nhanh
  const LINES = [
    "床前明月光", "疑是地上霜", "举头望明月", "低头思故乡",
    "朝辞白帝彩云间", "千里江陵一日还", "两岸猿声啼不住", "轻舟已过万重山",
    "日照香炉生紫烟", "遥看瀑布挂前川", "飞流直下三千尺", "疑是银河落九天",
    "君不见黄河之水天上来", "奔流到海不复回", "天生我材必有用", "千金散尽还复来",
    "烹羊宰牛且为乐", "会须一饮三百杯", "五花马千金裘", "呼儿将出换美酒", "与尔同销万古愁",
    "众鸟高飞尽", "孤云独去闲", "相看两不厌", "只有敬亭山", "山云记"
  ];
  const split = (lines) => lines.flatMap((l) => (l.length > 7 ? [l.slice(0, 5), l.slice(5)] : [l]));
  let columns = split(LINES);

  let root, hanzi, fallCanvas, fctx, spawnTimer = 0, raf = 0, busy = false, active = false;
  let rowsData = null;

  const ease = (v) => v * v * (3 - 2 * v);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  async function loadRows() {
    if (rowsData) return rowsData;
    try {
      const r = await fetch("data/son-van-ky.json", { cache: "no-store" });
      rowsData = await r.json();
    } catch (e) {
      rowsData = { title: "Sơn Vân Ký", rows: [{ lines: ["Đang bổ sung"], author: "" }] };
    }
    return rowsData;
  }

  // Chữ tiêu đề và chữ Hán lấy từ data/son-van-ky.json
  function applyData(data) {
    if (data.title) root.querySelectorAll(".sv-btn__vi, .sv-title").forEach((node) => { node.textContent = data.title; });
    if (data.zh) root.querySelector(".sv-btn__zh").textContent = data.zh;
    if (data.hanzi?.length) columns = split(data.hanzi);
  }

  // Nút Trở lại chỉ gấp bảng thơ, bấm lần nữa để xem lại
  function fold(folded) {
    root.classList.toggle("is-unfolded", !folded);
    root.classList.toggle("is-folded", folded);
  }

  function unfold() {
    root.classList.remove("is-folded", "is-unfolded");
    root.querySelector(".sv-back").textContent = "‹ Trở lại";
  }

  function mount(page) {
    page.innerHTML = "";
    const holder = document.createElement("div");
    holder.innerHTML =
      '<div class="sv">' +
      '<button class="sv-btn" type="button" aria-label="Mở Sơn Vân Ký"><span class="sv-btn__zh" aria-hidden="true">山云记</span><span class="sv-btn__vi">Sơn Vân Ký</span></button>' +
      '<section class="sv-panel" aria-label="Sơn Vân Ký">' +
      '<div class="sv-head"><h2 class="sv-title">Sơn Vân Ký</h2><button class="sv-back" type="button">‹ Trở lại</button></div>' +
      '<ol class="sv-rows"></ol></section></div>';
    // Gắn thẳng vào body để vị trí cố định không bị trang cha làm lệch
    root = holder.firstChild;
    document.body.appendChild(root);
    root.querySelector(".sv-btn").addEventListener("click", open);
    const back = root.querySelector(".sv-back");
    back.addEventListener("click", () => {
      const folded = !root.classList.contains("is-folded");
      fold(folded);
      back.textContent = folded ? "Xem thơ ›" : "‹ Trở lại";
    });
    loadRows().then(applyData);
    const ttl = root.querySelector(".sv-title");
    ttl.setAttribute("role", "button");
    ttl.setAttribute("tabindex", "0");
    ttl.addEventListener("click", close);
    ttl.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && close());

    hanzi = document.createElement("div");
    hanzi.className = "sv-hanzi";
    hanzi.setAttribute("aria-hidden", "true");
    document.body.appendChild(hanzi);

    window.addEventListener("ink-ready", onReady);
    window.addEventListener("ink-closed", onClosed);
  }

  // ---- Chữ Hán thư pháp ----
  function spawnColumn() {
    if (!active || document.hidden || hanzi.childElementCount > 8) return;
    const text = columns[Math.floor(Math.random() * columns.length)];
    const small = window.innerWidth < 700;
    const size = (small ? 15 : 18) + Math.random() * (small ? 10 : 16);
    const el = document.createElement("div");
    el.className = "sv-han";
    el.textContent = text;
    el.style.fontSize = `${size}px`;
    el.style.left = `${3 + Math.random() * 92}%`;
    el.style.top = `${16 + Math.random() * (80 - (text.length * size * 1.2 * 100) / window.innerHeight)}%`;
    el.style.setProperty("--dur", `${5.5 + Math.random() * 3}s`);
    el.addEventListener("animationend", () => el.remove());
    hanzi.appendChild(el);
  }

  function startHanzi() {
    clearInterval(spawnTimer);
    spawnColumn();
    spawnTimer = setInterval(spawnColumn, 1100);
  }

  function onReady() {
    active = true;
    document.body.classList.add("sv-ready");
  }

  function onClosed() {
    active = false;
    clearInterval(spawnTimer);
    cancelAnimationFrame(raf);
    hanzi.textContent = "";
    if (fallCanvas) fallCanvas.remove();
    fallCanvas = null;
    busy = false;
    const ink = document.getElementById("ink");
    if (ink) ink.style.transform = "";
    document.body.classList.remove("sv-ready", "sv-open", "sv-falling");
    unfold();
  }

  // ---- Sương trắng bao phủ, rơi nhanh xuống ----
  function runFall(done, reveal, reverse = false) {
    const fogs = App.ink && App.ink.lightFog ? App.ink.lightFog() : [];
    fallCanvas = document.createElement("canvas");
    fallCanvas.id = "svFall";
    if (reverse) fallCanvas.style.transform = "scaleY(-1)";
    document.body.appendChild(fallCanvas);
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = 1;
    fallCanvas.width = w * dpr;
    fallCanvas.height = h * dpr;
    fctx = fallCanvas.getContext("2d");
    const inkEl = document.getElementById("ink");
    const puffs = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random() * w,
      y0: h * (0.9 + Math.random() * 1.6),
      s: (0.55 + Math.random() * 0.75) * Math.max(w, h) * 0.6,
      v: 0.8 + Math.random() * 0.9,
      sprite: i % 3,
      center: i < 12
    }));
    const streaks = Array.from({ length: 46 }, () => ({ x: Math.random() * w, y0: Math.random() * h * 1.4, len: 0.08 + Math.random() * 0.3, v: 0.9 + Math.random() * 1.3, a: 0.18 + Math.random() * 0.3 }));
    const t0 = performance.now();
    let revealed = false;
    let swapped = false;

    const frame = (now) => {
      const t = (now - t0) / 1000;
      const p = clamp(t / FALL);
      fctx.clearRect(0, 0, w, h);

      // Màn sương trắng phủ dày dần rồi mỏng đi để lộ giao diện mới
      const cover = ease(clamp(p / 0.3)) * (1 - ease(clamp((p - 0.66) / 0.34)));
      fctx.fillStyle = `rgba(238,242,243,${0.94 * cover})`;
      fctx.fillRect(0, 0, w, h);

      // Cú rơi: tốc độ tăng dần, các cụm mây lao ngược lên
      const speed = Math.pow(p, 1.7) * h * 4.4;
      puffs.forEach((f) => {
        let y;
        let size;
        let a;
        if (f.center && p < 0.4) {
          // Sương trắng tỏa ra từ giữa màn hình
          const e = ease(clamp(p / 0.4));
          size = f.s * (0.3 + 1.0 * e);
          y = h * 0.32 + Math.sin(f.x) * h * 0.14;
          a = 0.85 * Math.sin(Math.PI * clamp(p / 0.5)) + 0.1;
        } else {
          y = f.y0 - speed * f.v;
          size = f.s * (0.9 + p * 0.9);
          a = Math.min(1, Math.max(0, 0.3 + (1 - Math.abs(y - h * 0.5) / (h * 1.3)))) * 0.9 * (1 - ease(clamp((p - 0.78) / 0.22)));
        }
        if (a <= 0.01 || !fogs.length) return;
        fctx.globalAlpha = Math.min(1, a);
        fctx.drawImage(fogs[f.sprite], f.x - size / 2, y - size * 0.3, size, size * 0.6);
      });
      fctx.globalAlpha = 1;

      // Vệt gió dọc: cảm giác lao xuống rất nhanh
      const rush = ease(clamp((p - 0.12) / 0.3)) * (1 - ease(clamp((p - 0.7) / 0.3)));
      fctx.lineCap = "round";
      streaks.forEach((s) => {
        const y = s.y0 - speed * s.v * 1.1;
        const len = s.len * h * (0.3 + rush * 1.2);
        const yy = ((y % (h * 1.5)) + h * 1.5) % (h * 1.5) - h * 0.2;
        fctx.strokeStyle = `rgba(255,255,255,${s.a * rush})`;
        fctx.lineWidth = 1 + s.a * 4;
        fctx.beginPath();
        fctx.moveTo(s.x, yy);
        fctx.lineTo(s.x, yy + len);
        fctx.stroke();
      });

      // Cảnh phóng to dần như đang lao vào
      if (inkEl) inkEl.style.transform = `scale(${1 + 0.32 * ease(clamp(p / 0.7)) * (1 - ease(clamp((p - 0.7) / 0.3)))})`;

      // Dưới màn sương trắng dày: đổi sang tranh đen trắng mới
      if (!swapped && p >= 0.36) {
        swapped = true;
        if (App.ink && App.ink.setMode) App.ink.setMode(reverse ? "color" : "mono");
      }
      if (!revealed && p >= (reverse ? 0.36 : 0.62)) {
        revealed = true;
        reveal();
      }
      if (p < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        if (inkEl) inkEl.style.transform = "";
        fallCanvas.remove();
        fallCanvas = null;
        done();
      }
    };
    raf = requestAnimationFrame(frame);
  }

  async function open() {
    if (busy) return;
    busy = true;
    const data = await loadRows();
    const list = root.querySelector(".sv-rows");
    if (!list.childElementCount) {
      data.rows.forEach((r, i) => {
        const li = document.createElement("li");
        li.className = "sv-row";
        li.style.setProperty("--i", i);
        const p = document.createElement("p");
        p.className = "sv-row__text";
        (r.lines || [r.text]).forEach((ln) => {
          const sp = document.createElement("span");
          sp.textContent = ln;
          p.appendChild(sp);
        });
        li.appendChild(p);
        if (r.author) {
          const au = document.createElement("span");
          au.className = "sv-row__author";
          au.textContent = r.author;
          li.appendChild(au);
        }
        list.appendChild(li);
      });
    }
    document.body.classList.add("sv-falling");
    root.querySelector(".sv-panel").scrollTop = 0;
    runFall(
      () => {
        busy = false;
        document.body.classList.remove("sv-falling");
      },
      () => {
        document.body.classList.add("sv-open");
        startHanzi();
      }
    );
  }

  // Quay lại nền ban đầu: sương trắng bốc ngược lên, đổi lại tranh màu rồi hiện nút
  function close() {
    if (busy || !document.body.classList.contains("sv-open")) return;
    busy = true;
    document.body.classList.add("sv-falling");
    runFall(
      () => {
        busy = false;
        document.body.classList.remove("sv-falling");
      },
      () => {
        clearInterval(spawnTimer);
        hanzi.textContent = "";
        document.body.classList.remove("sv-open");
        unfold();
        root.querySelectorAll(".sv-row").forEach((r) => {
          r.style.animation = "none";
          void r.offsetWidth;
          r.style.animation = "";
        });
      },
      true
    );
  }

  App.sonVanKy = { mount };
})(window.App = window.App || {});
