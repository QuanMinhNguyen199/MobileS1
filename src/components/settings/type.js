// Thang chữ của màn Cài đặt: chỉ hai tầng nội dung, cộng tiêu đề màn.
//   title     – tiêu đề màn / mục (16 đậm).
//   label     – tầng 1: tên dòng, giá trị đang chọn, ô nhập. Điện thoại 16 như app native; máy tính 14 đậm vừa.
//   value     – giá trị đang chọn bên phải dòng: cùng cỡ với nhãn, chỉ nhạt màu để nhãn vẫn đứng trước.
//   secondary – tầng 2: mô tả, ghi chú, chân nhóm, phiên bản, bộ đếm. Điện thoại 14; máy tính 13.
//   group     – tên nhóm: cỡ tầng 2 nhưng đậm vừa, nhạt màu, để tách nhóm mà không tranh với nhãn.
// Nút và nút chọn liền dùng text-body (14) ở cả hai khổ: là điều khiển, không phải nội dung.
export const TYPE = {
  title: "text-heading-chat-title",
  label: "text-body-lead md:text-body md:font-medium",
  value: "text-body-lead text-settings-text-muted md:text-body",
  secondary: "text-body text-pretty text-settings-text-muted md:text-body-small",
  group: "text-body font-medium text-settings-text-muted md:text-label-small",
};
