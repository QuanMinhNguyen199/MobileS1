// SINH TỰ ĐỘNG bởi scripts/build-tokens.mjs từ tokens/geoagent.tokens.json (nhóm motion). Không sửa tay: sửa token rồi chạy `npm run tokens`.
// Đơn vị giây như Motion. Trong CSS dùng var(--duration-*) và class ease-*.

/** Thời lượng (giây) */
export const duration = {
  press: 0.1, // Nhấn (lún xuống), menu bật lên hiện ra
  fade: 0.12, // Mờ dần ngắn: tooltip, sidebar nổi
  hover: 0.15, // Rê chuột: màu, nền, bóng; menu bật lên đóng
  exit: 0.16, // Phần tử rời màn hình (sidebar nổi ẩn)
  toggle: 0.2, // Đổi trạng thái: xoay icon, nền phủ drawer
  enter: 0.22, // Phần tử vào màn hình (sidebar nổi hiện, màn chào)
  emphasis: 0.3, // Hiện trễ có chủ ý (đang đăng nhập)
  screen: 0.4, // Đổi màn hình (đăng nhập ↔ chat)
  reveal: 0.8, // Mở rộng vòng tròn khi vào app
  blink: 1.2, // Một chu kỳ ba chấm đang trả lời (lặp)
  spin: 1.4, // Một vòng xoay đang tải (lặp)
};

/** Easing cubic-bezier, dùng làm `ease` của Motion */
export const easing = {
  standard: [0, 0, 0.58, 1], // Mặc định cho hover, mờ dần (= ease-out)
  emphasized: [0.2, 0, 0, 1], // Vào màn hình, xoay icon: nhanh đầu, êm cuối
  exit: [0.3, 0, 0.8, 0.15], // Rời màn hình: tăng tốc dần
  expressive: [0.16, 1, 0.3, 1], // Màn chào: bật nhanh rồi lắng
  reveal: [0.65, 0, 0.35, 1], // Mở rộng vòng tròn: êm hai đầu
  pulse: [0.25, 0.1, 0.25, 1], // Nhịp lặp mềm (= ease mặc định của CSS): ba chấm đang trả lời
};

/** Spring, dùng thẳng làm `transition` của Motion */
export const spring = {
  popover: { type: "spring", visualDuration: 0.16, bounce: 0 }, // Thanh trả lời khi chọn chữ
  button: { type: "spring", visualDuration: 0.2, bounce: 0 }, // Nút gửi / mic trong ô soạn tin
  pane: { type: "spring", visualDuration: 0.25, bounce: 0 }, // Khung web bên phải (desktop)
  drawer: { type: "spring", visualDuration: 0.28, bounce: 0 }, // Drawer sidebar (điện thoại)
  flight: { type: "spring", visualDuration: 0.55, bounce: 0 }, // Logo bay giữa màn đăng nhập và chat
  lift: { type: "spring", visualDuration: 0.6, bounce: 0 }, // Màn đăng nhập nâng lên khi vào app
};

/** Hoạt ảnh lặp (CSS dùng class animate-*); stagger là độ lệch giữa các phần tử, giây */
export const animation = {
  typing: { duration: 1.2, ease: [0.25, 0.1, 0.25, 1], stagger: 0.2 }, // Bot đang trả lời: ba chấm sáng lần lượt, chấm sau trễ hơn chấm trước một nhịp stagger
};
