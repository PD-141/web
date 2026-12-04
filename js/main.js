(function (App) {
  const { $ } = App;

  function showApp() {
    const app = $("#app");
    app.hidden = false;
    void app.offsetWidth;
    app.classList.add("is-visible");
    $("#player").hidden = false;
    App.isReady = true;
    if (!window.location.hash || window.location.hash === "#home") {
      App.announcements.showHomeNotice();
    }
  }

  async function start() {
    App.galaxy.start();
    App.profile.init();
    App.router.init();
    App.player.init();
    App.gameInfo.init();
    App.petCursor.init();

    const username = await App.gate.run();
    await App.announcements.init(username);
    await App.intro.run(username, () => App.player.playIntro(App.config.intro.sound));
    showApp();
    App.player.startPlaylist();
  }

  start();
})(window.App = window.App || {});
