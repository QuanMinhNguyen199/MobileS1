import { useEffect, useId, useRef } from "react";
import { buttonStyles } from "@/lib/dialog.js";
import useModal from "@/hooks/useModal.js";
import { ModalDialog } from "@/components/ui/ModalDialog.jsx";

// Hộp thoại xác nhận xóa và đổi tên phiên chat (ModalDialog: hộp modal gốc của trình duyệt).
const { secondary, primary } = buttonStyles;

// target: { id, topic } hoặc null. onConfirm(id) chạy khi bấm Xóa; onDone() khi hộp đóng (dù xóa hay hủy).
export function DeleteDialog({ target, onConfirm, onDone }) {
  const ref = useModal(target);
  const id = useId();
  useEffect(() => {
    // Mặc định focus vào "Hủy": đây là thao tác không hoàn tác được
    if (target) ref.current.querySelector("button[value=cancel]").focus();
  }, [target, ref]);
  return (
    <ModalDialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-desc`}
      onClose={() => {
        if (ref.current.returnValue === "delete" && target) onConfirm(target.id);
        onDone();
      }}
    >
      <h2 id={`${id}-title`} className="m-0 text-heading-chat-title">
        Xóa phiên chat?
      </h2>
      <p id={`${id}-desc`} className="mt-2 mb-0 text-body text-pretty text-menu-text-muted">
        “{target?.topic}” và toàn bộ tin nhắn trong phiên sẽ bị xóa. Không thể hoàn tác.
      </p>
      <form method="dialog" className="mt-5 flex justify-end gap-2">
        <button value="cancel" className={secondary}>
          Hủy
        </button>
        <button value="delete" className={primary}>
          Xóa
        </button>
      </form>
    </ModalDialog>
  );
}

// Đổi tên từ header (danh sách dùng ô nhập tại chỗ). onSave(id, tên mới) khi bấm Lưu / Enter.
export function RenameDialog({ target, onSave, onDone }) {
  const ref = useModal(target);
  const input = useRef(null);
  const id = useId();
  useEffect(() => {
    if (!target) return;
    input.current.value = target.topic;
    input.current.select();
  }, [target]);
  return (
    <ModalDialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      onClose={() => {
        const value = input.current.value.trim();
        if (ref.current.returnValue === "save" && target && value && value !== target.topic) onSave(target.id, value);
        onDone();
      }}
    >
      <h2 id={`${id}-title`} className="m-0 text-heading-chat-title">
        Đổi tên phiên chat
      </h2>
      <form method="dialog" className="mt-4">
        <label htmlFor={`${id}-input`} className="sr-only">
          Tên mới
        </label>
        <input
          ref={input}
          id={`${id}-input`}
          autoComplete="off"
          maxLength={120}
          className="block h-11 w-full rounded-xl border border-composer-border bg-menu-bg px-3 text-body text-menu-text outline-none focus-visible:border-focus-ring focus-visible:ring-1 focus-visible:ring-focus-ring"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              ref.current.close("save");
            }
          }}
        />
        <div className="mt-5 flex justify-end gap-2">
          <button value="cancel" className={secondary}>
            Hủy
          </button>
          <button value="save" className={primary}>
            Lưu
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
