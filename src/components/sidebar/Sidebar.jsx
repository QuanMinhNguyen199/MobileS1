import { useState } from "react";
import { LOGIN_ASSETS } from "@/data/assets.js";
import { CURRENT_USER, FILTERS } from "@/data/mock.js";
import { DESKTOP_CONVERSATIONS_ID } from "@/lib/constants.js";
import { filterConversations } from "@/lib/conversations.js";
import { ChatIcon, CloseIcon, EditIcon, FavoriteIcon, PanelIcon, UnreadIcon } from "@/icons/index.jsx";
import ConversationItem from "./ConversationItem.jsx";
import FilterMenu from "./FilterMenu.jsx";
import Settings from "./Settings.jsx";

const FILTER_ICONS = { unread: UnreadIcon, favorite: FavoriteIcon };
const FILTER_OPTIONS = [
  { key: null, label: "Tất cả", Icon: ChatIcon },
  ...FILTERS.map((f) => ({ ...f, Icon: FILTER_ICONS[f.key] })),
];

// Sidebar đỏ thương hiệu. Kiểu chữ: Plus Jakarta Sans cho tên sản phẩm, Inter cho phần còn lại.
// onClose: có trong ngăn kéo (điện thoại). onCollapse/collapseLabel: có trên máy tính (thu gọn / mở cố định).
// logoRef/logoHidden: logo hạ cánh của chuyển cảnh đăng nhập (Root.jsx).
export default function Sidebar({
  conversations,
  activeId,
  showActive,
  onOpen,
  onUpdate,
  onRequestDelete,
  onNewChat,
  onLogout,
  query,
  onQuery,
  logoRef,
  logoHidden,
  onClose,
  onCollapse,
  collapseLabel,
  className = "",
}) {
  const [filter, setFilter] = useState(null);
  const [editing, setEditing] = useState(null); // id phiên đang đổi tên
  const items = filterConversations(conversations, { filter, query });

  return (
    <aside
      aria-label="Danh sách hội thoại"
      className={`flex min-h-0 flex-col bg-sidebar-bg pt-[var(--safe-top)] pb-[var(--safe-bottom)] text-sidebar-text ${className}`}
    >
      {/* Thương hiệu */}
      <div className="flex h-16 shrink-0 items-center gap-3 px-4">
        <img
          ref={logoRef}
          src={LOGIN_ASSETS.logo}
          alt=""
          width="512"
          height="512"
          className={`size-8 shrink-0 ${logoHidden ? "invisible" : ""}`}
        />
        <div className="min-w-0 flex-1">
          <p className="font-heading text-heading-brand">GeoAgent</p>
          <p className="text-caption text-sidebar-text-muted">Trợ lý AI thông minh</p>
        </div>
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            aria-label={collapseLabel}
            title={collapseLabel}
            aria-controls={DESKTOP_CONVERSATIONS_ID}
            className="sidebar-collapse -mr-1"
          >
            <PanelIcon />
          </button>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng danh sách hội thoại"
            className="-mr-1 grid size-10 place-items-center rounded-full text-sidebar-icon hover:bg-sidebar-item-bg-hover hover:text-sidebar-text focus-visible:outline-2 focus-visible:outline-sidebar-focus-ring [&_svg]:size-5"
          >
            <CloseIcon />
          </button>
        )}
      </div>

      {/* Tạo hội thoại: biểu tượng + chữ, gọn như Gemini */}
      <div className="px-2">
        <button
          type="button"
          onClick={onNewChat}
          className="flex h-9 items-center gap-3 rounded-full pr-4 pl-3 text-label-small text-sidebar-text transition-colors hover:bg-sidebar-item-bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-focus-ring pointer-coarse:h-11 pointer-coarse:text-body-sidebar-touch [&_svg]:size-[18px] pointer-coarse:[&_svg]:size-5"
        >
          <EditIcon />
          Cuộc trò chuyện mới
        </button>
      </div>

      {/* Ô tìm kiếm: nền đỏ tối, viền và placeholder đủ rõ; nút xóa chỉ hiện khi đã gõ */}
      <label className="relative mx-3 mt-2 flex h-9 items-center rounded-full border border-search-border bg-search-bg px-4 focus-within:border-search-border-focus focus-within:ring-1 focus-within:ring-search-border-focus pointer-coarse:h-11">
        <span className="sr-only">Tìm hội thoại</span>
        <input
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onQuery("")}
          placeholder="Tìm hội thoại"
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-body-small text-search-text outline-none placeholder:text-search-placeholder pointer-coarse:text-body-sidebar-touch [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            aria-label="Xóa tìm kiếm"
            onClick={() => onQuery("")}
            className="-mr-2 grid size-7 place-items-center rounded-full text-sidebar-icon hover:bg-sidebar-item-bg-hover hover:text-sidebar-text pointer-coarse:size-9 [&_svg]:size-4 pointer-coarse:[&_svg]:size-[18px]"
          >
            <CloseIcon />
          </button>
        )}
      </label>

      {/* Lọc: tên bộ lọc đang áp dụng làm tiêu đề danh sách, nút lọc mở menu (kiểu Gemini) */}
      <div className="mt-3 flex items-center justify-between gap-2 pr-2 pl-5">
        <p
          aria-live="polite"
          className="m-0 truncate text-label-small text-sidebar-text-muted pointer-coarse:text-body-sidebar-touch"
        >
          {FILTER_OPTIONS.find((o) => o.key === filter).label}
        </p>
        <FilterMenu options={FILTER_OPTIONS} value={filter} onChange={setFilter} />
      </div>

      {items.length === 0 ? (
        <p className="m-0 flex-1 px-4 py-8 text-center text-body-small text-sidebar-text-muted pointer-coarse:text-body-sidebar-touch">
          {conversations.length === 0 ? "Chưa có hội thoại nào." : "Không có hội thoại phù hợp."}
        </p>
      ) : (
        <ul className="m-0 min-h-0 flex-1 list-none space-y-0.5 overflow-y-auto px-2 py-2">
          {items.map((c) => (
            <ConversationItem
              key={c.id}
              conversation={c}
              selected={showActive && c.id === activeId}
              editing={editing === c.id}
              onOpen={onOpen}
              onUpdate={onUpdate}
              onEdit={setEditing}
              onRequestDelete={onRequestDelete}
            />
          ))}
        </ul>
      )}

      {/* Người dùng */}
      <div className="border-t border-sidebar-divider px-2 py-2">
        <Settings name={CURRENT_USER.name} onLogout={onLogout} />
      </div>
    </aside>
  );
}
