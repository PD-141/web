# Web cá nhân PD丶Syun - Hướng dẫn

## Cấu trúc thư mục

| Đường dẫn | Nhiệm vụ |
|---|---|
| `index.html` | Khung HTML của toàn bộ trang |
| `server.js` | Máy chủ nhỏ (Node.js): phục vụ web và quét thư mục `ms` để tự cập nhật danh sách nhạc |
| `ms/` | **Bỏ file nhạc vào đây** (mp3, m4a, aac, wav, ogg, flac, opus); `callend.mp3` là nhạc intro |
| `assets/images/` | Toàn bộ hình ảnh (avatar, bìa, logo, nền menu, ảnh bong bóng nhạc, gif, favicon tròn) |
| `css/base.css` | Biến màu, reset, bố cục chung, trang "Đang bổ sung dữ liệu", thông báo |
| `css/effects.css` | Hiệu ứng LED RGB (viền, thanh menu, chữ tên) |
| `css/gate.css` | Bảng nhập tên truy cập (sương trắng, thanh loading) |
| `css/intro.css` | Intro (khung camera, chữ đỏ glitch, sập nguồn, chữ xanh) |
| `css/navbar.css` | Thanh menu |
| `css/profile.css` | Ảnh bìa, avatar, mạng xã hội, bảng thông tin, kỹ năng |
| `css/player.css` | Bong bóng nhạc, bảng điều khiển, danh sách phát |
| `js/config.js` | **Toàn bộ dữ liệu cá nhân và cài đặt** (tên, mô tả, ngày sinh, liên kết, kỹ năng, menu, nhạc) |
| `js/utils.js` | Hàm dùng chung: lưu trữ, thời gian thực, tính tuổi, copy |
| `js/icons.js` | Các icon SVG |
| `js/badges.js`, `css/badges.css` | Huy hiệu cạnh tên; dữ liệu ở `badges` trong `js/config.js` |
| `js/nav-scroll.js` | Dấu ‹ › ở rìa thanh menu trên điện thoại khi còn mục bị che |
| `js/noel.js`, `css/noel.css` | Mở trang Cây Noel (`christmas-tree.html`) ngay trong web, ẩn dần thanh menu |
| `js/toast.js` | Thông báo "Đã copy" |
| `js/preloader.js` | Tải trước ảnh, cấp dữ liệu thật cho thanh tiến trình intro |
| `js/galaxy.js` | Nền thiên hà, sao chuyển động, sao phát sáng, sao băng |
| `js/home-swords.js` | 11 thanh kiếm của nền thủy mặc (3 loại), hiệu ứng tua, mảnh gãy và chòm sao |
| `js/home-bg.js`, `css/home-bg.css` | Nền thủy mặc của trang chủ (vết mực, thơ bay, kiếm mực, giọt mực). Chọn trong Admin → Trang chủ → Nền, hoặc `homeBg` trong `js/config.js` |
| `js/gate.js` | Logic bảng nhập tên truy cập |
| `js/intro.js` | Logic intro |
| `js/profile.js` | Dựng trang chủ: mạng xã hội, thông tin, kỹ năng, đồng hồ, tuổi |
| `js/announcements.js` | Dải thông báo chạy, bảng thông báo và chức năng sao chép liên hệ |
| `js/game-info.js` | Kho info game, thẻ ảnh, tên/ID sao chép và danh hiệu chạy |
| `js/pet-cursor.js` | Pet cursor bám theo con trỏ và bảng chọn pet |
| `data/notifications.json` | Nội dung thông báo; `enabled` nhận `on` hoặc `off`, dấu `;` tạo dòng mới |
| `data/game-info.json` | Danh sách info game hiển thị trong kho |
| `assets/images/game-info-1.png` | Ảnh info game đầu tiên |
| `js/router.js` | Chuyển trang theo menu |
| `js/player.js` | Trình phát nhạc |
| `js/main.js` | Điểm khởi động, nối các phần lại |

## Cách chạy

Cần cài [Node.js](https://nodejs.org). Mở terminal trong thư mục dự án:

```
node server.js
```

Mở trình duyệt tại `http://localhost:3000`.

Không có Node.js thì dùng Python: `python -m http.server 8000` rồi mở `http://localhost:8000`. Danh sách nhạc vẫn tự cập nhật được.

Khi đưa lên hosting tĩnh như Vercel hoặc GitHub Pages, website không chạy `server.js` và hosting thường không cho liệt kê nội dung thư mục `ms`. Dự án đã kèm `ms/music.json` làm danh sách nhạc tĩnh để trình phát hoạt động mà không cần backend.

Khi thêm hoặc xóa nhạc trên hosting tĩnh, hãy cập nhật mảng `files` trong `ms/music.json` với đúng tên file (phân biệt dấu, khoảng trắng và ký tự). Nếu chạy local bằng `node server.js`, danh sách trong file JSON cũng hoạt động bình thường.

## Thêm nhạc

1. Chép file nhạc vào thư mục `ms/`.
2. Không cần làm gì thêm. Danh sách tự cập nhật mỗi 20 giây và mỗi lần mở danh sách phát.

Tên bài hát hiển thị lấy từ tên file (dấu gạch dưới được đổi thành khoảng trắng).

Luồng nhạc:

1. Khi intro bắt đầu: phát `ms/callend.mp3` (lặp lại).
2. Khi trang chính hiện ra: nhạc intro mờ dần rồi chuyển sang danh sách phát.
3. Thứ tự phát: Người Gieo Tương Tư, Nơi Này Có Anh, sau đó các bài còn lại theo thứ tự ngẫu nhiên.

Hai bài đầu được nhận diện theo tên file, nên tên file cần chứa `người gieo tương tư` và `nơi này có anh` (dấu gạch dưới, có dấu hay không dấu đều được). Muốn đổi bài mặc định thì sửa `music.defaultOrder` trong `js/config.js`. Đặt nhạc intro tên `callend.mp3` trong `ms/` hoặc sửa `intro.sound`.

Nút **Mặc định** trong danh sách phát: bài nào được chọn sẽ phát đầu tiên khi vào trang chính, thay cho Người Gieo Tương Tư (lưu trong trình duyệt).

## Chỉnh sửa nội dung

Mọi thứ nằm ở `js/config.js`:

- `profile`: tên, mô tả About, ngày sinh (tuổi tự tính), email, ngôn ngữ, múi giờ
- `socials`: liên kết mạng xã hội. `type: "link"` là mở liên kết, `type: "copy"` là sao chép giá trị
- `skills`: tên kỹ năng và phần trăm
- `nav`: các mục menu
- `copyMessage`: nội dung thông báo khi sao chép
- `intro`: chữ Trung, dòng tiếng Việt, thời gian tối thiểu của intro
- `music.defaultOrder`: từ khóa nhận diện các bài phát đầu tiên

## Thông báo và kho info game

- Mở `data/notifications.json` để sửa nội dung bảng thông báo. Đặt `"enabled": "on"` để hiện bảng khi vào trang chủ hoặc `"off"` để tắt. Mỗi dấu `;` trong `content` sẽ tạo một dòng mới.
- Dải thông báo chạy lấy tên truy cập đã lưu và số Zalo/email được cấu hình trong `js/announcements.js`; nhấn vào số điện thoại hoặc email để sao chép.
- Mở `data/game-info.json` để thêm/sửa thẻ info game. Mỗi mục gồm `name`, `gameId`, `image` và mảng `ranks`. Đặt ảnh trong `assets/images/`; ảnh nên có tỷ lệ 9:16.
- **Ghi chú: Mỗi info sẽ có màu thanh dải nội dung riêng dựa theo ảnh.** Khi thêm info mới, chọn màu theo ảnh của info đó, khai báo `theme` trong `data/game-info.json` và thêm khối `.game-card--<theme>` trong `css/profile.css`. Dải màu của các info cũ đã được duyệt, chỉ đổi khi chủ trang yêu cầu.
- Mục có `"pending": true` hiển thị thẻ "Đang cập nhật" (gif + tên), không có dải nội dung.
- Nút **Thông số** trên menu cuộn tới phần Skills. Nút đổi pet cursor trên menu bật/tắt bằng `petButton` (`"on"` / `"off"`) trong `js/config.js`.

## Lưu ý

- Trình duyệt thường chặn tự phát nhạc khi chưa tương tác. Nếu bị chặn, nhạc sẽ phát ngay khi người dùng nhấp hoặc nhấn phím lần đầu (người dùng mới thì thao tác ở bảng nhập tên đã đủ).
- Sóng nhạc trên bong bóng bật/tắt bằng `music.wave` (`"on"` / `"off"`) trong `js/config.js`. Trên điện thoại âm thanh luôn phát thẳng, sóng (nếu bật) chỉ chuyển động giả lập.
- Tên truy cập lưu trong `localStorage`. Xóa cache/dữ liệu trang để nhập lại.

## App điện thoại

App mở thẳng `https://pd-syun.vercel.app/`, nên sửa web là app tự có bản mới.

- **Android:** cài file `PD-Syun.apk`. Mã nguồn ở `android/`, đóng gói bằng `android/build.sh`. Chỉ cần đóng gói lại khi đổi tên, icon, địa chỉ web hoặc mã trong `android/` (nhớ tăng `versionCode` và dùng đúng keystore cũ).
- **iPhone:** mở web bằng Safari → nút Chia sẻ → **Thêm vào MH chính**.
- Keystore và mật khẩu **không** được đưa lên repo.
- Giao diện riêng cho điện thoại nằm ở `css/mobile.css`.
