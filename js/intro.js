(function (App) {
  const { $, sleep, pad } = App;
  const FADE = 1400;
  const FPS = 30;

  function formatTimer(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const frames = Math.floor(((ms % 1000) / 1000) * FPS);
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}:${pad(frames)}`;
  }

  function startClock(timerEl, dateEl) {
    const begin = performance.now();
    let active = true;

    function tick(now) {
      if (!active) return;
      timerEl.textContent = formatTimer(now - begin);
      dateEl.textContent = App.time.date(new Date());
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
    return () => {
      active = false;
    };
  }

  function runProgress(minDuration, fillEl, percentEl) {
    const begin = performance.now();
    let real = 0;
    let shown = 0;

    App.preload(App.config.preload, (ratio) => {
      real = ratio;
    });

    return new Promise((resolve) => {
      function tick(now) {
        const timed = Math.min((now - begin) / minDuration, 1);
        const target = Math.min(real, timed);
        shown += (target - shown) * 0.2;
        if (target >= 1 && shown > 0.996) shown = 1;

        fillEl.style.transform = `scaleX(${shown})`;
        percentEl.textContent = `${Math.floor(shown * 100)}%`;

        if (shown >= 1) {
          resolve();
        } else {
          requestAnimationFrame(tick);
        }
      }
      requestAnimationFrame(tick);
    });
  }

  async function showMessage(el, hold) {
    el.classList.add("is-shown");
    await sleep(FADE + hold);
    el.classList.remove("is-shown");
    await sleep(FADE);
  }

  async function run(username, onIntroStart) {
    const cfg = App.config.intro;
    const root = $("#intro");
    const screen = $("#introScreen");
    const title = $("#introTitle");

    title.textContent = cfg.title;
    title.dataset.text = cfg.title;
    $("#introSubtitle").textContent = cfg.subtitle;
    $("#introAgent").textContent = `Đặc vụ: ${username}`;

    root.hidden = false;
    void root.offsetWidth;
    root.classList.add("is-visible");
    if (typeof onIntroStart === "function") onIntroStart();

    const stopClock = startClock($("#introTimer"), $("#introDate"));

    await runProgress(cfg.minDuration, $("#introFill"), $("#introPercent"));
    await sleep(500);

    stopClock();
    screen.classList.add("is-off");
    await sleep(1000);
    screen.style.visibility = "hidden";
    await sleep(500);

    await showMessage($("#introSuccess"), 1200);
    await showMessage($("#introWelcome"), 1400);

    root.classList.remove("is-visible");
    await sleep(900);
    root.hidden = true;
  }

  App.intro = { run };
})(window.App = window.App || {});
