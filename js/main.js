(function (App) {
  const { $ } = App;

  function showApp() {
    const app = $("#app");
    app.hidden = false;
    void app.offsetWidth;
    app.classList.add("is-visible");
    $("#player").hidden = false;
    App.isReady = true;
    App.homeBg.sync();
    App.noel.sync();
    if (!window.location.hash || window.location.hash === "#home") {
      App.announcements.showHomeNotice();
    }
  }

  async function start() {
    await App.siteData.load();
    App.galaxy.start();
    App.constellations.start();
    App.fonts.apply(App.config.fonts);
    App.pages.apply();
    App.profile.init();
    App.badges.init();
    App.router.init();
    App.homeBg.init();
    App.noel.init();
    App.navScroll.init();
    App.ink.init();
    App.player.init();
    App.gameInfo.init();
    App.visits.init();
    App.petCursor.init();
    App.introControl.init();
    App.extras.init();
    App.admin.init();
    App.overrides.init();

    const cfg = App.config.storage;
    const returning = App.session.take(cfg.skipIntro) === "1";
    let skip = returning || App.introControl.isOff();
    let relogin = false;

    if (!skip && App.storage.get(cfg.username)) {
      const choice = await App.introControl.ask();
      if (choice === "skip") skip = true;
      if (choice === "other") relogin = true;
    }

    const username = await App.gate.run(relogin);
    await App.announcements.init(username);
    if (!skip) await App.intro.run(username, () => App.player.playIntro(App.config.intro.sound));
    showApp();
    App.player.startPlaylist();
  }

  start();
})(window.App = window.App || {});
