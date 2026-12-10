import { useEffect, useId } from "react";
import { buttonStyles, closeOnBackdrop } from "@/lib/dialog.js";
import useModal from "@/hooks/useModal.js";

// Hộp thoại modal gốc của trình duyệt: khóa trang, giữ focus, Esc để hủy, đóng xong trả focus về nút đã mở.
// closedby="any": bấm ra ngoài cũng hủy; trình duyệt chưa hỗ trợ thì dùng closeOnBackdrop (lib/dialog.js).
export function ModalDialog({ ref, children, ...props }) {
  return (
    <dialog
      ref={ref}
      closedby="any"
      onClick={closeOnBackdrop}
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-menu-border bg-menu-bg p-5 text-menu-text shadow-card backdrop:bg-overlay-scrim"
      {...props}
    >
      {children}
    </dialog>
  );
}

// Hỏi lại trước thao tác khó hoàn tác. target: bất kỳ giá trị khác null để mở; onConfirm(target) khi bấm nút xác nhận;
// onDone() khi hộp đóng (dù xác nhận hay hủy). Mặc định focus vào "Hủy".
export function ConfirmDialog({ target, title, confirmLabel, onConfirm, onDone, children }) {
  const ref = useModal(target);
  const id = useId();
  useEffect(() => {
    if (target) ref.current.querySelector("button[value=cancel]").focus();
  }, [target, ref]);
  return (
    <ModalDialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-desc`}
      onClose={() => {
        if (ref.current.returnValue === "confirm" && target) onConfirm(target);
        onDone();
      }}
    >
      <h2 id={`${id}-title`} className="m-0 text-heading-chat-title">
        {title}
      </h2>
      <div id={`${id}-desc`} className="mt-2 space-y-2 text-body text-pretty text-menu-text-muted [&_p]:m-0">
        {children}
      </div>
      <form method="dialog" className="mt-5 flex flex-wrap justify-end gap-2">
        <button value="cancel" className={buttonStyles.secondary}>
          Hủy
        </button>
        <button value="confirm" className={buttonStyles.primary}>
          {confirmLabel}
        </button>
      </form>
    </ModalDialog>
  );
}
