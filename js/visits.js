// Bộ đếm khách ở góc phải khối About.
// counter.mode: "both" = hai ô riêng (người theo IP, thiết bị), "sum" = một ô cộng cả hai
// "counter.show" = "off" thì vẫn đếm nhưng không hiện
(function (App) {
  const KEY = "pd.device";
  const ICONS = {
    people: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M2 12s3.6-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
    devices: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M3 17V5h14v3M2 20h10M15 11h6v10h-6z"/></svg>'
  };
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

  function item(kind, value, title) {
    const node = document.createElement("span");
    node.className = "visit-count__item";
    node.title = title;
    node.setAttribute("aria-label", `${title}: ${value}`);
    node.innerHTML = ICONS[kind];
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
    if (mode === "sum") {
      badge.append(item("people", total.people + total.devices, "Người xem (số IP + số thiết bị)"));
    } else {
      badge.append(
        item("people", total.people, "Số người đã xem (theo IP)"),
        item("devices", total.devices, "Số thiết bị đã xem"));
    }
    about.classList.add("has-visits");
    about.append(badge);
  }

  App.visits = { init, total: () => total };
})(window.App = window.App || {});
