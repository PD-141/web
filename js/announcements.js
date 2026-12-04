(function (App) {
  const { $ } = App;
  let noticeData = null;
  let username = "";
  let noticeShownForCurrentVisit = false;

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
    const message = document.createElement("span");
    message.className = "announcement__message";
    message.append(`Xin chào ${name || "bạn"}. Chúc bạn một ngày tốt lành, nếu cần hỗ trợ xin liên hệ Zalo: `);
    addCopyLink(message, "0368840811", "0368840811");
    message.append(" hoặc Email: ");
    addCopyLink(message, "raikerkeval142@gmail.com", "raikerkeval142@gmail.com");
    message.append(". Nếu bạn cần cập nhật thông tin hồ sơ của bạn lên máy chủ, vui lòng gửi thông tin cá nhân qua Email - Trung tâm sẽ phản hồi trong thời gian sớm nhất.");
    track.appendChild(message);
    const clone = message.cloneNode(true);
    track.appendChild(clone);
    track.querySelectorAll('a').forEach((link) => {
      link.addEventListener("click", async (event) => {
        event.preventDefault();
        const value = link.dataset.copyValue || link.textContent;
        if (await App.copyText(value)) App.toast.show("Đã copy " + link.textContent);
      });
    });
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
    noticeShownForCurrentVisit = true;
  }

  function closeNotice() {
    $("#homeNotice").hidden = true;
    document.body.classList.remove("notice-open");
  }

  async function init(name) {
    username = name || App.storage.get(App.config.storage.username, "bạn");
    renderTicker(username);
    $("#noticeClose").addEventListener("click", closeNotice);
    $("#homeNotice").addEventListener("click", (event) => {
      if (event.target.id === "homeNotice") closeNotice();
    });
    await load();
  }

  App.announcements = { init, showHomeNotice, closeNotice };
})(window.App = window.App || {});
