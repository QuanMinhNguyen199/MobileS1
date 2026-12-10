// Thang chữ của màn Cài đặt: chỉ hai tầng nội dung, cộng tiêu đề màn.
// Cỡ chữ là token typography.settings.* (Figma: Settings/…), mỗi vai trò có bản điện thoại và bản desktop (từ 768px).
//   title     – tiêu đề màn / mục (16 đậm).
//   label     – tầng 1: tên dòng, giá trị đang chọn, ô nhập. Điện thoại 16 như app native; máy tính 14 đậm vừa.
//   value     – giá trị đang chọn bên phải dòng: cùng cỡ với nhãn, chỉ nhạt màu để nhãn vẫn đứng trước.
//   secondary – tầng 2: mô tả, ghi chú, chân nhóm, phiên bản, bộ đếm. Điện thoại 14; máy tính 13.
//   group     – tên nhóm: cỡ tầng 2 nhưng đậm vừa, nhạt màu, để tách nhóm mà không tranh với nhãn.
// Nút và nút chọn liền dùng text-body (14) ở cả hai khổ: là điều khiển, không phải nội dung.
export const TYPE = {
  title: "text-heading-chat-title",
  label: "text-settings-label md:text-settings-label-desktop",
  value: "text-settings-label text-settings-text-muted md:text-settings-value-desktop",
  secondary: "text-settings-secondary text-pretty text-settings-text-muted md:text-settings-secondary-desktop",
  group: "text-settings-group text-settings-text-muted md:text-settings-group-desktop",
};
