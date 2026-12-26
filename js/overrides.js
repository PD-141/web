// Nội dung sửa trực tiếp trên trang: data/site.json > "overrides"
// { "bộ chọn CSS": { "text": { "0": "..." }, "src": "...", "href": "...", "hidden": true } }
(function (App) {
  const preview = {}; // ảnh vừa chọn, chưa deploy: đường dẫn -> dataURL
  const textNodes = (el) => [...el.childNodes].filter((node) => node.nodeType === 3 && node.nodeValue.trim());
  const safeUrl = (url) => !/^\s*(javascript|data|vbscript):/i.test(url);

  function applyOne(selector, change) {
    let el;
    try { el = document.querySelector(selector); } catch (error) { return; }
    if (!el) return;
    if (change.hidden && el.style.display !== "none") el.style.display = "none";
    const nodes = textNodes(el);
    Object.entries(change.text || {}).forEach(([index, value]) => {
      if (nodes[index] && nodes[index].nodeValue !== value) nodes[index].nodeValue = value;
    });
    if (change.src && safeUrl(change.src)) {
      const src = preview[change.src] || change.src;
      if (el.getAttribute("src") !== src) el.setAttribute("src", src);
    }
    if (change.href && safeUrl(change.href) && el.getAttribute("href") !== change.href) {
      el.setAttribute("href", change.href);
    }
  }

  const apply = () => Object.entries(App.config.overrides || {}).forEach(([key, value]) => applyOne(key, value));

  // Một số phần được dựng sau khi tải trang nên phải áp lại khi DOM đổi
  function init() {
    apply();
    let waiting = false;
    new MutationObserver(() => {
      if (waiting || !Object.keys(App.config.overrides || {}).length) return;
      waiting = true;
      requestAnimationFrame(() => {
        waiting = false;
        if (!document.body.classList.contains("ie-typing")) apply();
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  App.overrides = { init, apply, textNodes, safeUrl, preview };
})(window.App = window.App || {});
