(function (App) {
  const { $ } = App;

  function showApp() {
    const app = $("#app");
    app.hidden = false;
    void app.offsetWidth;
    app.classList.add("is-visible");
    $("#player").hidden = false;
  }

  async function start() {
    App.galaxy.start();
    App.profile.init();
    App.router.init();
    App.player.init();

    const username = await App.gate.run();
    await App.intro.run(username, () => App.player.playIntro(App.config.intro.sound));
    showApp();
    App.player.startPlaylist();
  }

  start();
})(window.App = window.App || {});
