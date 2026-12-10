// Thông tin phiên đăng nhập trên trình duyệt này (Cài đặt › Giới thiệu).
// Mã thiết bị: 10 chữ in hoa như mã thiết bị Matrix của app native. Bản demo tự tạo và giữ ở localStorage;
// khi nối API, lấy device_id máy chủ trả về lúc đăng nhập.
const KEY = "geoagent:device-id";
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
let cached;

export function deviceId() {
  if (cached) return cached;
  try {
    cached = localStorage.getItem(KEY);
  } catch {
    // Bị chặn dữ liệu trang: tạo mã cho lần mở này
  }
  if (!cached) {
    cached = Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => LETTERS[b % LETTERS.length]).join("");
    try {
      localStorage.setItem(KEY, cached);
    } catch {
      // như trên
    }
  }
  return cached;
}

// "Chrome trên Windows": đủ để người dùng nhận ra phiên này trong danh sách thiết bị
export function deviceName() {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\/|FxiOS/.test(ua)
        ? "Firefox"
        : /Chrome\/|CriOS/.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "Trình duyệt";
  const os = /iPhone|iPad|iPod/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} trên ${os}` : browser;
}

// Trình duyệt có Notification API (iPhone: chỉ khi mở từ Màn hình chính)
export const supportsNotification = typeof window !== "undefined" && "Notification" in window;
