// Hằng số dùng chung giữa nhiều component. Đổi ở đây thay vì sửa từng nơi.

// Điểm ngắt điện thoại / máy tính: khớp tiền tố md: của Tailwind (768px)
export const MOBILE_QUERY = "(max-width: 767px)";

// Người trả lời luôn là GeoAgent, không lấy tên phiên làm tên người gửi
export const ASSISTANT_NAME = "GeoAgent";

// id phần tử được nhiều nơi đưa focus vào
export const CHAT_TITLE_ID = "chat-title"; // tiêu đề ẩn của khung chat (đọc tên phiên)
export const COMPOSER_INPUT_ID = "msg"; // ô soạn tin
export const MOBILE_WEB_PANEL_ID = "mobile-web-panel";
export const MOBILE_WEB_CHAT_ID = "mobile-web-chat";
export const DESKTOP_CONVERSATIONS_ID = "desktop-conversations";
