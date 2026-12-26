// Trạng thái Commission và nút "Báo cáo?" trên trang chủ
(function (App) {
  const { $ } = App;

  function initCommission() {
    const { show, status } = App.config.commission;
    const box = $("#commission");
    const open = status === "open";
    box.hidden = show !== "on";
    box.classList.toggle("is-open", open);
    $("strong", box).textContent = open ? "Open" : "Closed";
  }

  function initReport() {
    const cfg = App.config.report;
    if (cfg.button !== "on") return;
    const trigger = $("#reportButton");
    const box = $("#reportBox");
    const links = $("#reportLinks");
    trigger.hidden = false;
    $("#reportMessage").textContent = cfg.message;

    App.config.socials.filter((item) => cfg.links.includes(item.id)).forEach((item) => {
      const isLink = item.type === "link";
      const el = document.createElement(isLink ? "a" : "button");
      el.className = "report-box__link";
      el.textContent = isLink ? item.label : `${item.label}: ${item.value}`;
      if (isLink) {
        el.href = item.value;
        el.target = "_blank";
        el.rel = "noopener noreferrer";
      } else {
        el.type = "button";
        el.addEventListener("click", async () => {
          if (await App.copyText(item.value)) App.toast.show(App.config.copyMessage);
        });
      }
      links.appendChild(el);
    });

    trigger.addEventListener("click", () => { box.hidden = false; });
    $("#reportClose").addEventListener("click", () => { box.hidden = true; });
    box.addEventListener("click", (event) => { if (event.target === box) box.hidden = true; });
    window.addEventListener("keydown", (event) => { if (event.key === "Escape") box.hidden = true; });
    window.addEventListener("hashchange", () => { box.hidden = true; });
  }

  function init() {
    initCommission();
    initReport();
  }

  App.extras = { init };
})(window.App = window.App || {});
