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

  // Hiệu ứng ly tâm: nền và nhân vật trượt ngược chiều theo con trỏ,
  // khi không có con trỏ thì đứng yên ở giữa.
  function setupDepth(card) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const s = { x: 0, y: 0, tx: 0, ty: 0, hover: false, visible: false, raf: 0 };

    const frame = (now) => {
      if (!s.visible) {
        s.raf = 0;
        return;
      }
      if (!s.hover) {
        s.tx = 0;
        s.ty = 0;
      }
      s.x += (s.tx - s.x) * 0.08;
      s.y += (s.ty - s.y) * 0.08;
      card.style.setProperty("--px", s.x.toFixed(3));
      card.style.setProperty("--py", s.y.toFixed(3));
      s.raf = requestAnimationFrame(frame);
    };

    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      s.tx = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2);
      s.ty = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2);
      s.hover = true;
    });
    ["pointerleave", "pointercancel", "pointerup"].forEach((type) => {
      card.addEventListener(type, (event) => {
        if (type === "pointerup" && event.pointerType === "mouse") return;
        s.hover = false;
      });
    });

    new IntersectionObserver((entries) => {
      s.visible = entries[0].isIntersecting;
      if (s.visible && !s.raf) s.raf = requestAnimationFrame(frame);
    }).observe(card);
  }

  function makeLayer(src, className, alt) {
    const img = document.createElement("img");
    img.className = "game-card__layer " + className;
    img.src = src;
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
    image.src = info.image;
    image.alt = "";
    const title = document.createElement("p");
    title.className = "game-card__pending-title led-text";
    title.textContent = info.name;
    card.append(image, title);
    return card;
  }

  function renderCard(info) {
    if (info.pending) return renderPending(info);
    const card = document.createElement("article");
    card.className = "game-card led-frame";
    if (info.theme) card.classList.add("game-card--" + info.theme);
    card.tabIndex = 0;
    card.setAttribute("aria-label", `Thông tin game ${info.name}`);

    let media;
    if (info.layers) {
      card.classList.add("game-card--depth");
      card.style.setProperty("--focus", info.layers.focus || "50% 50%");
      const stage = document.createElement("div");
      stage.className = "game-card__stage";
      stage.appendChild(makeLayer(info.layers.background, "game-card__layer--bg", ""));
      const pop = document.createElement("div");
      pop.className = "game-card__pop";
      pop.appendChild(makeLayer(info.layers.character, "game-card__layer--char", info.name));
      media = [stage, pop];
      setupDepth(card);
    } else {
      const image = document.createElement("img");
      image.className = "game-card__image";
      image.src = info.image;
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

  async function init() {
    const grid = $("#gameInfoGrid");
    if (!grid) return;
    try {
      const response = await fetch(App.config.announcements.gameInfoFile, { cache: "no-store" });
      if (!response.ok) throw new Error("Không tải được dữ liệu info game");
      const items = await response.json();
      items.forEach((info) => grid.appendChild(renderCard(info)));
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

  App.gameInfo = { init };
})(window.App = window.App || {});
