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

  function renderCard(info) {
    const card = document.createElement("article");
    card.className = "game-card led-frame";
    if (info.theme) card.classList.add("game-card--" + info.theme);
    card.tabIndex = 0;
    card.setAttribute("aria-label", `Thông tin game ${info.name}`);

    const image = document.createElement("img");
    image.className = "game-card__image";
    image.src = info.image;
    image.alt = info.name;
    image.loading = "lazy";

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
    card.append(image, overlay);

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
