(function (App) {
  let timer = 0;

  App.toast = {
    show(message, duration = 3000) {
      const el = App.$("#toast");
      el.textContent = message;
      el.classList.add("is-visible");
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove("is-visible"), duration);
    }
  };
})(window.App = window.App || {});
