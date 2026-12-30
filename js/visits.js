// Bộ đếm khách ở góc phải khối About: con mắt + số người (theo IP) cộng số thiết bị.
// "counter.show" = "off" thì vẫn đếm nhưng không hiện
(function (App) {
  const KEY = "pd.device";
  const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M2 12s3.6-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>';
  let total = null;

  // Mã ngẫu nhiên nhận ra trình duyệt này ở những lần vào sau
  function deviceId() {
    let id = App.storage.get(KEY);
    if (!id) {
      id = Array.from(window.crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");
      App.storage.set(KEY, id);
    }
    return id;
  }

  function item(value, title) {
    const node = document.createElement("span");
    node.className = "visit-count__item";
    node.title = title;
    node.setAttribute("aria-label", `${title}: ${value}`);
    node.innerHTML = EYE;
    node.append(value.toLocaleString("vi-VN"));
    return node;
  }

  async function init() {
    try {
      const response = await fetch("/api/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ device: deviceId() })
      });
      const data = await response.json();
      if (!data.enabled) return;
      total = { people: data.count, devices: data.devices };
    } catch (error) {
      return; // chạy ở máy hoặc chưa có API thì bỏ qua
    }
    const { show, mode } = App.config.counter;
    const about = App.$("#aboutText")?.parentElement;
    if (show !== "on" || !about) return;
    const badge = document.createElement("div");
    badge.className = "visit-count";
    const [value, title] = {
      ip: [total.people, "Số người đã xem (theo IP)"],
      device: [total.devices, "Số thiết bị đã xem"]
    }[mode] || [total.people + total.devices, "Lượt xem (số IP + số thiết bị)"];
    badge.append(item(value, title));
    about.classList.add("has-visits");
    about.append(badge);
  }

  App.visits = { init, total: () => total };
})(window.App = window.App || {});
