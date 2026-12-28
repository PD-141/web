(function (App) {
  const { $ } = App;

  function makeCopyButton(text, className) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = text;
    button.title = "Nhấn để sao chép";
    button.addEventListener("click", async (event) => {
      event.stopPropagation();
      if (await App.copyText(text)) App.toast.show("Đã copy " + text);
    });
    return button;
  }

  function makeCodeRow(label, value) {
    const row = document.createElement("div");
    row.className = "game-card__code-row";
    const tag = document.createElement("span");
    tag.className = "game-card__code-label";
    tag.textContent = label;
    row.append(tag, makeCopyButton(value, "game-card__id"));
    return row;
  }

  function clamp(value) {
    return Math.max(-1, Math.min(1, value));
  }

  const touchOnly = () => window.matchMedia("(hover: none)").matches;
  // Ảnh vừa tải trong bảng Admin (chưa deploy) lấy từ bộ nhớ
  const source = (src) => App.overrides?.preview[src] || src;

  // Độ nghiêng của điện thoại, dùng chung cho mọi thẻ
  const tilt = { x: 0, y: 0, at: 0, listening: false, base: null };

  function onTilt(event) {
    if (event.gamma === null || event.beta === null) return;
    const angle = window.screen.orientation?.angle || 0;
    let x = event.gamma;
    let y = event.beta;
    if (angle === 90) [x, y] = [event.beta, -event.gamma];
    else if (angle === 270) [x, y] = [-event.beta, event.gamma];
    // Mốc "cầm thẳng" tự trôi theo tư thế đang cầm
    if (!tilt.base) tilt.base = { x, y };
    tilt.base.x += (x - tilt.base.x) * 0.012;
    tilt.base.y += (y - tilt.base.y) * 0.012;
    tilt.x = clamp((x - tilt.base.x) / 16);
    tilt.y = clamp((y - tilt.base.y) / 16);
    tilt.at = performance.now();
  }

  // iPhone chỉ cho đọc cảm biến sau khi người dùng chạm và đồng ý
  function listenTilt() {
    if (tilt.listening || !touchOnly() || !window.DeviceOrientationEvent) return;
    tilt.listening = true;
    const start = () => window.addEventListener("deviceorientation", onTilt);
    if (typeof window.DeviceOrientationEvent.requestPermission !== "function") return start();
    window.DeviceOrientationEvent.requestPermission()
      .then((state) => { if (state === "granted") start(); })
      .catch(() => { tilt.listening = false; });
  }

  // Hiệu ứng ly tâm: máy tính theo con trỏ; điện thoại theo ngón tay hoặc độ nghiêng máy
  // (kiểu thẻ tướng Liên Quân / HoK), không có cả hai thì lắc lư nhẹ.
  function setupDepth(card, index) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const mobile = touchOnly();
    const s = { x: 0, y: 0, tx: 0, ty: 0, hover: false, visible: false, raf: 0 };
    if (mobile) card.classList.add("game-card--touch");

    const frame = (now) => {
      if (!s.visible || !card.isConnected) {
        s.raf = 0;
        return;
      }
      if (!s.hover) {
        if (!mobile) {
          s.tx = 0;
          s.ty = 0;
        } else if (now - tilt.at < 600) {
          s.tx = tilt.x;
          s.ty = tilt.y;
        } else {
          s.tx = Math.sin(now / 1400 + index) * 0.55;
          s.ty = Math.cos(now / 1900 + index) * 0.35;
        }
      }
      const ease = mobile ? 0.12 : 0.08;
      s.x += (s.tx - s.x) * ease;
      s.y += (s.ty - s.y) * ease;
      card.style.setProperty("--px", s.x.toFixed(3));
      card.style.setProperty("--py", s.y.toFixed(3));
      card.style.setProperty("--shine", Math.min(1, Math.hypot(s.x, s.y)).toFixed(3));
      s.raf = requestAnimationFrame(frame);
    };

    const follow = (event) => {
      const rect = card.getBoundingClientRect();
      s.tx = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2);
      s.ty = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2);
      s.hover = true;
    };
    card.addEventListener("pointermove", follow);
    card.addEventListener("pointerdown", follow);
    ["pointerleave", "pointercancel", "pointerup"].forEach((type) => {
      card.addEventListener(type, (event) => {
        if (type === "pointerup" && event.pointerType === "mouse") return;
        s.hover = false;
      });
    });
    // Android đọc được cảm biến ngay; iPhone chờ lần chạm đầu để xin quyền
    if (typeof window.DeviceOrientationEvent?.requestPermission !== "function") listenTilt();
    card.addEventListener("click", listenTilt);

    new IntersectionObserver((entries) => {
      s.visible = entries[0].isIntersecting;
      if (s.visible && !s.raf) s.raf = requestAnimationFrame(frame);
    }).observe(card);
  }

  function makeLayer(src, className, alt) {
    const img = document.createElement("img");
    img.className = "game-card__layer " + className;
    img.src = source(src);
    img.alt = alt;
    img.decoding = "async";
    img.draggable = false;
    return img;
  }

  // Thẻ "Đang cập nhật": chỉ có gif và tên, luôn hiện sẵn (không cần rê chuột)
  function renderPending(info) {
    const card = document.createElement("article");
    card.className = "game-card game-card--pending led-frame";
    const image = document.createElement("img");
    image.src = source(info.image);
    image.alt = "";
    const title = document.createElement("p");
    title.className = "game-card__pending-title led-text";
    title.textContent = info.name;
    card.append(image, title);
    return card;
  }

  function renderCard(info, index = 0) {
    if (info.pending) return renderPending(info);
    const card = document.createElement("article");
    card.className = "game-card led-frame";
    if (info.theme) card.classList.add("game-card--" + info.theme);
    card.tabIndex = 0;
    card.setAttribute("aria-label", `Thông tin game ${info.name}`);

    // 2 ảnh (nền + nhân vật) hoặc 1 ảnh; "depth" bật/tắt hiệu ứng ly tâm
    const { layers } = info;
    const depth = info.depth ?? Boolean(layers);
    let media;
    if (layers || depth) {
      card.classList.add("game-card--depth");
      if (!depth) card.classList.add("game-card--still");
      card.style.setProperty("--focus", layers?.focus || "50% 50%");
      const stage = document.createElement("div");
      stage.className = "game-card__stage";
      stage.appendChild(makeLayer(layers ? layers.background || info.image : info.image, "game-card__layer--bg", layers ? "" : info.name));
      media = [stage];
      if (layers?.character) {
        const pop = document.createElement("div");
        pop.className = "game-card__pop";
        pop.appendChild(makeLayer(layers.character, "game-card__layer--char", info.name));
        media.push(pop);
      }
      if (depth) {
        const glare = document.createElement("div");
        glare.className = "game-card__glare";
        media.push(glare);
        setupDepth(card, index);
      }
    } else {
      const image = document.createElement("img");
      image.className = "game-card__image";
      image.src = source(info.image);
      image.alt = info.name;
      image.loading = "lazy";
      media = [image];
    }

    const overlay = document.createElement("div");
    overlay.className = "game-card__overlay";
    const details = document.createElement("div");
    details.className = "game-card__details";
    details.appendChild(makeCopyButton(info.name, "game-card__name led-text"));

    if (Array.isArray(info.codes) && info.codes.length) {
      info.codes.forEach((code) => details.appendChild(makeCodeRow(code.label, code.value)));
    } else if (info.gameId) {
      details.appendChild(makeCopyButton(info.gameId, "game-card__id"));
    }

    const ranks = document.createElement("div");
    ranks.className = "game-card__ranks";
    const rankTrack = document.createElement("div");
    rankTrack.className = "game-card__ranks-track";
    const rankItems = info.ranks || [];
    [...rankItems, ...rankItems].forEach((rank) => {
      const label = document.createElement("span");
      label.className = "game-card__rank";
      label.textContent = rank;
      rankTrack.appendChild(label);
    });
    ranks.appendChild(rankTrack);
    details.appendChild(ranks);
    overlay.appendChild(details);
    card.append(...media, overlay);

    const toggle = () => card.classList.toggle("is-open");
    card.addEventListener("click", (event) => {
      if (event.target.closest("button")) return;
      toggle();
    });
    if (window.matchMedia("(hover: hover)").matches) {
      card.addEventListener("mouseleave", () => card.classList.remove("is-open"));
    }
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggle();
      }
      if (event.key === "Escape") card.classList.remove("is-open");
    });
    return card;
  }

  function render(items) {
    const grid = $("#gameInfoGrid");
    if (grid) grid.replaceChildren(...items.map((info, index) => renderCard(info, index)));
  }

  async function init() {
    const grid = $("#gameInfoGrid");
    if (!grid) return;
    try {
      const response = await fetch(App.config.announcements.gameInfoFile, { cache: "no-store" });
      if (!response.ok) throw new Error("Không tải được dữ liệu info game");
      const items = await response.json();
      render(items);
    } catch (error) {
      const note = document.createElement("p");
      note.className = "game-library__empty";
      note.textContent = "Chưa thể tải dữ liệu info game.";
      grid.appendChild(note);
      console.warn(error);
    }

    document.addEventListener("click", (event) => {
      if (!event.target.closest(".game-card")) {
        grid.querySelectorAll(".game-card.is-open").forEach((card) => card.classList.remove("is-open"));
      }
    });
  }

  App.gameInfo = { init, render };
})(window.App = window.App || {});
