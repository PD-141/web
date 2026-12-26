// Xóa console, in cảnh báo, chặn chuột phải và phím mở DevTools. Bật/tắt ở "devGuard" trong config.js.
// Lưu ý: chỉ để cản người dùng thông thường, vẫn mở được DevTools từ menu trình duyệt.
(function (App) {
  const cfg = App.config.devGuard;

  if (cfg.clearConsole === "on") console.clear();

  if (cfg.warning === "on") {
    console.log("%c" + cfg.notice, "color:#ff2d2d;font-size:20px;font-weight:700;");
    console.log("%c" + cfg.stop, "color:#ff2d2d;font-size:64px;font-weight:900;");
    // Nền trắng để chữ đen vẫn đọc được khi console ở giao diện tối
    console.log("%c" + cfg.detail, "color:#000;background:#fff;font-size:16px;padding:4px 6px;");
  }

  if (cfg.blockContext === "on") {
    document.addEventListener("contextmenu", (event) => {
      if (event.target.closest?.("input, textarea, a[href], [contenteditable], [data-allow-context]")) return;
      event.preventDefault();
    });
    // iPhone không phát sự kiện contextmenu khi nhấn giữ ảnh
    const style = document.createElement("style");
    style.textContent = "img { -webkit-touch-callout: none; -webkit-user-drag: none; }";
    document.head.appendChild(style);
  }

  if (cfg.blockKeys === "on") {
    window.addEventListener("keydown", (event) => {
      const code = event.code;
      const devtools =
        ((event.ctrlKey && event.shiftKey) || (event.metaKey && event.altKey)) &&
        ["KeyI", "KeyJ", "KeyC"].includes(code);
      const source = (event.ctrlKey && code === "KeyU") || (event.metaKey && event.altKey && code === "KeyU");
      if (event.key === "F12" || devtools || source) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
  }
})(window.App);
