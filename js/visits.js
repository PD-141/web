// Bộ đếm khách ở chân trang chủ. "counter.show" = "off" thì vẫn đếm nhưng không hiện
(function (App) {
  let count = null;

  async function init() {
    try {
      const response = await fetch("/api/visit", { method: "POST" });
      const data = await response.json();
      if (!data.enabled) return;
      count = data.count;
    } catch (error) {
      return; // chạy ở máy hoặc chưa có API thì bỏ qua
    }
    if (App.config.counter.show !== "on") return;
    const line = document.createElement("p");
    line.className = "visit-count";
    line.textContent = `${App.config.counter.label}: ${count.toLocaleString("vi-VN")}`;
    App.$(".footer").before(line);
  }

  App.visits = { init, total: () => count };
})(window.App = window.App || {});
