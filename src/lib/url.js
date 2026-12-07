// Tên miền gọn để hiển thị: bỏ "www.". Chuỗi không phải URL thì trả nguyên.
export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// URL http(s) hợp lệ, hoặc null
export function parseHttpUrl(url) {
  try {
    const parsed = new URL(url);
    return ["https:", "http:"].includes(parsed.protocol) ? parsed : null;
  } catch {
    return null;
  }
}
