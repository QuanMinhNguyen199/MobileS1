import { conversationActions, isFavorite, topicOf } from "@/lib/conversations.js";
import { focusLater } from "@/lib/focus.js";
import { FavoriteFilledIcon, MoreIcon } from "@/icons/index.jsx";
import PopupMenu from "@/components/ui/PopupMenu.jsx";

// Một dòng phiên trong danh sách (kiểu ChatGPT/Gemini): một dòng chủ đề, chữ sáng hơn nhãn bộ lọc phía trên.
// Chưa đọc: chữ đậm và chấm vàng. Menu ⋮ hiện khi rê chuột / focus / đang mở; màn hình cảm ứng luôn hiện.
// Đổi tên: ô nhập tại chỗ (editing). Xóa: App mở hộp xác nhận chung (dùng cả cho menu ở header).
export default function ConversationItem({
  conversation: c,
  selected,
  editing,
  onOpen,
  onUpdate,
  onEdit,
  onRequestDelete,
}) {
  const unread = c.unread && !selected;
  const topic = topicOf(c);
  const actions = conversationActions(c, {
    selected,
    canDelete: true,
    onUpdate,
    onRename: () => onEdit(c.id),
    renameMovesFocus: true,
    onDelete: () => onRequestDelete({ id: c.id, topic, from: "sidebar" }),
  });

  // Đổi tên: Enter / rời ô thì lưu, Esc thì hủy; xong trả focus về dòng của phiên
  const finishRename = (input, save) => {
    const li = input.closest("li");
    const value = input.value.trim();
    if (save && value && value !== topic) onUpdate(c.id, (x) => ({ ...x, topic: value }));
    onEdit(null);
    focusLater(() => li?.querySelector("button[data-id]"));
  };

  return (
    <li className="group/item relative">
      {editing ? (
        <input
          aria-label="Tên mới của phiên chat"
          defaultValue={topic}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          onBlur={(e) => finishRename(e.currentTarget, !e.currentTarget.dataset.cancel)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
            if (e.key === "Escape") {
              e.stopPropagation();
              e.currentTarget.dataset.cancel = "1";
              e.currentTarget.blur();
            }
          }}
          className="block h-9 w-full rounded-full border border-search-border-focus bg-search-bg px-3 text-body-small text-search-text outline-none pointer-coarse:h-11 pointer-coarse:text-body-sidebar-touch"
        />
      ) : (
        <>
          <button
            type="button"
            data-id={c.id}
            data-unread={unread || undefined}
            aria-current={selected ? "true" : undefined}
            title={topic}
            onClick={() => onOpen(c.id)}
            className={`flex min-h-9 w-full items-center gap-2 rounded-full py-1.5 pr-3 pl-3 text-left text-label-list-title transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sidebar-focus-ring pointer-coarse:min-h-11 pointer-coarse:pr-13 pointer-coarse:text-body-sidebar-touch pointer-fine:group-focus-within/item:pr-11 pointer-fine:group-hover/item:pr-11 pointer-fine:group-has-aria-expanded/item:pr-11 ${
              selected
                ? "bg-sidebar-item-bg-selected font-medium text-sidebar-item-text-selected"
                : unread
                  ? "font-unread text-sidebar-text hover:bg-sidebar-item-bg-hover"
                  : "text-sidebar-item-text hover:bg-sidebar-item-bg-hover"
            }`}
          >
            <span className="min-w-0 flex-1 truncate">{topic}</span>
            {isFavorite(c) && (
              <>
                <FavoriteFilledIcon size={14} className="shrink-0 pointer-coarse:size-4" />
                <span className="sr-only">Yêu thích</span>
              </>
            )}
            {unread && (
              <>
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-sidebar-unread-dot" />
                <span className="sr-only">Chưa đọc</span>
              </>
            )}
          </button>
          <div className="absolute inset-y-0 right-1 flex items-center">
            <PopupMenu
              label={`Tùy chọn cho phiên “${topic}”`}
              title="Tùy chọn"
              icon={<MoreIcon />}
              items={actions}
              triggerClassName={`grid size-8 place-items-center rounded-full opacity-0 transition-opacity group-focus-within/item:opacity-100 group-hover/item:opacity-100 focus-visible:outline-2 focus-visible:outline-sidebar-focus-ring aria-expanded:opacity-100 motion-reduce:transition-none pointer-coarse:size-10 pointer-coarse:opacity-100 [&_svg]:size-[18px] pointer-coarse:[&_svg]:size-5 ${
                selected
                  ? "text-sidebar-item-action-icon-selected hover:bg-sidebar-item-action-bg-hover-selected aria-expanded:bg-sidebar-item-action-bg-hover-selected"
                  : "text-sidebar-item-action-icon hover:bg-sidebar-item-bg-hover hover:text-sidebar-text aria-expanded:bg-sidebar-item-bg-hover aria-expanded:text-sidebar-text"
              }`}
            />
          </div>
        </>
      )}
    </li>
  );
}
