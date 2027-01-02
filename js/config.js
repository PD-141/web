(function (App) {
  App.config = {
    storage: {
      username: "pd.username",
      defaultTrack: "pd.defaultTrack",
      volume: "pd.volume",
      introOff: "pd.introOff",
      skipIntro: "pd.skipIntro"
    },

    // Nút bánh răng mở bảng Admin: "on" = hiện, "off" = ẩn
    admin: {
      button: "on"
    },

    // Công cụ cản DevTools, mỗi mục "on" / "off"
    devGuard: {
      clearConsole: "on",
      blockKeys: "on",
      // Chặn chuột phải (vẫn cho ở ô nhập, liên kết và phần tử có data-allow-context)
      blockContext: "on",
      warning: "on",
      notice: "Reverse engineering PD丶Syun is a violation of the terms of service. We reserves the right to ban your account/IP for usage of Dev Tools",
      stop: "Dừng lại!",
      detail: "Đây là một tính năng của trình duyệt dành cho các nhà phát triển. Nếu ai đó bảo bạn sao chép rồi dán nội dung nào đó vào đây để bật một tính năng của trang web hoặc \"hack\" tài khoản, đó là hành vi lừa đảo và sẽ khiến bạn phải đối mặt với một số vấn đề pháp lý hoặc bị đánh cắp thông tin."
    },

    // Bộ đếm khách ở góc khối About (cần cài Upstash trên Vercel). "show": "on" = hiện
    // "mode": "both" = người xem và thiết bị tách riêng, "sum" = gộp thành 1 số người xem
    counter: {
      show: "on",
      mode: "both"
    },

    // Trạng thái nhận commission trên trang chủ
    commission: {
      show: "on",
      status: "closed" // "open" hoặc "closed"
    },

    // Nút "Báo cáo?" trên trang chủ. links: id lấy từ "socials" bên dưới
    report: {
      button: "on",
      message: "Hãy chắc chắn bạn gặp vấn đề thật sự trước khi gửi báo cáo nhé. Liên hệ mình qua:",
      links: ["facebook", "instagram", "zalo"]
    },

    // Nội dung riêng cho từng trang: { "documents": [{ type: "heading" | "text" | "image" | "link", value, label }] }
    // Trang không có mục nào thì giữ nguyên như cũ
    pages: {},

    // Font chữ theo từng vị trí (chọn trong bảng Admin), vd { "home.name": "Charm" }
    fonts: {},

    // Cây Noel hiện cho người chưa tự chọn: "v1", "v2" hoặc "v3" (Thiên Hà)
    noel: {
      version: "v1"
    },

    // Nền trang chủ: "ink" (thủy mặc, mặc định) hoặc "galaxy" (thiên hà). lines: thơ bay lên, trống = Hiệp khách hành
    homeBg: {
      type: "ink",
      lines: []
    },

    // Khối Information ở trang chủ
    information: {
      zodiac: "Ma Kết",
      status: "Độc Thân / Ly Thân [N] ",
      location: "Việt Trì/Phú Thọ",
      movies: [
        "Khi Em Mỉm Cười Rất Đẹp/Rơi Vào Nụ Cười Của Em [Falling Into Your Smile]",
        "Khoảnh Khắc Ngọt Ngào",
        "Ngôn Ngữ Tình Yêu",
        "Lặng Yên Dưới Vực Sâu"
      ],
      books: [
        "Giải phẫu trái tim tan vỡ",
        "Đám trẻ ở đại dương đen",
        "Lạc giữa tần số không người nghe",
        "Ôm lấy phần điên trong bạn",
        "Nơi vết thương ánh sáng rọi vào",
        "999 Lá thư (chưa chắc) gửi tới em"
      ]
    },

    // Chữ ở màn nhập tên, bảng quay lại và chân trang
    texts: {
      gateLabel: "Điền tên truy cập của bạn",
      gateButton: "Xác nhận",
      gateNote: "Lưu ý: Tên truy cập sẽ lưu và không thể thay đổi trừ khi xóa cache web.",
      resumeTitle: "Bạn đã từng đăng nhập vào trung tâm",
      resumeText: "Bạn có muốn bỏ qua phần tải dữ liệu không?",
      footer: "Cre: PD丶Syun | Do Not Copyright ©"
    },

    profile: {
      name: "PD丶Syun",
      caption: ["\"If this year we can't fall in love, wait next year we can love in fall\"", "I'll always wait."],
      about: "Hello, I'm Phuong Duy, also known as Louis or Keval. I'm a Front-end Developer currently pursuing a degree in Information Technology at Hung Vuong University.",
      birth: { year: 2005, month: 1, day: 14 },
      timeZone: "Asia/Ho_Chi_Minh",
      timeZoneLabel: "(ASIA/Viet_Nam)",
      emails: ["tongduy414@gmail.com", "raikerkeval142@gmail.com", "pd.syun.141@gmail.com"],
      languages: "English, Vietnamese"
    },

    intro: {
      title: "解码特工档案",
      subtitle: "\"Giải Mã Hồ Sơ Đặc Vụ\"",
      minDuration: 4800,
      sound: "ms/callend.mp3"
    },

    placeholder: {
      title: "Đang bổ sung dữ liệu",
      // Chữ ở trang mới tạo chưa có nội dung (không có thanh tiến độ)
      emptyTitle: "Đang cập nhật",
      image: "assets/images/placeholder.gif",
      progress: { start: [2026, 12, 20], days: 60, doneTitle: "Trung tâm đang xử lý quyền truy cập" }
    },

    nav: [
      { id: "home", label: "Trang chủ" },
      { id: "projects", label: "Cây Noel", icon: "santaHat" },
      { id: "documents", label: "Văn Học" },
      { id: "melissa", label: "Melissa" },
      { id: "specs", label: "Thông số", target: "professionalSkills" },
      { id: "games", label: "Kho info game" },
      { id: "archive", label: "Kho lưu trữ" }
    ],

    copyMessage: "Đã copy",

    announcements: {
      file: "data/notifications.json",
      gameInfoFile: "data/game-info.json"
    },

    // Nút chọn pet cursor trên thanh menu: "on" = hiện, "off" = ẩn
    petButton: "off",

    pets: [
      { id: "neko", name: "Neko", glyph: "🐈" },
      { id: "white-cat", name: "Mèo trắng", glyph: "🐈‍⬜" },
      { id: "black-cat", name: "Mèo đen", glyph: "🐈‍⬛" },
      { id: "fox", name: "Cáo", glyph: "🦊" },
      { id: "rabbit", name: "Thỏ", glyph: "🐇" },
      { id: "paw", name: "Bàn chân", glyph: "🐾" }
    ],

    socials: [
      { id: "facebook", label: "Facebook", type: "link", value: "https://www.facebook.com/profile.php?id=61597117979020" },
      { id: "instagram", label: "Instagram", type: "link", value: "https://www.instagram.com/duypt_141/" },
      { id: "discord", label: "Discord", type: "copy", value: "louis_141" },
      { id: "tiktok", label: "TikTok", type: "link", value: "https://www.tiktok.com/@pd_n141" },
      { id: "spotify", label: "Spotify", type: "link", value: "https://open.spotify.com/user/317jx57z2lnyjaqk56fqscbcg6ka" },
      { id: "zalo", label: "Zalo", type: "copy", value: "0368840811" }
    ],

    // Huy hiệu cạnh tên. Huy hiệu liên kết được tạo tự động từ "socials" ở trên.
    // Thêm huy hiệu mới: { image, label }; "wide: true" dành cho ảnh ngang
    badges: [
      { image: "assets/images/badges/friendly.webp", label: "Thân thiện" },
      { image: "assets/images/badges/100-games.webp", label: "Đã chơi ≥ 100 Game" },
      { image: "assets/images/badges/valorant.webp", label: "Valorant" },
      { image: "assets/images/badges/counter-strike.png", label: "Counter Strike 2" },
      { image: "assets/images/badges/counter-strike-2.png", label: "Counter Strike" },
      { image: "assets/images/badges/minecraft.png", label: "Minecraft", wide: true }
    ],

    skills: [
      { name: "Python", value: 85 },
      { name: "Java", value: 87 },
      { name: "SQL", value: 70 },
      { name: "JavaScript", value: 81 },
      { name: "Github", value: 86 },
      { name: "PS/AE", value: 91 },
      { name: "HTML/CSS", value: 88 },
      { name: "UI/UX", value: 82 },
      { name: "Node.js", value: 68 },
      { name: "Vercel", value: 72 }
    ],

    music: {
      // Sóng nhạc trên bong bóng: "on" = hiện, "off" = tắt
      wave: "off",
      folder: "ms",
      api: "/ms/music.json",
      extensions: ["mp3", "m4a", "aac", "wav", "ogg", "flac", "opus", "weba"],
      defaultOrder: ["Như_Một_Người_Rưng", "LAVIEM", "Nơi_Này_Có_Anh", "Người_Ấy_-_Trịnh_Thăng_Bình"],
      // "on"  = mỗi lần vào web sẽ phát ngẫu nhiên 1 bài trong defaultOrder trước
      // "off" = phát theo đúng thứ tự sắp xếp trong defaultOrder
      randomStart: "on",
      refreshInterval: 20000
    },

    preload: [
      "assets/images/avatar.jpg",
      "assets/images/cover.jpg",
      "assets/images/logo-menu.gif",
      "assets/images/menu-bg.jpg",
      "assets/images/music-cover.png",
      "assets/images/placeholder.gif"
    ]
  };
})(window.App = window.App || {});
