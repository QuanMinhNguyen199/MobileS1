import { useRef, useSyncExternalStore } from "react";

// Nút "Tải app": cài GeoAgent thành ứng dụng (PWA, public/manifest.webmanifest).
// Chỉ hiện trên web khi trình duyệt cài được thật (navigator.install() hoặc đã nhận beforeinstallprompt: Chrome, Edge).
// Ẩn khi đang chạy trong app đã cài, và ở trình duyệt không cài được (Safari, Firefox) để không có nút bấm không làm gì.
// Lắng nghe ngay khi tải module: beforeinstallprompt có thể đến lúc còn ở màn đăng nhập, trước khi App hiện.

const supportsWebInstall = typeof Navigator !== "undefined" && typeof Navigator.prototype.install === "function";
const appMode = window.matchMedia(
  "(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)",
);
const isApp = () => appMode.matches || window.navigator.standalone === true; // navigator.standalone: iPhone/iPad

let deferredPrompt = null;
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault(); // không để trình duyệt tự bật lời mời; người dùng bấm "Tải app" mới hỏi
  deferredPrompt = event;
  emit();
});
window.addEventListener("appinstalled", () => {
  deferredPrompt = null;
  emit();
});
appMode.addEventListener("change", emit);

const canInstall = () => !isApp() && (supportsWebInstall || deferredPrompt !== null);
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export default function useInstallApp() {
  const available = useSyncExternalStore(subscribe, canInstall);
  const busy = useRef(false);

  // Gọi ngay trong sự kiện bấm để giữ quyền kích hoạt của người dùng
  const install = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      if (supportsWebInstall) {
        await navigator.install();
      } else if (deferredPrompt) {
        // Lời mời chỉ dùng được một lần: bỏ đi trước khi chờ, nút ẩn tới khi trình duyệt gửi lời mời mới
        const prompt = deferredPrompt;
        deferredPrompt = null;
        emit();
        await prompt.prompt();
        await prompt.userChoice;
      }
    } catch (error) {
      if (error?.name !== "AbortError") console.error(error); // hủy là lựa chọn của người dùng, không phải lỗi
    } finally {
      busy.current = false;
    }
  };

  return { canInstall: available, install };
}
