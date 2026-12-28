(function (App) {
  const { $, $$ } = App;

  function buildMenu() {
    const menu = $("#navMenu");
    const view = $("#view");
    const { nav, placeholder } = App.config;

    nav.forEach((item) => {
      const link = document.createElement("a");
      link.className = "navbar__link";
      link.href = `#${item.id}`;
      link.dataset.page = item.id;
      decorate(link, item);
      if (item.href) {
        link.href = item.href;
        link.addEventListener("click", () => App.session.set(App.config.storage.skipIntro, "1"));
        menu.appendChild(link);
        return;
      }
      if (item.id === "home") {
        link.addEventListener("click", () => {
          if (App.isReady) window.setTimeout(() => App.announcements?.showHomeNotice(), 0);
        });
      }
      if (item.target) {
        link.addEventListener("click", () => {
          window.setTimeout(() => document.getElementById(item.target)?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
        });
      }
      menu.appendChild(link);

      if (item.id === "home" || item.id === "games" || item.target) return;

      const page = document.createElement("section");
      page.className = "page";
      page.dataset.page = item.id;
      const blocks = App.config.pages[item.id];
      if (blocks?.length) {
        App.pages.render(page, blocks);
        view.appendChild(page);
        return;
      }
      if (item.id === "melissa" || item.id === "projects") {
        view.appendChild(page);
        return;
      }
      page.innerHTML =
        '<div class="placeholder">' +
        '<h2 class="placeholder__title"></h2>' +
        '<img alt="">' +
        '<div class="placeholder__progress" role="progressbar" aria-valuemin="0" aria-valuemax="100">' +
        '<div class="placeholder__bar"><span></span></div>' +
        '<div class="placeholder__pct">0%</div>' +
        "</div>" +
        "</div>";
      $("img", page).src = placeholder.image;
      // Trang tự tạo chưa có nội dung: chỉ có chữ và GIF, không có thanh tiến độ
      setupProgress(page, item.custom ? { title: placeholder.emptyTitle } : placeholder);
      view.appendChild(page);
    });

    // Điện thoại: nút Cây Noel nằm ở hàng trên cùng với logo (bản trong menu được ẩn bằng CSS)
    const noel = menu.querySelector('[data-page="projects"]');
    if (noel) {
      const top = noel.cloneNode(true);
      top.classList.add("navbar__top-link");
      $(".navbar__brand").after(top);
    }
  }

  function decorate(link, item) {
    link.textContent = item.label;
    const icon = App.navIcon.create(item.icon);
    if (icon) link.appendChild(icon);
  }

  // Xem thử ngay trên menu khi admin đổi thứ tự, tên hoặc icon
  function preview(nav) {
    const menu = $("#navMenu");
    $$(".navbar__link", menu).forEach((link) => { link.hidden = !nav.some((item) => item.id === link.dataset.page); });
    nav.forEach((item) => {
      const link = menu.querySelector(`[data-page="${item.id}"]`);
      if (!link) return;
      decorate(link, item);
      menu.appendChild(link);
    });
    const top = $(".navbar__top-link");
    if (!top) return;
    const item = nav.find((entry) => entry.id === top.dataset.page);
    top.hidden = !item;
    if (item) decorate(top, item);
  }

  // Thanh tiến độ: 0% từ ngày bắt đầu, đủ 100% sau số ngày cấu hình
  function setupProgress(page, ph) {
    const title = $(".placeholder__title", page);
    const box = $(".placeholder__progress", page);
    const fill = $(".placeholder__bar span", page);
    const pct = $(".placeholder__pct", page);
    const cfg = ph.progress;
    if (!cfg) {
      title.textContent = ph.title;
      box.hidden = true;
      return;
    }
    const start = new Date(cfg.start[0], cfg.start[1] - 1, cfg.start[2]).getTime();
    const total = cfg.days * 86400000;
    const update = () => {
      const v = Math.min(1, Math.max(0, (Date.now() - start) / total));
      const shown = v >= 1 ? 100 : Math.floor(v * 1000) / 10;
      fill.style.width = `${shown}%`;
      pct.textContent = `${shown}%`;
      box.setAttribute("aria-valuenow", String(shown));
      title.textContent = v >= 1 ? cfg.doneTitle : ph.title;
    };
    update();
    window.setInterval(update, 60000);
  }

  function resolveId() {
    const id = window.location.hash.slice(1);
    return App.config.nav.some((item) => item.id === id && !item.href) ? id : "home";
  }

  function show() {
    const requestedId = resolveId();
    const navItem = App.config.nav.find((item) => item.id === requestedId);
    const id = navItem && navItem.target ? "home" : requestedId;

    $$(".page").forEach((page) => {
      page.classList.toggle("is-active", page.dataset.page === id);
    });

    $$(".navbar__link").forEach((link) => {
      const active = link.dataset.page === requestedId;
      link.classList.toggle("is-active", active);
      if (active) link.scrollIntoView({ inline: "center", block: "nearest" });
    });

    if (navItem && navItem.target) {
      window.setTimeout(() => {
        const target = document.getElementById(navItem.target);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 80);
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    if (id === "home" && window.location.hash !== "#specs" && App.isReady) {
      App.announcements?.showHomeNotice();
    }
  }

  function init() {
    buildMenu();
    window.addEventListener("hashchange", show);
    show();
    if (App.melissa) App.melissa.init();
    const petToggle = $("#petToggle");
    const picker = $("#petPicker");
    petToggle.addEventListener("click", () => { picker.hidden = !picker.hidden; });
    document.addEventListener("click", (event) => {
      if (!picker.contains(event.target) && !petToggle.contains(event.target)) picker.hidden = true;
    });
  }

  App.router = { init, preview };
})(window.App = window.App || {});
