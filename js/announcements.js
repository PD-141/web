(function (App) {
  const { $ } = App;
  let noticeData = null;
  let username = "";

  function addCopyLink(container, label, value) {
    const link = document.createElement("a");
    link.href = "#copy";
    link.textContent = label;
    link.dataset.copyValue = value;
    container.appendChild(link);
  }

  function renderTicker(name) {
    const track = $("#announcementTrack");
    track.replaceChildren();
    const template = noticeData?.ticker || "Xin chào {name}. Chúc bạn một ngày tốt lành, nếu cần hỗ trợ xin liên hệ Zalo: {zalo} hoặc Email: {email}.";
    const values = {
      name: name || "bạn",
      zalo: { label: "0368840811", value: "0368840811" },
      email: { label: "raikerkeval142@gmail.com", value: "raikerkeval142@gmail.com" }
    };
    const tokenPattern = /(\{name\}|\{zalo\}|\{email\})/g;
    function makeMessage() {
      const message = document.createElement("span");
      message.className = "announcement__message";
      template.split(tokenPattern).forEach((part) => {
        const key = part.slice(1, -1);
        if (part === "{name}") {
          message.append(document.createTextNode(values.name));
        } else if (key === "zalo" || key === "email") {
          const link = document.createElement("a");
          link.href = "#copy";
          link.textContent = values[key].label;
          link.dataset.copyValue = values[key].value;
          message.appendChild(link);
        } else if (part) {
          message.append(document.createTextNode(part));
        }
      });
      message.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", async (event) => {
          event.preventDefault();
          const value = link.dataset.copyValue || link.textContent;
          if (await App.copyText(value)) App.toast.show("Đã copy " + link.textContent);
        });
      });
      return message;
    }
    track.append(makeMessage(), makeMessage());
  }

  function renderNoticeContent(content) {
    const target = $("#noticeContent");
    target.replaceChildren();
    String(content || "").split(";").map((line) => line.trim()).filter(Boolean).forEach((line) => {
      const row = document.createElement("p");
      row.textContent = line;
      target.appendChild(row);
    });
  }

  async function load() {
    try {
      const response = await fetch(App.config.announcements.file, { cache: "no-store" });
      if (!response.ok) throw new Error("Không tải được file thông báo");
      noticeData = await response.json();
    } catch (error) {
      noticeData = { enabled: "off", content: "" };
      console.warn(error);
    }
  }

  function showHomeNotice() {
    if (!noticeData || String(noticeData.enabled).toLowerCase() !== "on") return;
    const modal = $("#homeNotice");
    if (!modal || modal.hidden === false) return;
    renderNoticeContent(noticeData.content);
    modal.hidden = false;
    document.body.classList.add("notice-open");
  }

  function closeNotice() {
    $("#homeNotice").hidden = true;
    document.body.classList.remove("notice-open");
  }

  async function init(name) {
    username = name || App.storage.get(App.config.storage.username, "bạn");
    $("#noticeClose").addEventListener("click", closeNotice);
    $("#homeNotice").addEventListener("click", (event) => {
      if (event.target.id === "homeNotice") closeNotice();
    });
    await load();
    renderTicker(username);
  }

  App.announcements = { init, showHomeNotice, closeNotice };
})(window.App = window.App || {});
