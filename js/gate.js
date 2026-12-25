(function (App) {
  const { $, sleep, storage } = App;

  function run(force, onConfirm) {
    const saved = storage.get(App.config.storage.username);
    if (saved && !force) return Promise.resolve(saved);

    const gate = $("#gate");
    const input = $("#gateInput");
    const button = $("#gateButton");
    const loader = $("#gateLoader");
    let busy = false;

    gate.hidden = false;
    setTimeout(() => input.focus(), 100);

    return new Promise((resolve) => {
      async function confirm() {
        if (busy) return;

        const name = input.value.trim();
        if (!name) {
          input.classList.remove("is-error");
          void input.offsetWidth;
          input.classList.add("is-error");
          input.focus();
          return;
        }

        busy = true;
        storage.set(App.config.storage.username, name);
        if (onConfirm) onConfirm();
        input.disabled = true;
        button.hidden = true;
        loader.hidden = false;
        void loader.offsetWidth;
        loader.classList.add("is-running");

        await sleep(2000);
        gate.classList.add("is-leaving");
        await sleep(1400);
        gate.hidden = true;
        resolve(name);
      }

      button.addEventListener("click", confirm);
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") confirm();
      });
    });
  }

  App.gate = { run };
})(window.App = window.App || {});
