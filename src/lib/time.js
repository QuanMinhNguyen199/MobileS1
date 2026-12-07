// Giờ:phút theo kiểu Việt Nam, dùng làm giờ gửi tin
export const nowTime = () => new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
