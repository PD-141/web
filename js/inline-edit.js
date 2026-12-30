// Chế độ sửa trực tiếp: bấm vào chữ / ảnh trên trang để sửa. Do bảng Admin bật.
(function (App) {
  const { $, $$ } = App;
  // Phần tự thay đổi theo thời gian hoặc dựng từ dữ liệu: sửa trong bảng Admin
  const SKIP = "#infoAge, #infoTime, #announcementTrack, #commission, #badges, #socials, #infoEmail, .player, .skill__fill, .game-grid, .toast, iframe, canvas, .navbar__icon, .visit-count";
  const UI = ".adm, .ie-bar, .ie-tools, #adminToggle";

  let hooks = null; // { stage(edit), count(), publish(), open() }
  let bar = null;
  let tools = null;
  let current = null; // phần đang sửa

  const el = (tag, props) => Object.assign(document.createElement(tag), props);
  const btn = (textContent, onclick, className = "") => el("button", { type: "button", textContent, onclick, className });

  // Bộ chọn CSS ngắn nhất tính từ id hoặc trang gần nhất
  function selectorOf(node) {
    const parts = [];
    let item = node;
    while (item && item !== document.body && !item.id && !item.matches("section.page[data-page]")) {
      const same = [...item.parentElement.children].filter((child) => child.tagName === item.tagName);
      parts.unshift(`${item.tagName.toLowerCase()}:nth-of-type(${same.indexOf(item) + 1})`);
      item = item.parentElement;
    }
    let root = "body";
    if (item && item !== document.body) {
      root = item.id ? `#${CSS.escape(item.id)}` : `section.page[data-page="${item.dataset.page}"]`;
    }
    return [root, ...parts].join(" > ");
  }

  // Chữ nằm trong config.js thì sửa thẳng vào đó để các biểu mẫu vẫn đúng
  function configPath(node) {
    if (node.id === "profileName") return ["profile", "name"];
    if (node.id === "aboutText") return ["profile", "about"];
    if (node.id === "infoLanguage") return ["profile", "languages"];
    const info = { infoZodiac: "zodiac", infoStatus: "status", infoLocation: "location" }[node.id];
    if (info) return ["information", info];
    const list = node.parentElement?.id;
    if (list === "infoMovies" || list === "infoBooks") {
      return ["information", list === "infoMovies" ? "movies" : "books", [...node.parentElement.children].indexOf(node)];
    }
    if (node.dataset.block) {
      return ["pages", node.closest("section.page").dataset.page, Number(node.dataset.block), node.tagName === "A" ? "label" : "value"];
    }
    const index = (selector) => $$(selector).indexOf(node);
    if (node.matches("#profileCaption > span")) return ["profile", "caption", index("#profileCaption > span")];
    if (node.matches(".skill__name")) return ["skills", index(".skill__name"), "name"];
    const link = node.closest(".navbar__link, .navbar__top-link");
    if (link) {
      const at = App.config.nav.findIndex((item) => item.id === link.dataset.page);
      if (at >= 0) return ["nav", at, "label"];
    }
    return null;
  }

  function textAt(event) {
    const x = event.clientX;
    const y = event.clientY;
    const nodes = [];
    const walker = document.createTreeWalker(event.target, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode);
    const hit = nodes.find((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return [...range.getClientRects()].some((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
    });
    return hit || (nodes.length === 1 ? nodes[0] : null);
  }

  function place() {
    if (!current) return;
    const r = current.mark.getBoundingClientRect();
    const width = tools.offsetWidth;
    tools.style.left = `${Math.max(8, Math.min(r.right - width, innerWidth - width - 8))}px`;
    // Không đủ chỗ bên dưới (vướng thanh sửa) thì đặt phía trên
    const limit = bar.getBoundingClientRect().top - tools.offsetHeight - 6;
    const top = r.bottom + 6 <= limit ? r.bottom + 6 : r.top - tools.offsetHeight - 6;
    tools.style.top = `${Math.max(8, Math.min(top, limit))}px`;
  }

  function close(keep) {
    if (!current) return;
    const item = current;
    current = null;
    item.finish(keep);
    item.mark.classList.remove("ie-selected");
    tools.hidden = true;
    document.body.classList.remove("ie-typing");
    refresh();
  }

  function open(mark, finish, extra) {
    current = { mark, finish };
    mark.classList.add("ie-selected");
    const hide = btn("Ẩn", () => {
      const target = current.target || mark;
      const selector = selectorOf(target);
      close(false);
      target.style.display = "none";
      hooks.stage({ selector, hidden: true });
      refresh();
    });
    tools.replaceChildren(...extra, hide, btn("Hủy", () => close(false)), btn("Lưu", () => close(true), "ie-save"));
    tools.hidden = false;
    document.body.classList.add("ie-typing");
    place();
  }

  function linkButton(node) {
    const link = node.closest("a[href]");
    if (!link || link.matches(".navbar__link, .navbar__top-link")) return null;
    return btn("Sửa link", () => {
      const href = (window.prompt("Địa chỉ liên kết", link.getAttribute("href")) || "").trim();
      if (!href || !App.overrides.safeUrl(href)) return;
      link.setAttribute("href", href);
      hooks.stage({ selector: selectorOf(link), href });
      refresh();
    });
  }

  function editText(textNode) {
    const parent = textNode.parentElement;
    const path = configPath(parent);
    const selector = selectorOf(parent);
    const index = App.overrides.textNodes(parent).indexOf(textNode);
    const original = textNode.nodeValue;
    const field = el("span", { className: "ie-field", textContent: original });
    field.setAttribute("contenteditable", "true");
    field.spellcheck = false;
    textNode.replaceWith(field);

    const extra = [linkButton(parent)].filter(Boolean);
    open(field, (keep) => {
      const value = field.textContent.replace(/\s*\n\s*/g, " ");
      textNode.nodeValue = keep && value.trim() ? value : original;
      field.replaceWith(textNode);
      if (keep && value.trim() && value !== original) hooks.stage({ selector, index, value, path });
    }, extra);
    current.target = parent;

    field.addEventListener("input", place);
    field.addEventListener("paste", (event) => {
      event.preventDefault();
      document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
    });
    field.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.key === "Enter") { event.preventDefault(); close(true); }
      if (event.key === "Escape") close(false);
    });
    field.focus();
  }

  function editImage(img) {
    const selector = selectorOf(img);
    const original = img.getAttribute("src");
    let next = null;
    const change = btn("Đổi ảnh", () => {
      const picker = el("input", { type: "file", accept: "image/*" });
      picker.addEventListener("change", () => {
        const file = picker.files[0];
        if (!file) return;
        if (file.size > 3 * 1024 * 1024) return App.toast.show("Ảnh lớn hơn 3 MB");
        const reader = new FileReader();
        reader.onload = () => {
          next = { path: `assets/images/uploads/${Date.now()}-${file.name.replace(/[^\w.-]+/g, "-")}`, data: reader.result };
          img.src = next.data;
        };
        reader.readAsDataURL(file);
      });
      picker.click();
    });
    open(img, (keep) => {
      if (!next) return;
      if (!keep) return img.setAttribute("src", original);
      App.overrides.preview[next.path] = next.data;
      hooks.stage({ selector, src: next.path, file: next.data.split(",")[1] });
    }, [change, linkButton(img)].filter(Boolean));
  }

  function onClick(event) {
    if (event.target.closest(UI)) return;
    // Đang sửa: chặn mọi bấm khác, chỉ cho đặt con trỏ trong ô chữ
    event.preventDefault();
    event.stopPropagation();
    if (current || event.target.closest(SKIP)) {
      if (!current) App.toast.show("Phần này sửa trong bảng Admin");
      return;
    }
    if (event.target.tagName === "IMG") return editImage(event.target);
    const text = textAt(event);
    if (text) editText(text);
  }

  function refresh() {
    if (!bar) return;
    const count = hooks.count();
    const publish = $(".ie-publish", bar);
    publish.disabled = !count;
    publish.textContent = count ? `Cập nhật web (${count})` : "Cập nhật web";
  }

  function stop() {
    close(false);
    document.removeEventListener("click", onClick, true);
    window.removeEventListener("scroll", place, true);
    document.body.classList.remove("adm-editing");
    bar.remove();
    tools.remove();
    bar = tools = null;
  }

  function start(callbacks) {
    if (bar) return;
    hooks = callbacks;
    const pages = el("select", { className: "ie-pages" });
    $$(".navbar__menu .navbar__link").forEach((link) => {
      pages.append(el("option", { value: link.getAttribute("href"), textContent: link.textContent }));
    });
    pages.value = location.hash || "#home";
    pages.addEventListener("change", () => { close(false); location.hash = pages.value; });

    bar = el("div", { className: "ie-bar" });
    bar.append(
      el("strong", { textContent: "Đang sửa trực tiếp" }),
      pages,
      btn("Cập nhật web", async () => { close(true); stop(); hooks.publish(); }, "ie-publish ie-save"),
      btn("Thoát", () => { stop(); hooks.open(); })
    );
    tools = el("div", { className: "ie-tools", hidden: true });
    document.body.append(bar, tools);
    document.body.classList.add("adm-editing");
    document.addEventListener("click", onClick, true);
    window.addEventListener("scroll", place, true);
    refresh();
  }

  App.inlineEdit = { start, stop: () => bar && stop() };
})(window.App = window.App || {});
