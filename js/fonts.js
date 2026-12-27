// Font chữ chọn được trong bảng Admin. config.fonts = { <vị trí>: "<tên font>" }
(function (App) {
  // Font có sẵn trong máy hoặc trong web, không cần tải thêm
  const BUILTIN = {
    "SVK Vibes": "cursive", "SVK Write": "cursive",
    Arial: "sans-serif", "Segoe UI": "sans-serif", Verdana: "sans-serif", Tahoma: "sans-serif", "Trebuchet MS": "sans-serif",
    "Times New Roman": "serif", Georgia: "serif", "Courier New": "monospace", Consolas: "monospace"
  };
  // Font Google có hỗ trợ tiếng Việt (chỉ tải khi được chọn)
  const GROUPS = [
    ["Đang dùng trên web", "SVK Vibes|SVK Write|Great Vibes|Dancing Script|Lora|Segoe UI", ""],
    ["Cơ bản", "Arial|Times New Roman|Georgia|Verdana|Tahoma|Trebuchet MS|Courier New|Consolas", ""],
    ["Không chân", "Be Vietnam Pro|Roboto|Open Sans|Inter|Montserrat|Nunito|Quicksand|Raleway|Josefin Sans|Lexend|Barlow|Mulish|Saira|Comfortaa|Baloo 2|Oswald|Anton", "sans-serif"],
    ["Có chân", "Playfair Display|Merriweather|EB Garamond|Cormorant Garamond|Noto Serif|Noto Serif SC|Crimson Pro|Literata|Alegreya|Prata|Yeseva One", "serif"],
    ["Thư pháp / chữ ký", "Charm|Charmonman|Style Script|Allura|Alex Brush|Ms Madi|Birthstone|Imperial Script|Meow Script|Carattere|Lavishly Yours|Updock|Water Brush|Inspiration|Moon Dance|Whisper|Love Light|The Nautigal|Grechen Fuemen", "cursive"],
    ["Viết tay / vui", "Pacifico|Lobster|Mali|Patrick Hand|Itim|Coiny|Sriracha|Pangolin|Indie Flower|Amatic SC|Bungee", "cursive"],
    ["Công nghệ", "VT323|JetBrains Mono|Chakra Petch", "monospace"]
  ].map(([label, names, generic]) => ({ label, names: names.split("|"), generic }));

  // Ba font Google đã dùng sẵn trên web, nằm ở nhóm "Đang dùng"
  const USED = { "Great Vibes": "cursive", "Dancing Script": "cursive", Lora: "serif" };
  const fallback = (name) => BUILTIN[name] || USED[name] || GROUPS.find((group) => group.generic && group.names.includes(name))?.generic;
  const isGoogle = (name) => !BUILTIN[name] && Boolean(fallback(name));
  const stack = (name) => `"${name}", ${fallback(name) || "serif"}`;
  const known = (name) => GROUPS.some((group) => group.names.includes(name));

  // Vị trí áp font của từng trang
  function targets(page) {
    const own = `.page[data-page="${page}"]`;
    const list = {
      site: [["site", "Toàn web (mặc định)", ":root"], ["menu", "Thanh menu", ".navbar__link"]],
      home: [["home.name", "Tên", ".profile .profile__name"], ["home.caption", "Caption", ".profile .profile__caption"],
        ["home.title", "Tiêu đề khối (About, Information...)", `${own} .panel .panel__title`],
        ["home.text", "Nội dung About, Information", `${own} .panel__block .panel__text, ${own} .info, ${own} .info *`]],
      specs: [["specs.title", "Tiêu đề Skills", "#professionalSkills.panel__block .panel__title"],
        ["specs.text", "Tên kỹ năng", "#professionalSkills .skills, #professionalSkills .skills *"]],
      documents: [["documents.title", "Chữ Sơn Vân Ký", ".sv .sv-btn__vi, .sv .sv-title"],
        ["documents.text", "Nội dung tác phẩm", ".sv .sv-row__text"],
        ["documents.author", "Tên tác giả", ".sv .sv-row__author"],
        ["documents.back", "Nút Trở lại", ".sv .sv-back"]],
      games: [["games.title", "Tiêu đề trang", ".game-library .game-library__title"], ["games.text", "Nội dung thẻ game", ".game-grid, .game-grid *"]],
      melissa: [["melissa.title", "Tiêu đề", ".ml-title, .page[data-page=\"melissa\"] h2"], ["melissa.text", "Nội dung", `${own} *:not(h2)`]]
    };
    return list[page] || [[`${page}.title`, "Tiêu đề", `${own} h2`], [`${page}.text`, "Nội dung", `${own} p, ${own} a`]];
  }

  function load(name) {
    if (!isGoogle(name)) return;
    const id = `font-${name.replace(/\s+/g, "-")}`;
    if (document.getElementById(id)) return;
    document.head.append(Object.assign(document.createElement("link"), {
      id, rel: "stylesheet",
      href: `https://fonts.googleapis.com/css2?family=${name.replace(/\s+/g, "+")}&display=swap`
    }));
  }

  function apply(fonts = {}) {
    const rules = Object.entries(fonts)
      .filter(([key, name]) => known(name) && /^[\w-]+(\.[\w-]+)?$/.test(key))
      .map(([key, name]) => {
        const page = key === "menu" ? "site" : key.split(".")[0];
        const target = targets(page).find((item) => item[0] === key);
        if (!target) return "";
        load(name);
        return key === "site"
          ? `:root { --font: ${stack(name)}; }`
          : `${target[2]} { font-family: ${stack(name)} !important; }`;
      });
    let style = document.getElementById("siteFonts");
    if (!style) document.head.append(style = Object.assign(document.createElement("style"), { id: "siteFonts" }));
    style.textContent = rules.join("\n");
  }

  App.fonts = { GROUPS, targets, stack, load, apply };
})(window.App = window.App || {});
