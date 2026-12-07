import { CHAT_TITLE_ID } from "@/lib/constants.js";
import { DownloadIcon, EditIcon, MenuIcon, MoreIcon, TemporaryChatIcon } from "@/icons/index.jsx";
import IconButton from "@/components/ui/IconButton.jsx";
import PopupMenu from "@/components/ui/PopupMenu.jsx";
import Tooltip from "@/components/ui/Tooltip.jsx";

// Header không có thanh: tin nhắn cuộn lên nhạt dần rồi biến mất ở mép trên (giống dải mờ phía trên ô soạn tin).
// Chỉ các nút nổi trên dải mờ. inFlow (điện thoại, khung web đang mở): header nằm trong luồng với nền đặc.
// canToggleTemporary: chỉ có ở màn chat mới, hoặc khi đang trò chuyện tạm thời (để tắt).
// install: { canInstall, install } từ useInstallApp. actions: mục menu ⋮ của phiên đang mở (rỗng nếu chưa lưu).
export default function ChatHeader({
  title,
  inFlow,
  install,
  temporary,
  canToggleTemporary,
  onToggleTemporary,
  onNewChat,
  onMenu,
  actions,
}) {
  return (
    <header
      className={`${inFlow ? "relative shrink-0 bg-chat-bg" : "pointer-events-none absolute inset-x-0 top-0"} z-20 flex items-center gap-3 px-3 pt-[var(--safe-top)] md:px-6`}
    >
      {!inFlow && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-[calc(5rem+var(--safe-top))] bg-linear-to-b/srgb from-chat-header-fade from-40% to-chat-header-fade/0"
        />
      )}
      <div className="flex h-16 min-w-0 flex-1 items-center gap-3">
        {/* Điện thoại: kiểu Gemini, danh sách hội thoại mở từ nút menu */}
        <IconButton
          label="Mở danh sách hội thoại"
          onClick={onMenu}
          data-menu-button
          className="pointer-events-auto -ml-1 md:hidden"
        >
          <MenuIcon />
        </IconButton>
        {/* Tiêu đề ẩn: trình đọc màn hình vẫn biết đang ở phiên nào; Root.jsx chuyển focus vào đây sau khi đăng nhập */}
        <h1 id={CHAT_TITLE_ID} tabIndex={-1} className="sr-only">
          {title}
        </h1>
        <div className="min-w-0 flex-1" />
        {/* Chỉ trên web, khi trình duyệt cài được app (ẩn trong app đã cài) */}
        {install?.canInstall && (
          <button
            type="button"
            onClick={install.install}
            className="pointer-events-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-button-secondary-border bg-chat-bg px-3 text-body font-medium text-button-secondary-text hover:bg-button-secondary-bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring [&_svg]:size-4"
          >
            <DownloadIcon />
            Tải app
          </button>
        )}
        {canToggleTemporary && (
          <Tooltip text={temporary ? "Tắt trò chuyện tạm thời" : "Bật trò chuyện tạm thời"}>
            <IconButton
              label="Trò chuyện tạm thời"
              title={undefined}
              aria-pressed={temporary}
              onClick={onToggleTemporary}
              className="focus-visible:outline-2 focus-visible:outline-focus-ring aria-pressed:bg-icon-button-bg-hover aria-pressed:text-icon-button-icon-hover"
            >
              <TemporaryChatIcon />
            </IconButton>
          </Tooltip>
        )}
        <IconButton label="Cuộc trò chuyện mới" onClick={onNewChat} className="pointer-events-auto md:hidden">
          <EditIcon />
        </IconButton>
        {/* Tùy chọn của phiên đang mở: cùng các mục với menu ⋮ của phiên ở danh sách */}
        {actions.length > 0 && (
          <div className="pointer-events-auto -mr-1 flex">
            <PopupMenu
              label={`Tùy chọn cho phiên “${title}”`}
              title="Tùy chọn"
              icon={<MoreIcon />}
              items={actions}
              triggerClassName="inline-grid size-9 shrink-0 place-items-center rounded-lg text-icon-button-icon hover:bg-icon-button-bg-hover hover:text-icon-button-icon-hover focus-visible:outline-2 focus-visible:outline-focus-ring aria-expanded:bg-icon-button-bg-hover aria-expanded:text-icon-button-icon-hover [&_svg]:size-5"
            />
          </div>
        )}
      </div>
    </header>
  );
}
