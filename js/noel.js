// Trang Cây Noel nằm trong web: nhạc vẫn chạy, thanh menu ẩn dần, nút "Quay lại" đưa về trang chủ
(function (App) {
  const PAGE = "#projects";
  const FADE = 900;
  let layer = null;
  let removeTimer = 0;

  function open() {
    clearTimeout(removeTimer);
    if (!layer) {
      layer = document.createElement("div");
      layer.className = "noel";
      const frame = document.createElement("iframe");
      frame.className = "noel__frame";
      // Mở lại phiên bản cây đã chọn lần trước, chưa chọn thì theo cài đặt
      const pages = { v2: "christmas-tree-v2.html", v3: "christmas-tree-v3.html" };
      frame.src = pages[App.storage.get("noelTree") || App.config.noel.version] || "christmas-tree.html";
      frame.allow = "fullscreen";
      frame.title = "Cây thông Noel";
      layer.appendChild(frame);
      document.body.appendChild(layer);
      void layer.offsetWidth;
    }
    layer.classList.add("is-visible");
    document.body.classList.add("noel-open");
  }

  function close() {
    document.body.classList.remove("noel-open");
    if (!layer) return;
    layer.classList.remove("is-visible");
    // Gỡ hẳn sau khi mờ xong để đỡ tốn pin
    removeTimer = setTimeout(() => {
      layer.remove();
      layer = null;
    }, FADE);
  }

  // Chỉ mở sau khi đã qua bảng điền tên và intro
  function sync() {
    if (App.isReady && window.location.hash === PAGE) open();
    else close();
  }

  function init() {
    window.addEventListener("hashchange", sync);
    window.addEventListener("message", (event) => {
      if (event.data !== "noel:back" || !layer) return;
      if (event.source !== layer.firstChild.contentWindow) return;
      window.location.hash = "home";
    });
  }

  App.noel = { init, sync };
})(window.App = window.App || {});
