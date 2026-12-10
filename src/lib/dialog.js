// Dùng chung cho các hộp thoại modal (components/ui/ModalDialog.jsx, Cài đặt).

// Nút trong hộp thoại: phụ (Hủy) và chính (xác nhận)
export const buttonStyles = {
  secondary:
    "h-10 rounded-full border border-button-secondary-border px-4 text-body font-medium text-button-secondary-text hover:bg-button-secondary-bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
  primary:
    "h-10 rounded-full bg-button-primary-bg px-4 text-body font-medium text-button-primary-label hover:bg-button-primary-bg-hover active:bg-button-primary-bg-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
};

const SUPPORTS_CLOSEDBY = typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype;

// Bấm vào nền mờ (ngoài khung hộp thoại) thì hủy, cho trình duyệt chưa hỗ trợ closedby
export function closeOnBackdrop(e) {
  if (SUPPORTS_CLOSEDBY || e.target !== e.currentTarget) return;
  const r = e.currentTarget.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
    e.currentTarget.close("cancel");
  }
}
