// Đổ chữ từ config vào trang và dựng các trang có nội dung riêng
(function (App) {
  const { $ } = App;

  function fillList(selector, items) {
    $(selector).replaceChildren(...items.map((text) => Object.assign(document.createElement("li"), { textContent: text })));
  }

  function apply() {
    const { information: info, texts } = App.config;
    $("#infoZodiac").textContent = info.zodiac;
    // Giữ lại hình trái tim đứng sau chữ
    $("#infoStatus").firstChild.nodeValue = info.status;
    $("#infoLocation").textContent = info.location;
    fillList("#infoMovies", info.movies);
    fillList("#infoBooks", info.books);

    $(".gate__label").textContent = texts.gateLabel;
    $("#gateButton").textContent = texts.gateButton;
    $(".gate__note").textContent = texts.gateNote;
    $("#resumeTitle").textContent = texts.resumeTitle;
    $(".resume__text").textContent = texts.resumeText;
    $(".footer").textContent = texts.footer;
  }

  function render(page, blocks) {
    const wrap = document.createElement("div");
    wrap.className = "custom-page";
    const tags = { heading: "h2", text: "p", image: "img", link: "a" };
    blocks.forEach((block, index) => {
      const tag = tags[block.type];
      const value = String(block.value || "");
      if (!tag || !value || !App.overrides.safeUrl(block.type === "image" || block.type === "link" ? value : "")) return;
      const node = document.createElement(tag);
      node.className = `custom-page__${block.type}`;
      if (tag === "img") {
        node.src = value;
        node.alt = "";
      } else {
        node.dataset.block = index;
        node.textContent = tag === "a" ? block.label || value : value;
        if (tag === "a") Object.assign(node, { href: value, target: "_blank", rel: "noopener noreferrer" });
      }
      wrap.appendChild(node);
    });
    page.appendChild(wrap);
  }

  App.pages = { apply, render };
})(window.App = window.App || {});
