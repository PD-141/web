// Bảng điều khiển Admin. Ẩn/hiện bánh răng: "admin.button" trong config.js
(function (App) {
  const { $ } = App;
  const SITE = "data/site.json";
  const TEXT_FILE = /\.(html|css|js|json|md|txt|webmanifest|svg|xml|py)$/i;
  const MAX_UPLOAD = 3 * 1024 * 1024;

  let box = null;
  let repo = null;          // trạng thái kho: nhánh, commit, danh sách tệp
  let draft = null;         // nội dung đang sửa trong các biểu mẫu
  let tab = "profile";
  let scope = "home";        // trang đang chỉnh ("site" = chung cho toàn web)
  let seenHash = null;
  const WORKS = "data/son-van-ky.json";
  const dirty = new Set();  // mục đã sửa trong data/site.json
  const files = new Map();  // tệp chờ cập nhật: đường dẫn -> { content } hoặc { remove }
  const NOTICE = "data/notifications.json";
  const PLAYLIST = "ms/music.json";
  const GAMES = "data/game-info.json";
  const DOCK = "pd.admDock";
  const AUDIO = /^ms\/[^/]+\.(mp3|m4a|aac|wav|ogg|flac|opus|weba)$/i;
  let docked = false;

  const toBase64 = (text) => {
    let binary = "";
    new TextEncoder().encode(text).forEach((byte) => { binary += String.fromCharCode(byte); });
    return btoa(binary);
  };
  const fromBase64 = (data) =>
    new TextDecoder().decode(Uint8Array.from(atob(data.replace(/\s/g, "")), (c) => c.charCodeAt(0)));

  async function api(action, data) {
    let response;
    try {
      response = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...data })
      });
    } catch (error) {
      throw new Error("Không kết nối được máy chủ");
    }
    const body = await response.json().catch(() => null);
    if (!body) throw new Error("Máy chủ chưa có API quản trị (chỉ chạy trên Vercel)");
    if (!response.ok) {
      const error = new Error(body.error);
      error.status = response.status;
      throw error;
    }
    return body;
  }

  // Tạo phần tử; chữ luôn gán bằng textContent để không chèn được HTML
  function el(tag, props, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children.filter(Boolean));
    return node;
  }
  const button = (text, onclick, className = "adm-btn") =>
    el("button", { type: "button", className, textContent: text, onclick });
  const field = (label, control) => el("label", { className: "adm-field" }, el("span", { textContent: label }), control);

  function input(object, key, section, { area, list, number, options, names, placeholder } = {}) {
    const control = el(options ? "select" : area ? "textarea" : "input", { className: "adm-input" });
    if (options) options.forEach((value, index) => control.append(el("option", { value, textContent: names?.[index] || value })));
    if (number) Object.assign(control, { type: "number", min: 0, max: 100 });
    if (area) control.rows = 4;
    if (placeholder) control.placeholder = placeholder;
    control.value = list ? (object[key] || []).join("\n") : object[key] ?? "";
    control.addEventListener("input", () => {
      if (list) object[key] = control.value.split("\n").map((line) => line.trim()).filter(Boolean);
      else object[key] = number ? Math.min(100, Math.max(0, Number(control.value) || 0)) : control.value;
      dirty.add(section);
      footer();
    });
    return control;
  }

  function listEditor(section, blank, row) {
    const wrap = el("div", {});
    draft[section].forEach((item, index) => {
      const remove = button("×", () => {
        draft[section].splice(index, 1);
        dirty.add(section);
        render();
      }, "adm-x");
      remove.title = "Xóa";
      wrap.append(el("div", { className: "adm-row" }, ...row(item), remove));
    });
    wrap.append(button("+ Thêm", () => {
      draft[section].push({ ...blank });
      dirty.add(section);
      render();
    }));
    return wrap;
  }

  function upload(path, onDone) {
    const picker = el("input", { type: "file" });
    picker.addEventListener("change", () => {
      const file = picker.files[0];
      if (!file) return;
      if (file.size > MAX_UPLOAD) return note("Tệp lớn hơn 3 MB, hãy tải lên trực tiếp trên GitHub", true);
      const reader = new FileReader();
      reader.onload = () => {
        const target = path(file);
        if (!target) return;
        files.set(target, { content: reader.result.split(",")[1] });
        onDone(target);
      };
      reader.readAsDataURL(file);
    });
    picker.click();
  }

  const views = {
    profile: () => el("div", {},
      field("Tên", input(draft.profile, "name", "profile")),
      field("Caption (mỗi dòng 1 câu)", input(draft.profile, "caption", "profile", { area: true, list: true })),
      field("About", input(draft.profile, "about", "profile", { area: true })),
      field("Email (mỗi dòng 1 địa chỉ)", input(draft.profile, "emails", "profile", { area: true, list: true })),
      field("Language", input(draft.profile, "languages", "profile"))),

    socials: () => listEditor("socials", { id: "facebook", label: "", type: "link", value: "" }, (item) => [
      input(item, "id", "socials", { options: Object.keys(App.icons).filter((id) => App.icons[id] && ["facebook", "instagram", "discord", "tiktok", "spotify", "zalo"].includes(id)) }),
      input(item, "label", "socials", { placeholder: "Tên" }),
      input(item, "type", "socials", { options: ["link", "copy"] }),
      input(item, "value", "socials", { placeholder: "Link hoặc nội dung để copy" })
    ]),

    badges: () => listEditor("badges", { image: "", label: "" }, (item) => [
      input(item, "label", "badges", { placeholder: "Chú thích" }),
      input(item, "image", "badges", { placeholder: "assets/images/badges/..." }),
      button("Tải ảnh", () => upload(
        (file) => `assets/images/badges/${Date.now()}-${file.name.replace(/[^\w.-]+/g, "-")}`,
        (path) => { item.image = path; dirty.add("badges"); render(); }
      ))
    ]),

    skills: () => listEditor("skills", { name: "", value: 50 }, (item) => [
      input(item, "name", "skills", { placeholder: "Kỹ năng" }),
      input(item, "value", "skills", { number: true })
    ]),

    menu: () => el("div", {},
      el("p", { className: "adm-hint", textContent: "Đổi tên, đổi thứ tự hoặc bỏ mục trên thanh menu." }),
      ...draft.nav.map((item, index) => el("div", { className: "adm-row" },
        input(item, "label", "nav"),
        button("↑", () => {
          if (!index) return;
          draft.nav.splice(index - 1, 0, draft.nav.splice(index, 1)[0]);
          dirty.add("nav");
          render();
        }, "adm-x"),
        item.id === "home" ? null : button("×", () => {
          if (!window.confirm(`Bỏ mục "${item.label}" khỏi menu?`)) return;
          draft.nav.splice(index, 1);
          dirty.add("nav");
          render();
        }, "adm-x")))),

    info: () => el("div", {},
      field("Zodiac", input(draft.information, "zodiac", "information")),
      field("Trạng Thái (hình trái tim giữ nguyên)", input(draft.information, "status", "information")),
      field("Location", input(draft.information, "location", "information")),
      field("Movies (mỗi dòng 1 phim)", input(draft.information, "movies", "information", { area: true, list: true })),
      field("Books (mỗi dòng 1 cuốn)", input(draft.information, "books", "information", { area: true, list: true }))),

    texts: () => el("div", {},
      field("Intro: tiêu đề", input(draft.intro, "title", "intro")),
      field("Intro: phụ đề", input(draft.intro, "subtitle", "intro")),
      field("Màn nhập tên: nhãn", input(draft.texts, "gateLabel", "texts")),
      field("Màn nhập tên: nút", input(draft.texts, "gateButton", "texts")),
      field("Màn nhập tên: lưu ý", input(draft.texts, "gateNote", "texts", { area: true })),
      field("Bảng quay lại: tiêu đề", input(draft.texts, "resumeTitle", "texts")),
      field("Bảng quay lại: câu hỏi", input(draft.texts, "resumeText", "texts")),
      field("Trang đang xây dựng: tiêu đề", input(draft.placeholder, "title", "placeholder")),
      field("Thông báo sau khi copy", input(draft, "copyMessage", "copyMessage")),
      field("Chân trang", input(draft.texts, "footer", "texts"))),

    pages: pagesView,
    games: gamesView,
    music: musicView,
    notice: noticeView,

    direct: () => {
      const list = Object.entries(draft.overrides || {});
      return el("div", {},
        button("Bật sửa trực tiếp", startInline, "adm-btn adm-main"),
        el("p", { className: "adm-hint", textContent: "Bấm vào chữ hoặc ảnh trên trang để sửa. Dưới đây là các phần đã sửa; bấm Khôi phục để về bản gốc." }),
        ...list.map(([selector, change]) => el("div", { className: "adm-item" },
          el("span", { textContent: change.hidden ? `Đã ẩn: ${selector}` : Object.values(change.text || {}).join(" / ") || change.src || change.href }),
          button("Khôi phục", () => {
            delete draft.overrides[selector];
            dirty.add("overrides");
            render("Bấm Cập nhật web, rồi tải lại trang để thấy bản gốc.");
          }))));
    },

    history: historyView,

    homeOptions: () => el("div", {},
      field("Hiện trạng thái Commission", input(draft.commission, "show", "commission", { options: ["on", "off"] })),
      field("Commission", input(draft.commission, "status", "commission", { options: ["open", "closed"] })),
      field("Nút Báo cáo", input(draft.report, "button", "report", { options: ["on", "off"] })),
      field("Lời nhắn khi báo cáo", input(draft.report, "message", "report", { area: true }))),

    works: worksView,
    fonts: fontsView,

    noel: () => el("div", {},
      field("Phiên bản cây khi mới vào", input(draft.noel, "version", "noel", { options: ["v1", "v2", "v3"], names: ["Cây V1", "Cây V2", "Thiên Hà (V3)"] })),
      el("p", { className: "adm-hint", textContent: "Người đã tự chọn cây trong trang Noel vẫn thấy cây họ chọn." })),

    options: () => el("div", {},
      field("Nút chọn pet cursor", input(draft, "petButton", "petButton", { options: ["on", "off"] })),
      field("Xóa console khi tải trang", input(draft.devGuard, "clearConsole", "devGuard", { options: ["on", "off"] })),
      field("Chặn F12 và phím DevTools", input(draft.devGuard, "blockKeys", "devGuard", { options: ["on", "off"] })),
      field("Chặn chuột phải", input(draft.devGuard, "blockContext", "devGuard", { options: ["on", "off"] })),
      field("Cảnh báo trong console", input(draft.devGuard, "warning", "devGuard", { options: ["on", "off"] })),
      field("Cảnh báo: dòng đầu", input(draft.devGuard, "notice", "devGuard", { area: true })),
      field("Cảnh báo: chữ lớn", input(draft.devGuard, "stop", "devGuard")),
      field("Cảnh báo: giải thích", input(draft.devGuard, "detail", "devGuard", { area: true }))),

    files: filesView
  };

  function filesView() {
    const paths = new Set(repo.files.map((file) => file.path));
    files.forEach((change, path) => (change.remove ? paths.delete(path) : paths.add(path)));

    const select = el("select", { className: "adm-input" }, el("option", { value: "", textContent: "— Chọn tệp —" }));
    [...paths].sort().forEach((path) => {
      select.append(el("option", { value: path, textContent: files.has(path) ? `● ${path}` : path }));
    });
    const editor = el("div", {});

    select.addEventListener("change", () => open(select.value));

    async function open(path) {
      editor.replaceChildren();
      if (!path) return;
      const remove = button("Xóa tệp này", () => {
        if (!window.confirm(`Xóa ${path}?`)) return;
        if (repo.files.some((file) => file.path === path)) files.set(path, { remove: true });
        else files.delete(path);
        render();
      });
      if (!TEXT_FILE.test(path)) {
        const replace = button("Thay tệp khác", () => upload(() => path, render));
        editor.append(el("p", { className: "adm-hint", textContent: "Tệp ảnh/nhạc: thay hoặc xóa." }), replace, remove);
        return;
      }
      try {
        let content = files.get(path)?.content;
        if (content === undefined) {
          content = (await api("read", { sha: repo.files.find((file) => file.path === path).sha })).content;
        }
        if (select.value !== path) return;
        const area = el("textarea", { className: "adm-input adm-code", value: fromBase64(content), spellcheck: false });
        area.addEventListener("input", () => {
          files.set(path, { content: toBase64(area.value) });
          footer();
        });
        editor.append(area, remove);
      } catch (error) {
        note(error.message, true);
      }
    }

    const add = button("+ Tệp chữ mới", () => {
      const path = (window.prompt("Đường dẫn tệp mới (vd: data/abc.json)") || "").trim();
      if (!path) return;
      if (paths.has(path)) return note("Tệp này đã có", true);
      files.set(path, { content: "" });
      render();
    });
    const send = button("Tải tệp lên", () => upload(
      (file) => (window.prompt("Lưu vào đường dẫn", `assets/images/${file.name}`) || "").trim(),
      render
    ));

    return el("div", {}, field("Tệp trong kho", select), el("div", { className: "adm-actions" }, add, send), editor);
  }

  // Danh sách tệp sau khi áp các thay đổi đang chờ
  function currentPaths() {
    const paths = new Set(repo.files.map((file) => file.path));
    files.forEach((change, path) => (change.remove ? paths.delete(path) : paths.add(path)));
    return [...paths].sort();
  }

  async function textOf(path, fallback) {
    const pending = files.get(path);
    if (pending) return pending.remove ? fallback : fromBase64(pending.content);
    const file = repo.files.find((item) => item.path === path);
    return file ? fromBase64((await api("read", { sha: file.sha })).content) : fallback;
  }

  // ms/music.json là danh sách bài mà trình phát đọc, phải cập nhật cùng tệp nhạc
  function syncPlaylist() {
    const songs = currentPaths().filter((path) => AUDIO.test(path)).map((path) => path.slice(3));
    files.set(PLAYLIST, { content: toBase64(`${JSON.stringify({ files: songs }, null, 2)}\n`) });
  }

  function removeFile(path) {
    if (repo.files.some((file) => file.path === path)) files.set(path, { remove: true });
    else files.delete(path);
  }

  function musicView() {
    const songs = currentPaths().filter((path) => AUDIO.test(path));
    return el("div", {},
      field("Sóng nhạc trên bong bóng", input(draft.music, "wave", "music", { options: ["on", "off"] })),
      field("Phát ngẫu nhiên bài đầu", input(draft.music, "randomStart", "music", { options: ["on", "off"] })),
      field("Thứ tự ưu tiên (mỗi dòng 1 tên bài)", input(draft.music, "defaultOrder", "music", { area: true, list: true })),
      button("Tải nhạc lên (tối đa 3 MB)", () => upload(
        (file) => `ms/${file.name.replace(/[\\/#?%]+/g, "-").replace(/\s+/g, "_")}`,
        (path) => {
          if (!AUDIO.test(path)) { files.delete(path); return note("Không phải tệp nhạc", true); }
          syncPlaylist();
          render();
        }
      )),
      ...songs.map((path) => el("div", { className: "adm-item" },
        el("span", { textContent: path.slice(3) }),
        button("Xóa", () => {
          if (!window.confirm(`Xóa bài ${path.slice(3)}?`)) return;
          removeFile(path);
          syncPlaylist();
          render();
        }))));
  }

  function pagesView() {
    const pageId = scope;
    const blocks = draft.pages[pageId] || [];
    const change = (action) => {
      draft.pages[pageId] = blocks;
      action();
      dirty.add("pages");
      render();
    };
    const names = { heading: "Tiêu đề", text: "Đoạn văn", image: "Ảnh", link: "Liên kết" };

    return el("div", {},
      el("p", { className: "adm-hint", textContent: pageId === "melissa"
        ? "Thêm nội dung sẽ thay model 3D. Xóa hết để model 3D hiện lại."
        : "Trang chưa có mục nào thì hiện màn \"đang bổ sung dữ liệu\"." }),
      ...blocks.map((block, index) => el("div", { className: "adm-row" },
        el("strong", { textContent: names[block.type] || block.type }),
        block.type === "link" ? input(block, "label", "pages", { placeholder: "Chữ hiển thị" }) : null,
        input(block, "value", "pages", {
          area: block.type === "text",
          placeholder: block.type === "image" || block.type === "link" ? "Địa chỉ" : "Nội dung"
        }),
        block.type === "image" ? button("Tải ảnh", () => upload(
          (file) => `assets/images/uploads/${Date.now()}-${file.name.replace(/[^\w.-]+/g, "-")}`,
          (path) => change(() => { block.value = path; })
        )) : null,
        button("↑", () => index && change(() => blocks.splice(index - 1, 0, blocks.splice(index, 1)[0])), "adm-x"),
        button("×", () => change(() => blocks.splice(index, 1)), "adm-x"))),
      el("div", { className: "adm-actions" }, ...Object.entries(names).map(([type, label]) =>
        button(`+ ${label}`, () => change(() => blocks.push({ type, value: "", label: "" }))))));
  }

  function worksView() {
    const wrap = el("div", {}, el("p", { className: "adm-hint", textContent: "Đang tải..." }));
    textOf(WORKS, '{"rows":[]}').then((text) => {
      const data = JSON.parse(text);
      data.rows = data.rows || [];
      let openRow = null;
      const save = () => {
        files.set(WORKS, { content: toBase64(`${JSON.stringify(data, null, 1)}\n`) });
        footer();
      };
      const lines = (value) => value.split("\n").map((line) => line.trim()).filter(Boolean);
      const control = (object, key, tag, list) => {
        const node = el(tag, { className: "adm-input" });
        if (tag === "textarea") node.rows = 4;
        node.value = list ? (object[key] || []).join("\n") : object[key] || "";
        node.addEventListener("input", () => {
          object[key] = list ? lines(node.value) : node.value;
          save();
        });
        return node;
      };
      const title = (row) => `${(row.lines || [row.text])[0] || "(tác phẩm trống)"} — ${row.author || "chưa có tên"}`;
      const move = (index, step) => {
        const to = index + step;
        if (to < 0 || to >= data.rows.length) return;
        data.rows.splice(to, 0, data.rows.splice(index, 1)[0]);
        openRow = data.rows[to];
        save();
        draw();
      };
      function draw() {
        const top = $(".adm-body", box).scrollTop;
        const add = () => {
          openRow = { lines: [], author: "" };
          data.rows.push(openRow);
          save();
          draw();
          $(".adm-body details[open]", box)?.scrollIntoView({ block: "nearest" });
        };
        wrap.replaceChildren(
          el("details", { className: "adm-card" },
            el("summary", { textContent: "Tiêu đề và chữ Hán bay" }),
            field("Tiêu đề", control(data, "title", "input")),
            field("Chữ Hán trên tiêu đề (trống = 山云记)", control(data, "zh", "input")),
            field("Chữ Hán bay (mỗi dòng 1 câu, trống = mặc định)", control(data, "hanzi", "textarea", true)),
            el("p", { className: "adm-hint", textContent: "Chữ Hán mới ngoài bộ có sẵn sẽ hiện bằng font của máy." })),
          el("p", { className: "adm-hint", textContent: `${data.rows.length} tác phẩm. Bấm vào để sửa.` }),
          button("+ Thêm tác phẩm", add, "adm-btn adm-main"),
          ...data.rows.map((row, index) => {
            if (!row.lines) { row.lines = row.text ? [row.text] : []; delete row.text; }
            const summary = el("summary", { textContent: `${index + 1}. ${title(row)}` });
            const card = el("details", { className: "adm-card", open: row === openRow },
              summary,
              field("Nội dung (mỗi dòng 1 câu)", control(row, "lines", "textarea", true)),
              field("Tác giả", control(row, "author", "input")),
              el("div", { className: "adm-actions" },
                button("↑ Lên", () => move(index, -1)),
                button("↓ Xuống", () => move(index, 1)),
                button("Xóa tác phẩm", () => {
                  if (!window.confirm(`Xóa "${title(row)}"?`)) return;
                  data.rows.splice(index, 1);
                  save();
                  draw();
                })));
            card.addEventListener("input", () => { summary.textContent = `${index + 1}. ${title(row)}`; });
            return card;
          }),
          data.rows.length > 4 ? button("+ Thêm tác phẩm", add) : "");
        $(".adm-body", box).scrollTop = top;
      }
      draw();
    }).catch((error) => note(error.message, true));
    return wrap;
  }

  function fontsView() {
    draft.fonts = draft.fonts || {};
    return el("div", {},
      el("p", { className: "adm-hint", textContent: "Chọn là thấy thử ngay trên trang; bấm Cập nhật web để lưu cho mọi người." }),
      ...App.fonts.targets(scope).map(([key, label]) => {
        const select = el("select", { className: "adm-input" }, el("option", { value: "", textContent: "— Mặc định —" }),
          ...App.fonts.GROUPS.map((group) => el("optgroup", { label: group.label },
            ...group.names.map((name) => el("option", { value: name, textContent: name })))));
        const sample = el("p", { className: "adm-sample", textContent: "Sơn Vân Ký · Tôi mang tương tư 123" });
        const show = () => {
          App.fonts.load(select.value);
          sample.style.fontFamily = select.value ? App.fonts.stack(select.value) : "";
          sample.hidden = !select.value;
        };
        select.value = draft.fonts[key] || "";
        select.addEventListener("change", () => {
          if (select.value) draft.fonts[key] = select.value;
          else delete draft.fonts[key];
          dirty.add("fonts");
          App.fonts.apply(draft.fonts);
          show();
          footer();
        });
        show();
        return el("div", {}, field(label, select), sample);
      }));
  }

  function gamesView() {
    const wrap = el("div", {}, el("p", { className: "adm-hint", textContent: "Đang tải..." }));
    textOf(GAMES, "[]").then((text) => {
      const games = JSON.parse(text);
      const save = () => {
        files.set(GAMES, { content: toBase64(`${JSON.stringify(games, null, 2)}\n`) });
        footer();
      };
      const control = (game, key, placeholder, parse, format) => {
        const node = el(parse ? "textarea" : "input", { className: "adm-input", placeholder });
        if (parse) node.rows = 4;
        node.value = format ? format(game[key]) : game[key] || "";
        node.addEventListener("input", () => {
          const value = parse ? parse(node.value) : node.value;
          if (value.length) game[key] = value;
          else delete game[key];
          save();
        });
        return field(placeholder, node);
      };
      const lines = (value) => value.split("\n").map((line) => line.trim()).filter(Boolean);

      wrap.replaceChildren(
        ...games.map((game, index) => el("details", { className: "adm-card" },
          el("summary", { textContent: game.name || "(chưa đặt tên)" }),
          control(game, "name", "Tên"),
          control(game, "gameId", "ID game"),
          control(game, "codes", "Mã kết bạn (mỗi dòng: Nhãn | Mã)",
            (value) => lines(value).map((line) => {
              const at = line.indexOf("|");
              return at < 0 ? { label: "Mã", value: line } : { label: line.slice(0, at).trim(), value: line.slice(at + 1).trim() };
            }),
            (codes) => (codes || []).map((code) => `${code.label} | ${code.value}`).join("\n")),
          control(game, "ranks", "Danh hiệu (mỗi dòng 1 cái)", lines, (ranks) => (ranks || []).join("\n")),
          control(game, "image", "Ảnh"),
          el("div", { className: "adm-actions" },
            game.layers ? el("p", { className: "adm-hint", textContent: "Thẻ này dùng ảnh 2 lớp, đổi ảnh ở tab Tệp." }) :
              button("Tải ảnh", () => upload(
                (file) => `assets/images/uploads/${Date.now()}-${file.name.replace(/[^\w.-]+/g, "-")}`,
                (path) => { game.image = path; save(); render(); }
              )),
            button("Xóa thẻ", () => {
              if (!window.confirm(`Xóa thẻ ${game.name}?`)) return;
              games.splice(index, 1);
              save();
              render();
            })))),
        button("+ Thêm game", () => {
          games.push({ id: `game-${Date.now().toString(36)}`, name: "Game mới", image: "assets/images/placeholder.gif", ranks: [] });
          save();
          render();
        }));
    }).catch((error) => note(error.message, true));
    return wrap;
  }

  function noticeView() {
    const wrap = el("div", {}, el("p", { className: "adm-hint", textContent: "Đang tải..." }));
    textOf(NOTICE, "{}").then((text) => {
      const data = JSON.parse(text);
      const save = () => {
        files.set(NOTICE, { content: toBase64(`${JSON.stringify(data, null, 2)}\n`) });
        footer();
      };
      const control = (key, tag) => {
        const node = el(tag, { className: "adm-input" });
        if (tag === "select") ["on", "off"].forEach((value) => node.append(el("option", { value, textContent: value })));
        else node.rows = 6;
        node.value = data[key] || (tag === "select" ? "off" : "");
        node.addEventListener("input", () => { data[key] = node.value; save(); });
        return node;
      };
      wrap.replaceChildren(
        field("Bảng thông báo ở trang chủ", control("enabled", "select")),
        field("Nội dung bảng (dấu ; để xuống dòng)", control("content", "textarea")),
        field("Dòng chữ chạy ({name}, {zalo}, {email})", control("ticker", "textarea")));
    }).catch((error) => note(error.message, true));
    return wrap;
  }

  function historyView() {
    const wrap = el("div", {}, el("p", { className: "adm-hint", textContent: "Đang tải..." }));
    api("history").then(({ commits }) => {
      wrap.replaceChildren(...commits.map((commit) => el("div", { className: "adm-item" },
        el("span", { textContent: `${new Date(commit.date).toLocaleString("vi-VN")} · ${commit.message}` }),
        commit.sha === repo.head ? el("small", { textContent: "đang dùng" }) : button("Khôi phục", async () => {
          if (!window.confirm("Đưa toàn bộ web về bản này? Các thay đổi sau đó sẽ bị gỡ (vẫn khôi phục lại được).")) return;
          note("Đang khôi phục...");
          try {
            await api("restore", { head: repo.head, sha: commit.sha });
            dirty.clear();
            files.clear();
            await load("Đã khôi phục. Đợi khoảng 1 phút rồi tải lại trang.");
          } catch (error) {
            note(error.message, true);
          }
        }))));
    }).catch((error) => note(error.message, true));
    return wrap;
  }

  // Nhận thay đổi từ chế độ sửa trực tiếp
  function stage(edit) {
    if (edit.path) {
      const keys = [...edit.path];
      const last = keys.pop();
      keys.reduce((object, key) => object[key], draft)[last] = edit.value;
      dirty.add(edit.path[0]);
      return;
    }
    draft.overrides = draft.overrides || {};
    const entry = draft.overrides[edit.selector] = draft.overrides[edit.selector] || {};
    if (edit.value !== undefined) entry.text = { ...entry.text, [edit.index]: edit.value };
    if (edit.src) { entry.src = edit.src; files.set(edit.src, { content: edit.file }); }
    if (edit.href) entry.href = edit.href;
    if (edit.hidden) entry.hidden = true;
    App.config.overrides = { ...App.config.overrides, [edit.selector]: entry };
    dirty.add("overrides");
  }

  const changeCount = () => files.size + (dirty.size ? 1 : 0);

  function setOpen(open) {
    const gear = $("#adminToggle");
    box.hidden = !open;
    gear.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("adm-open", open);
    document.body.classList.toggle("adm-right", open && docked);
    if (!open) return;
    App.inlineEdit.stop();
    box.style.top = `${Math.max(0, $(".navbar").getBoundingClientRect().bottom)}px`;
    show();
  }

  function setDock(right) {
    docked = right;
    App.storage.set(DOCK, right ? "right" : "center");
    box.classList.toggle("is-right", right);
    document.body.classList.toggle("adm-right", right);
  }

  const headButtons = () => el("div", { className: "adm-headbtns" },
    Object.assign(button(docked ? "▣" : "◨", () => {
      setDock(!docked);
      $(".adm-headbtns", box).replaceWith(headButtons());
    }, "adm-icon"), { title: docked ? "Đưa bảng về giữa" : "Đưa bảng sang phải" }),
    Object.assign(button("✕", () => setOpen(false), "adm-icon"), { title: "Đóng bảng" }));

  function startInline() {
    setOpen(false);
    App.inlineEdit.start({
      stage,
      count: changeCount,
      open: () => setOpen(true),
      publish: async () => { setOpen(true); await publish(); }
    });
  }

  function note(text, isError) {
    const target = $(".adm-note", box);
    target.textContent = text;
    target.classList.toggle("is-error", Boolean(isError));
  }

  function footer() {
    const publish = $(".adm-publish", box);
    if (!publish) return;
    const count = changeCount();
    publish.disabled = !count;
    publish.textContent = count ? `Cập nhật web (${count} tệp)` : "Cập nhật web";
  }

  function loginView(message) {
    const user = el("input", { className: "adm-input", autocomplete: "username" });
    const pass = el("input", { className: "adm-input", type: "password", autocomplete: "current-password" });
    const submit = el("button", { type: "submit", className: "adm-btn adm-main", textContent: "Đăng nhập" });
    const form = el("form", { className: "adm-login" },
      el("h2", { textContent: "Đăng nhập Admin" }),
      field("Tài khoản", user),
      field("Mật khẩu", pass),
      submit,
      el("p", { className: "adm-note", textContent: message || "" }));
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      submit.disabled = true;
      note("Đang kiểm tra...");
      try {
        await api("login", { username: user.value.trim(), password: pass.value });
        await load();
      } catch (error) {
        note(error.message, true);
        submit.disabled = false;
      }
    });
    $(".adm-panel", box).replaceChildren(el("div", { className: "adm-corner" }, headButtons()), form);
    user.focus();
  }

  const TABS = {
    profile: "Hồ sơ", socials: "Liên kết", badges: "Huy hiệu", info: "Thông tin", homeOptions: "Commission / Báo cáo",
    skills: "Kỹ năng", pages: "Nội dung", games: "Thẻ game", works: "Tác phẩm", noel: "Cây Noel", fonts: "Font chữ",
    menu: "Menu", texts: "Chữ khác", music: "Nhạc", notice: "Thông báo", options: "Bật/Tắt",
    direct: "Sửa trực tiếp", files: "Tệp", history: "Lịch sử"
  };
  const SCOPES = {
    site: ["menu", "texts", "music", "notice", "options", "fonts", "direct", "files", "history"],
    home: ["profile", "socials", "badges", "info", "homeOptions", "fonts", "direct"],
    projects: ["noel"],
    documents: ["works", "fonts"],
    specs: ["skills", "fonts"],
    games: ["games", "fonts"]
  };
  const pageItems = () => draft.nav.filter((item) => !item.href);

  function newPage() {
    const label = (window.prompt("Tên trang mới trên menu") || "").trim();
    if (!label) return;
    scope = `p${Date.now().toString(36)}`;
    tab = "pages";
    draft.nav.push({ id: scope, label });
    draft.pages[scope] = [{ type: "heading", value: label }];
    dirty.add("nav");
    dirty.add("pages");
    render("Bấm Cập nhật web, đợi deploy rồi tải lại trang để thấy trang mới.");
  }

  function deletePage(item) {
    if (!window.confirm(`Xóa trang "${item.label}" và nội dung của nó?`)) return;
    draft.nav.splice(draft.nav.indexOf(item), 1);
    delete draft.pages[item.id];
    Object.keys(draft.fonts || {}).filter((key) => key.startsWith(`${item.id}.`)).forEach((key) => {
      delete draft.fonts[key];
      dirty.add("fonts");
    });
    dirty.add("nav");
    dirty.add("pages");
    scope = "home";
    render();
  }

  function render(message) {
    const item = pageItems().find((page) => page.id === scope);
    if (scope !== "site" && !item) scope = "home";
    const tabs = SCOPES[scope] || ["pages", "fonts"];
    if (!tabs.includes(tab)) tab = tabs[0];

    const picker = el("select", { className: "adm-input adm-scope" },
      el("option", { value: "site", textContent: "⚙ Toàn web (chung)" }),
      ...pageItems().map((page) => el("option", { value: page.id, textContent: `Trang: ${page.label}` })));
    picker.value = scope;
    picker.addEventListener("change", () => { scope = picker.value; tab = ""; render(); });

    const nav = el("div", { className: "adm-tabs" }, ...tabs.map((id) =>
      button(TABS[id], () => { tab = id; render(); }, `adm-tab${id === tab ? " is-active" : ""}`)));

    // Đầu mỗi trang: đổi tên trên menu; trang tự tạo thì xóa được
    const current = pageItems().find((page) => page.id === scope);
    const custom = current && /^p[a-z0-9]{6,}$/.test(current.id) && current.id !== "projects";
    const header = current && tab === tabs[0] ? el("div", { className: "adm-pagehead" },
      field("Tên trên menu", input(current, "label", "nav")),
      custom ? button("Xóa trang này", () => deletePage(current)) : null) : null;

    const logout = button("Đăng xuất", async () => {
      try {
        await api("logout");
        reset();
        loginView("Đã đăng xuất");
      } catch (error) {
        note(error.message, true);
      }
    }, "adm-btn adm-logout");

    $(".adm-panel", box).replaceChildren(
      el("div", { className: "adm-head" },
        el("h2", { textContent: "Bảng điều khiển" }),
        el("small", { textContent: `Nhánh: ${repo.branch}` }),
        headButtons()),
      el("div", { className: "adm-picker" }, picker, button("+ Trang mới", newPage)),
      nav,
      el("div", { className: "adm-body" }, header, views[tab]()),
      el("p", { className: "adm-note", textContent: message || "" }),
      el("div", { className: "adm-foot" }, logout, button("", publish, "adm-btn adm-main adm-publish")));
    footer();
  }

  function reset() {
    repo = draft = null;
    tab = "profile";
    scope = "home";
    seenHash = null;
    dirty.clear();
    files.clear();
    App.fonts.apply(App.config.fonts);
  }

  // Mở bảng thì chọn sẵn trang đang xem
  function followPage() {
    if (window.location.hash === seenHash) return false;
    seenHash = window.location.hash;
    const id = seenHash.slice(1) || "home";
    const next = App.config.nav.some((item) => item.id === id && !item.href) ? id : "home";
    if (next === scope) return false;
    scope = next;
    tab = "";
    return true;
  }

  async function load(message) {
    repo = await api("status");
    // Giá trị hiển thị = config.js + data/site.json mới nhất trong kho
    const merged = JSON.parse(JSON.stringify(App.config));
    try {
      const site = JSON.parse(repo.site);
      App.siteData.merge(merged, site);
      // Các bảng tra phải lấy nguyên từ kho, nếu gộp thì mục đã xóa sẽ sống lại
      ["fonts", "pages", "overrides"].forEach((key) => { if (site[key]) merged[key] = JSON.parse(JSON.stringify(site[key])); });
    } catch (error) {
      message = "data/site.json đang lỗi cú pháp, hãy sửa trong mục Tệp";
    }
    draft = merged;
    followPage();
    render(message);
  }

  function siteChange() {
    const pending = files.get(SITE);
    const site = JSON.parse(pending?.content !== undefined ? fromBase64(pending.content) : repo.site);
    dirty.forEach((section) => { site[section] = draft[section]; });
    return toBase64(`${JSON.stringify(site, null, 2)}\n`);
  }

  async function publish() {
    const control = $(".adm-publish", box);
    control.disabled = true;
    note("Đang cập nhật...");
    try {
      const pending = new Map(files);
      if (dirty.size) pending.set(SITE, { content: siteChange() });
      const changes = [...pending].map(([path, change]) => ({ path, ...change }));
      await api("publish", { head: repo.head, changes });
      dirty.clear();
      files.clear();
      await load("Đã gửi lên. Vercel đang deploy, khoảng 1 phút sau tải lại trang để xem.");
    } catch (error) {
      note(error.message, true);
      footer();
    }
  }

  async function show() {
    const panel = $(".adm-panel", box);
    if (repo) { // giữ nguyên phần đang sửa khi đóng rồi mở lại
      if (followPage()) render();
      return;
    }
    panel.replaceChildren(el("p", { className: "adm-note", textContent: "Đang tải..." }));
    try {
      await load();
    } catch (error) {
      repo = null;
      loginView(error.status === 401 ? "" : error.message);
      if (error.status !== 401) $(".adm-note", box).classList.add("is-error");
    }
  }

  function init() {
    const gear = $("#adminToggle");
    if (App.config.admin.button !== "on") return;
    gear.hidden = false;
    gear.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.3 7.3 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.3 7.3 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.3 7.3 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.3 7.3 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1)"/></svg>';

    box = el("div", { className: "adm", hidden: true }, el("section", { className: "adm-panel" }));
    box.setAttribute("aria-label", "Bảng điều khiển Admin");
    document.body.append(box);

    setDock(App.storage.get(DOCK) === "right");
    gear.addEventListener("click", () => setOpen(box.hidden));
    window.addEventListener("beforeunload", (event) => {
      if (changeCount()) event.preventDefault();
    });
  }

  App.admin = { init };
})(window.App = window.App || {});
