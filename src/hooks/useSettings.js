import { useSyncExternalStore } from "react";
import { CURRENT_USER } from "@/data/mock.js";

// Thiết lập của người dùng trong Cài đặt (trừ Sáng/Tối, ở useColorScheme). Bản demo lưu ở localStorage;
// khi nối API, đọc/ghi qua máy chủ (tài khoản Matrix) thay cho read/updateSettings bên dưới.
// Tab khác đổi thiết lập thì tab này cập nhật theo (sự kiện storage).
const KEY = "geoagent:settings";
const CHANGE = "geoagent:settings-change";

export const DEFAULT_SETTINGS = {
  displayName: CURRENT_USER.name, // Tài khoản: tên hiển thị (sidebar, avatar)
  answerLength: "balanced", // Cá nhân hóa: "short" | "balanced" | "detailed"
  instructions: "", // Cá nhân hóa: hướng dẫn riêng gửi kèm mỗi câu hỏi
  memory: true, // Cá nhân hóa: ghi nhớ giữa các hội thoại
  notify: false, // Thông báo: bật thông báo trình duyệt (cần quyền của trình duyệt)
  notifyOnReply: true, // Thông báo: khi GeoAgent trả lời xong lúc bạn ở tab khác
  notifySound: false, // Thông báo: âm báo
  enterToSend: true, // Nâng cao: Enter gửi tin (tắt: Ctrl/⌘ + Enter)
  presence: true, // Nâng cao: chia sẻ trạng thái trực tuyến
};

const read = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return { ...DEFAULT_SETTINGS, ...(saved && typeof saved === "object" ? saved : {}) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
};

let snapshot = null;
const getSnapshot = () => (snapshot ??= read());

const subscribe = (notify) => {
  const onStorage = (event) => {
    if (event.key !== KEY && event.key !== null) return;
    snapshot = read();
    notify();
  };
  window.addEventListener(CHANGE, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE, notify);
    window.removeEventListener("storage", onStorage);
  };
};

// Đổi một hay nhiều thiết lập; áp ngay, không cần nút Lưu chung.
export function updateSettings(patch) {
  snapshot = { ...getSnapshot(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(snapshot));
  } catch {
    // Không lưu được (trình duyệt chặn dữ liệu trang): vẫn áp cho lần mở này
  }
  window.dispatchEvent(new Event(CHANGE));
}

// [thiết lập, đổi thiết lập]
export default function useSettings() {
  return [useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_SETTINGS), updateSettings];
}
