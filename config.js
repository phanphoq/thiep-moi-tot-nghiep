/**
 * Cấu hình thông tin Lễ Tốt Nghiệp — Đại học Giao thông Vận tải TP.HCM (UTH)
 * -------------------------------------------------------------------------
 * Bạn chỉ cần chỉnh sửa các thông tin trong file này:
 * nội dung hiển thị trên thiệp, nút Google Maps và nút Google Calendar
 * sẽ tự động cập nhật đồng bộ theo.
 */
window.GRADUATION_CONFIG = {
  // Thông tin chủ nhân thiệp
  ownerName: "Phan Thế Phong",
  monogram: "PTP",
  classLabel: "CLASS OF 2027",
  major: "Sinh viên ngành Công nghệ Thông tin",
  school: "Trường Đại học Giao thông Vận tải TP.HCM (UTH)",
  schoolShort: "ĐẠI HỌC GIAO THÔNG VẬN TẢI TP.HCM",

  // Thời gian tổ chức lễ tốt nghiệp
  // >>> CHỈNH SỬA NGÀY & GIỜ CHÍNH THỨC TẠI ĐÂY <<<
  dateTimeDisplay: "08:00, Thứ Bảy, ngày 15/05/2027",

  // Thời gian chuẩn để tạo sự kiện Google Calendar & đếm ngược (múi giờ Việt Nam)
  // Định dạng: YYYY-MM-DDTHH:mm:ss+07:00
  calendarStartISO: "2027-05-15T08:00:00+07:00",
  calendarEndISO: "2027-05-15T11:30:00+07:00",
  timeZone: "Asia/Ho_Chi_Minh",
  showCountdown: true,

  // Địa điểm tổ chức
  // >>> CHỈNH SỬA CƠ SỞ UTH CHÍNH THỨC TẠI ĐÂY <<<
  locationDisplay: "Cơ sở 1 - Số 2 Võ Oanh, P.25, Q. Bình Thạnh, TP.HCM",
  copyAddressText:
    "Trường ĐH Giao thông Vận tải TP.HCM (Cơ sở 1), Số 2 Võ Oanh, P.25, Q. Bình Thạnh, TP.HCM",
  mapsQuery:
    "Trường Đại học Giao thông Vận tải TP.HCM Cơ sở 1, Số 2 Võ Oanh, Phường 25, Bình Thạnh, Thành phố Hồ Chí Minh",
  mapsUrl: "https://maps.app.goo.gl/3U9deMqnBqmYmwxr8",

  // Lịch trình dự kiến (có thể sửa giờ hoặc nội dung cho phù hợp thực tế)
  schedule: [
    { time: "08:00", text: "Đón khách & chụp ảnh kỷ niệm tại sảnh" },
    { time: "08:30", text: "Nghi thức Lễ trao bằng Tốt nghiệp" },
    { time: "10:30", text: "Chụp ảnh lưu niệm cùng gia đình & bạn bè" },
  ],

  // Gợi ý nhỏ cho khách tham dự (đặt chuỗi rỗng "" nếu muốn ẩn)
  guestNote:
    "Trang phục gợi ý: thanh lịch (trắng, xanh navy hoặc be). Khuyến khích đến sớm 15 phút để gửi xe thuận tiện.",

  // Liên hệ nhanh khi tới cổng (để trống "" nếu chưa muốn hiển thị)
  contactPhone: "",

  // Nội dung sự kiện khi bấm "Thêm vào Google Calendar"
  calendarTitle: "Lễ Tốt Nghiệp Đại học — Phan Thế Phong (UTH)",
  calendarDetails:
    "Tham dự Lễ Tốt Nghiệp của Phan Thế Phong - Sinh viên ngành Công nghệ Thông tin, Trường Đại học Giao thông Vận tải TP.HCM (UTH). Hẹn gặp bạn tại buổi lễ!\nBản đồ: https://maps.app.goo.gl/3U9deMqnBqmYmwxr8",

  // Lời mời hiển thị trên thiệp (tự nhiên, gần gũi)
  invitationMessage:
    "Bốn năm giảng đường UTH sắp khép lại bằng một buổi lễ thật đặc biệt. Sự có mặt của bạn trong ngày vui này sẽ giúp những bức ảnh và kỷ niệm tốt nghiệp của mình thêm trọn vẹn.",

  // Giá trị mặc định khi mở link không có tham số ?xung=...&ten=...
  defaultSalutation: "Thân mời",
  defaultGuestName: "Bạn",

  // Danh sách khách được mời hiển thị trôi ngang phía trên "Khoảnh khắc tốt nghiệp"
  // (Ngoài danh sách này, trang tự động lấy thêm các tên bạn đã tạo link ở tao-link.html,
  //  khách mở link ?ten=... và mọi lời chúc từ RSVP / Google Sheets.
  //  Khi người được mời gửi lời chúc sau, tên sẽ tự động ghép thêm " - lời chúc".)
  invitedGuests: [],

  // Thời gian chờ ngẫu nhiên (giây) để mỗi người xuất hiện trở lại sau khi trôi hết màn hình (4 - 6 giây)
  wishMarqueeRepeatMinSec: 4,
  wishMarqueeRepeatMaxSec: 6,

  // Liên kết đồng bộ RSVP (Google Apps Script Web App & bảng Google Sheets)
  rsvpEndpoint:
    "https://script.google.com/macros/s/AKfycbwtC3BNYKVK8h88GkNdQBclOTg9jBuP-Ftc3HhnYuoA75f27Bs2Xal68i_9j3oFrSss/exec",
  rsvpSheetUrl:
    "https://docs.google.com/spreadsheets/d/1c1-VZ2_mDyQ5DJdwE3Jc_jJTHLL2lBANtufkiAW5Q7M/edit",
};
