(function (App) {
  const { $, $$, sleep, storage } = App;

  const isOff = () => storage.get(App.config.storage.introOff) === "1";

  function paint(button) {
    const off = isOff();
    button.textContent = off ? "Tắt Intro" : "Bật Intro";
    button.classList.toggle("is-off", off);
    button.setAttribute("aria-pressed", String(off));
  }

  function init() {
    const button = $("#introToggle");
    paint(button);
    button.addEventListener("click", () => {
      storage.set(App.config.storage.introOff, isOff() ? "0" : "1");
      paint(button);
    });
  }

  function ask(onChoice) {
    const box = $("#resume");
    box.hidden = false;
    void box.offsetWidth;
    box.classList.add("is-visible");

    return new Promise((resolve) => {
      let done = false;
      $$("[data-choice]", box).forEach((button) => {
        button.addEventListener("click", async () => {
          if (done) return;
          done = true;
          if (onChoice) onChoice(button.dataset.choice);
          box.classList.remove("is-visible");
          await sleep(450);
          box.hidden = true;
          resolve(button.dataset.choice);
        });
      });
    });
  }

  App.introControl = { init, isOff, ask };
})(window.App = window.App || {});
