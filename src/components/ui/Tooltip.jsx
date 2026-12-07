import { useState } from "react";

// Bong bóng gợi ý cho nút icon: hiện khi rê chuột (không hiện khi chạm) hoặc focus bằng bàn phím,
// rê chuột lên chính bong bóng vẫn giữ, Esc để ẩn (WCAG 1.4.13). Bong bóng chỉ nhắc lại tên/trạng thái mà nút
// đã đọc qua aria-label/aria-pressed nên ẩn với trình đọc màn hình để không đọc hai lần.
// align: "end" canh mép phải nút (nút sát mép phải màn hình), "center" canh giữa.
export default function Tooltip({ text, align = "end", children }) {
  const [open, setOpen] = useState(false);
  return (
    <span
      className="pointer-events-auto relative inline-flex"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={() => setOpen(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
        }
      }}
    >
      {children}
      {open && (
        // pt-2 thay cho khoảng cách: chuột đi từ nút xuống bong bóng không rời vùng rê
        <span
          aria-hidden="true"
          className={`absolute top-full z-30 pt-2 ${align === "end" ? "right-0" : "left-1/2 -translate-x-1/2"}`}
        >
          <span className="tooltip-bubble block rounded-lg bg-tooltip-bg px-2.5 py-1.5 text-caption font-medium whitespace-nowrap text-tooltip-text shadow-float">
            {text}
          </span>
        </span>
      )}
    </span>
  );
}
