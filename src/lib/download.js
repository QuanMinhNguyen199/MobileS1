// Tên tệp an toàn: bỏ ký tự Windows không cho phép, tối đa 80 ký tự (chưa gồm phần mở rộng)
export const safeFileName = (name) => name.replace(/[\\/:*?"<>|]/g, "-").slice(0, 80);

// Tải chuỗi xuống thành tệp ngay trên trình duyệt (không cần máy chủ)
export function downloadText(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  Object.assign(document.createElement("a"), { href: url, download: filename }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
