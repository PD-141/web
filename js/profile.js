(function (App) {
  const { $ } = App;
  const cfg = App.config;

  function renderIdentity() {
    $("#profileName").textContent = cfg.profile.name;
    $("#profileSign").textContent = cfg.profile.signature || "";
    (cfg.profile.caption || []).forEach((line) => {
      const row = document.createElement("span");
      row.textContent = line;
      $("#profileCaption").appendChild(row);
    });
    $("#aboutText").textContent = cfg.profile.about;
    $("#infoLanguage").textContent = cfg.profile.languages;
  }

  function renderEmails() {
    const target = $("#infoEmail");
    cfg.profile.emails.forEach((email, index) => {
      if (index > 0) target.append(" / ");
      const link = document.createElement("a");
      link.href = `mailto:${email}`;
      link.textContent = email;
      target.appendChild(link);
    });
  }

  function renderClock() {
    const target = $("#infoTime");
    target.innerHTML = '<span data-clock></span><br><span data-zone></span>';
    $("[data-zone]", target).textContent = cfg.profile.timeZoneLabel;
  }

  function renderSocials() {
    const list = $("#socials");

    cfg.socials.forEach((item) => {
      const isLink = item.type === "link";
      const el = document.createElement(isLink ? "a" : "button");
      el.className = "socials__item";
      el.title = item.label;
      el.setAttribute("aria-label", item.label);
      el.innerHTML = App.icons[item.id];

      if (isLink) {
        el.href = item.value;
        el.target = "_blank";
        el.rel = "noopener noreferrer";
      } else {
        el.type = "button";
        el.addEventListener("click", async () => {
          const copied = await App.copyText(item.value);
          if (copied) App.toast.show(cfg.copyMessage);
        });
      }

      const row = document.createElement("li");
      row.appendChild(el);
      list.appendChild(row);
    });
  }

  function renderSkills() {
    const list = $("#skills");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-ready");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.4 }
    );

    cfg.skills.forEach((skill) => {
      const item = document.createElement("div");
      item.innerHTML =
        '<div class="skill__name"></div>' +
        '<div class="skill__track"><div class="skill__fill"></div></div>';
      $(".skill__name", item).textContent = skill.name;

      const fill = $(".skill__fill", item);
      fill.style.setProperty("--value", `${skill.value}%`);
      fill.textContent = `${skill.value}%`;

      list.appendChild(item);
      observer.observe(fill);
    });
  }

  function tick() {
    const now = new Date();
    $("#infoAge").textContent = App.time.age(cfg.profile.birth, now);
    $("[data-clock]").textContent = App.time.dateTime(now);
  }

  function init() {
    renderIdentity();
    renderEmails();
    renderClock();
    renderSocials();
    renderSkills();
    tick();
    setInterval(tick, 1000);
  }

  App.profile = { init };
})(window.App = window.App || {});
