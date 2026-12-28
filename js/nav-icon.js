// Icon cạnh tên trang trên menu.
// Kiểu chữ ("santaHat") là icon vẽ sẵn; kiểu ảnh: { src, size, ratio, x, y, w, h }
// (x, y, w, h là vùng được chọn, tính theo tỉ lệ 0–1 của ảnh gốc; không cắt tệp nên GIF vẫn động)
(function (App) {
  const MAX_WIDTH = 90; // ảnh quá dài thì tự hạ chiều cao cho vừa thanh menu
  const clamp = (value, min, max, fallback) => Math.min(max, Math.max(min, Number.isFinite(+value) ? +value : fallback));

  function create(icon) {
    if (!icon) return null;
    const node = document.createElement("span");
    node.className = "navbar__icon";
    if (typeof icon === "string") {
      if (!App.icons[icon]) return null;
      node.innerHTML = App.icons[icon];
      return node;
    }
    if (!icon.src || !App.overrides.safeUrl(icon.src)) return null;
    const w = clamp(icon.w, 0.02, 1, 1);
    const h = clamp(icon.h, 0.02, 1, 1);
    const x = clamp(icon.x, 0, 1 - w, 0);
    const y = clamp(icon.y, 0, 1 - h, 0);
    const aspect = clamp(icon.ratio, 0.05, 20, 1) * w / h;
    node.classList.add("navbar__icon--image");
    node.style.height = `${Math.min(clamp(icon.size, 12, 40, 24), MAX_WIDTH / aspect)}px`;
    node.style.aspectRatio = String(aspect);
    const image = document.createElement("img");
    image.alt = "";
    image.draggable = false;
    image.src = App.overrides.preview[icon.src] || icon.src;
    Object.assign(image.style, { width: `${100 / w}%`, height: `${100 / h}%`, left: `${-100 * x / w}%`, top: `${-100 * y / h}%` });
    node.append(image);
    return node;
  }

  App.navIcon = { create };
})(window.App = window.App || {});
