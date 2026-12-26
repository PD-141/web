// Nội dung sửa từ bảng Admin nằm ở data/site.json, được chồng lên config.js
(function (App) {
  const isObject = (value) => value && typeof value === "object" && !Array.isArray(value);

  function merge(target, source) {
    Object.keys(source).forEach((key) => {
      if (key === "__proto__") return;
      if (isObject(source[key]) && isObject(target[key])) merge(target[key], source[key]);
      else target[key] = source[key];
    });
  }

  async function load() {
    try {
      const response = await fetch("data/site.json", { cache: "no-store" });
      if (response.ok) merge(App.config, await response.json());
    } catch (error) {
      // Không đọc được thì dùng nguyên config.js
    }
  }

  App.siteData = { load, merge };
})(window.App = window.App || {});
