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
      link.textContent = item.label;
      menu.appendChild(link);

      if (item.id === "home") return;

      const page = document.createElement("section");
      page.className = "page";
      page.dataset.page = item.id;
      page.innerHTML =
        '<div class="placeholder">' +
        '<h2 class="placeholder__title"></h2>' +
        '<img alt="">' +
        "</div>";
      $(".placeholder__title", page).textContent = placeholder.title;
      $("img", page).src = placeholder.image;
      view.appendChild(page);
    });
  }

  function resolveId() {
    const id = window.location.hash.slice(1);
    return App.config.nav.some((item) => item.id === id) ? id : "home";
  }

  function show() {
    const id = resolveId();

    $$(".page").forEach((page) => {
      page.classList.toggle("is-active", page.dataset.page === id);
    });

    $$(".navbar__link").forEach((link) => {
      const active = link.dataset.page === id;
      link.classList.toggle("is-active", active);
      if (active) link.scrollIntoView({ inline: "center", block: "nearest" });
    });

    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function init() {
    buildMenu();
    window.addEventListener("hashchange", show);
    show();
  }

  App.router = { init };
})(window.App = window.App || {});
