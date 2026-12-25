(function (App) {
  const { $ } = App;
  let tip = null;

  function hide() {
    tip.classList.remove("is-visible");
  }

  // Một khung chú thích dùng chung, tự giữ trong mép màn hình
  function show(target, text) {
    tip.textContent = text;
    const box = target.getBoundingClientRect();
    const half = tip.offsetWidth / 2;
    const center = box.left + box.width / 2;
    const left = Math.min(Math.max(center, half + 8), document.documentElement.clientWidth - half - 8);
    tip.style.left = `${left}px`;
    tip.style.top = `${box.top - tip.offsetHeight - 8}px`;
    tip.style.setProperty("--arrow", `${center - left}px`);
    tip.classList.add("is-visible");
  }

  function add(list, label, content, extraClass) {
    const item = document.createElement("li");
    item.className = `badges__item${extraClass ? ` ${extraClass}` : ""}`;
    item.tabIndex = 0;
    item.setAttribute("aria-label", label);
    item.innerHTML = content;
    item.addEventListener("mouseenter", () => show(item, label));
    item.addEventListener("focus", () => show(item, label));
    item.addEventListener("mouseleave", hide);
    item.addEventListener("blur", hide);
    list.appendChild(item);
  }

  function init() {
    const list = $("#badges");
    tip = document.createElement("div");
    tip.className = "badge-tip";
    tip.setAttribute("role", "tooltip");
    document.body.appendChild(tip);

    App.config.socials.forEach((item) => {
      add(list, `Đã liên kết với ${item.label}`, App.icons[item.id], `badges__item--${item.id}`);
    });
    App.config.badges.forEach((badge) => {
      add(list, badge.label, `<img src="${badge.image}" alt="">`, badge.wide ? "badges__item--wide" : "");
    });
    window.addEventListener("scroll", hide, { passive: true });
  }

  App.badges = { init };
})(window.App = window.App || {});
