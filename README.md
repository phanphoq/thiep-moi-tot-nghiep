# Thiệp mời Lễ Tốt Nghiệp Đại học — UTH

Web app thiệp mời tốt nghiệp cá nhân hóa cho **Phan Thế Phong** (Sinh viên ngành Công nghệ Thông tin — Trường Đại học Giao thông Vận tải TP.HCM). Xây dựng hoàn toàn bằng HTML, CSS và JavaScript thuần, tối ưu mobile-first cho Zalo, Messenger, Safari iOS và Chrome Android, sẵn sàng deploy miễn phí lên GitHub Pages.

## Cấu trúc thư mục

- `index.html` — Trang thiệp mời gửi cho khách (hiệu ứng phong bì dấu sáp, pháo giấy confetti, khung ảnh 3:4, bản đồ & lịch).
- `tao-link.html` — Trang quản trị riêng giúp tạo link cá nhân hóa (`?xung=...&ten=...`), sao chép nhanh và lưu lịch sử trên `localStorage`.
- `config.js` — Tệp cấu hình tập trung (ngày giờ tổ chức, địa điểm cơ sở UTH, lời mời, thông tin lịch Google Calendar).
- `style.css` — Hệ thống giao diện UTH dùng chung cho cả 2 trang.
- `invite.js` — Xử lý tham số URL, hiệu ứng mở thiệp, fallback SVG cho `avatar.jpg` và nút tiện ích.
- `tao-link.js` — Xử lý tạo link, sao chép đa trình duyệt và quản lý lịch sử `localStorage`.
- `.nojekyll` — Giúp GitHub Pages phục vụ trực tiếp các file tĩnh mà không qua Jekyll.

## Hướng dẫn nhanh

1. **Thêm ảnh tốt nghiệp & nhạc nền:**
   - Đặt ảnh chân dung tỷ lệ dọc `3:4` vào cùng thư mục dự án và đặt tên `avatar.jpg`.
   - Đặt file nhạc nền nhẹ nhàng vào cùng thư mục và đặt tên `music.mp3` (nhạc tự phát khi khách bấm **"Mở thiệp"**).
2. **Cập nhật ngày giờ & địa điểm:** Mở file `config.js` và sửa các trường `dateTimeDisplay`, `calendarStartISO`, `calendarEndISO`, `locationDisplay` và `mapsQuery`.
3. **Kết nối RSVP & Dải lời chúc chạy ngang với Google Sheets:** Mở Google Sheets → **Tiện ích mở rộng → Apps Script**, dán hàm `doPost(e)` (ghi RSVP + lời chúc) cùng `doGet(e)` (trả về danh sách toàn bộ lời chúc đã xác nhận) rồi triển khai **Ứng dụng web** (Quyền truy cập: *Bất kỳ ai*), sau đó dán URL `/exec` vào biến `RSVP_ENDPOINT` ở đầu file `invite.js`.
4. **Cập nhật Album ảnh sau buổi lễ:** Dán link Google Photos hoặc Google Drive vào biến `PHOTO_ALBUM_URL` ở đầu file `invite.js` (và đặt `highlight-1.jpg` ... `highlight-4.jpg` nếu muốn hiển thị ảnh preview).
5. **Đưa lên GitHub Pages:** Push toàn bộ file lên repository GitHub, vào **Settings → Pages**, chọn nhánh `main` và thư mục `/ (root)` rồi bấm **Save**.

## Bản quyền âm nhạc

- Nhạc nền `music.mp3`: **"Heartwarming"** — Kevin MacLeod (`incompetech.com`), cấp phép theo [Creative Commons: By Attribution 4.0 License](https://creativecommons.org/licenses/by/4.0/).
