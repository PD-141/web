// Trang Melissa: chỉ nạp three.js và model khi người dùng mở trang
(function (App) {
  let ctl = null;
  let loading = false;

  async function update() {
    const page = document.querySelector('.page[data-page="melissa"]');
    // Trang đã được thay bằng nội dung riêng thì không nạp model 3D
    if (!page || App.config.pages.melissa?.length) return;
    if (window.location.hash === "#melissa") {
      if (!ctl && !loading) {
        loading = true;
        try {
          const m = await import("./melissa-view.js");
          ctl = m.mount(page);
        } catch (err) {
          console.error(err);
          page.innerHTML = '<div class="placeholder"><h2 class="placeholder__title">Không tải được model 3D</h2></div>';
        }
        loading = false;
      }
      if (ctl && window.location.hash === "#melissa") ctl.resume();
    } else if (ctl) {
      ctl.pause();
    }
  }

  window.addEventListener("hashchange", update);
  App.melissa = { init: update };
})(window.App = window.App || {});
