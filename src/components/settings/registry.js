import { SCHEMES } from "@/hooks/useColorScheme.js";
import { supportsNotification } from "@/lib/device.js";
import { AppearanceIcon, CogIcon, HistoryIcon, InfoIcon, NotificationIcon, SettingsIcon } from "@/icons/index.jsx";
import {
  AboutPage,
  AccountPage,
  AdvancedPage,
  AppearancePage,
  HistoryPage,
  NotificationsPage,
  PersonalizationPage,
} from "./pages.jsx";

const schemeLabel = (pref) => SCHEMES.find(([key]) => key === pref)[1];

// Thứ tự và nhóm theo app native; thêm Giao diện, Cá nhân hóa, Lịch sử hội thoại cho bản web.
// hint: giá trị đang chọn hiện ở dòng mục trên điện thoại. Chỉ dùng cho thiết lập có giá trị (Sáng/Tối, Bật/Tắt),
// không dùng cho số đếm: số đếm thay đổi liên tục và không giúp quyết định có vào mục hay không.
export const PAGES = {
  account: { label: "Tài khoản", Component: AccountPage },
  appearance: {
    label: "Giao diện",
    Icon: AppearanceIcon,
    Component: AppearancePage,
    hint: ({ scheme }) => schemeLabel(scheme),
  },
  personalization: { label: "Cá nhân hóa", Icon: SettingsIcon, Component: PersonalizationPage },
  notifications: {
    label: "Thông báo",
    Icon: NotificationIcon,
    Component: NotificationsPage,
    hint: ({ settings }) =>
      settings.notify && supportsNotification && Notification.permission === "granted" ? "Bật" : "Tắt",
  },
  history: { label: "Lịch sử hội thoại", Icon: HistoryIcon, Component: HistoryPage },
  advanced: { label: "Cài đặt nâng cao", Icon: CogIcon, Component: AdvancedPage },
  about: { label: "Giới thiệu", Icon: InfoIcon, Component: AboutPage },
};

// Một danh sách liền (một thẻ trên điện thoại). Chỉ thao tác nguy hiểm (đăng xuất, xóa tài khoản) tách riêng.
export const NAV_ITEMS = ["appearance", "personalization", "notifications", "history", "advanced", "about"];
