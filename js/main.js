(function (App) {
  const { $ } = App;

  function showApp() {
    const app = $("#app");
    app.hidden = false;
    void app.offsetWidth;
    app.classList.add("is-visible");
    $("#player").hidden = false;
    App.isReady = true;
    App.noel.sync();
    if (!window.location.hash || window.location.hash === "#home") {
      App.announcements.showHomeNotice();
    }
  }

  async function start() {
    App.galaxy.start();
    App.constellations.start();
    App.profile.init();
    App.badges.init();
    App.router.init();
    App.noel.init();
    App.navScroll.init();
    App.ink.init();
    App.player.init();
    App.gameInfo.init();
    App.petCursor.init();
    App.introControl.init();

    const cfg = App.config.storage;
    const returning = App.session.take(cfg.skipIntro) === "1";
    let skip = returning || App.introControl.isOff();
    let relogin = false;

    // Bật nhạc ngay khi bấm nút: có intro thì phát nhạc intro, bỏ qua intro thì phát danh sách
    const playIntro = () => App.player.playIntro(App.config.intro.sound);
    const playOnTap = (skipping) => (skipping ? App.player.startPlaylist() : playIntro());

    if (!skip && App.storage.get(cfg.username)) {
      const choice = await App.introControl.ask((picked) => playOnTap(picked === "skip"));
      if (choice === "skip") skip = true;
      if (choice === "other") relogin = true;
    }

    const username = await App.gate.run(relogin, () => playOnTap(skip));
    await App.announcements.init(username);
    if (!skip) await App.intro.run(username, playIntro);
    showApp();
    App.player.startPlaylist();
  }

  start();
})(window.App = window.App || {});
