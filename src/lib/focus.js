// Đưa focus vào phần tử sau khung hình kế tiếp: phần tử có thể vừa xuất hiện / vừa thôi bị inert sau khi React vẽ lại.
// target: phần tử, bộ chọn CSS, hoặc hàm trả về phần tử (tìm lúc focus, không phải lúc gọi).
export function focusLater(target, options) {
  requestAnimationFrame(() => {
    const el =
      typeof target === "function" ? target() : typeof target === "string" ? document.querySelector(target) : target;
    el?.focus(options);
  });
}

export const focusById = (id, options) => focusLater(() => document.getElementById(id), options);
