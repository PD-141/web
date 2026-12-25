(function (App) {
  const { $ } = App;

  function init() {
    const menu = $("#navMenu");
    const left = $(".navbar__arrow--left");
    const right = $(".navbar__arrow--right");

    // Chỉ hiện dấu ở phía còn mục bị che
    const update = () => {
      const max = menu.scrollWidth - menu.clientWidth;
      left.hidden = menu.scrollLeft <= 2;
      right.hidden = menu.scrollLeft >= max - 2;
    };
    const move = (direction) => menu.scrollBy({ left: direction * menu.clientWidth * 0.6, behavior: "smooth" });

    left.addEventListener("click", () => move(-1));
    right.addEventListener("click", () => move(1));
    menu.addEventListener("scroll", update, { passive: true });

    // Menu đổi kích thước (app hiện ra, xoay máy, tải xong font)
    const observer = new ResizeObserver(update);
    observer.observe(menu);
    Array.from(menu.children).forEach((link) => observer.observe(link));
    update();
  }

  App.navScroll = { init };
})(window.App = window.App || {});
