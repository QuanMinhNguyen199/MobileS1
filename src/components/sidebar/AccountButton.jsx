import useSettings from "@/hooks/useSettings.js";
import { CogIcon } from "@/icons/index.jsx";
import { Avatar } from "@/components/ui/Avatar.jsx";

// Avatar + tên người dùng ở cuối sidebar: mở hộp Cài đặt (components/settings/SettingsDialog.jsx).
// Tên lấy từ Cài đặt › Tài khoản › Tên hiển thị. Hộp đóng thì trình duyệt trả focus về nút này.
export default function AccountButton({ onOpen }) {
  const [{ displayName }] = useSettings();
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onOpen}
      className="group flex w-full items-center gap-3 rounded-2xl px-2 py-1.5 text-left text-sidebar-text transition-colors hover:bg-sidebar-item-bg-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sidebar-focus-ring"
    >
      <Avatar name={displayName} size={28} tone="frame" />
      <span className="min-w-0 flex-1 truncate text-label-small pointer-coarse:text-body-sidebar-touch">
        {displayName}
        {/* Chỉ hiện tên; trình đọc màn hình vẫn biết đây là nút mở tài khoản và cài đặt */}
        <span className="sr-only">, tài khoản và cài đặt</span>
      </span>
      <CogIcon
        aria-hidden="true"
        className="size-[18px] text-sidebar-icon transition-colors group-hover:text-sidebar-text pointer-coarse:size-5"
      />
    </button>
  );
}
