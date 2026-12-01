// Chuyển câu trả lời có cấu trúc (blocks) thành chữ thường: dùng cho sao chép và trích dẫn khi trả lời.
export const LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
export const plain = (text) => text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(LINK, "$1 ($2)");

// Văn bản thuần để dán vào email / Word: bảng tách cột bằng Tab (dán vào Excel thành ô)
export const toText = (blocks) =>
  blocks
    .map((b) => {
      if (b.type === "table") return [b.head, ...b.rows].map((r) => r.join("\t")).join("\n");
      if (b.type === "ul") return b.items.map((i) => `• ${plain(i)}`).join("\n");
      if (b.type === "hr") return "";
      return plain(b.text ?? "");
    })
    .filter((s, i, a) => s !== "" || a[i - 1] !== "")
    .join("\n\n")
    .trim();

// Trích dẫn cả câu trả lời: bỏ link trong ngoặc, gộp khoảng trắng cho gọn
export const toQuote = (blocks) =>
  blocks
    .map((b) => {
      const strip = (t) => t.replace(/\*\*([^*]+)\*\*/g, "$1").replace(LINK, "$1");
      if (b.type === "table") return [b.head, ...b.rows].map((r) => r.join(" ")).join(" · ");
      if (b.type === "ul") return b.items.map(strip).join(" · ");
      return strip(b.text ?? "");
    })
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

// Xem trước khi hỏi tiếp về cả câu trả lời (thay vì ghép phẳng toàn văn, bảng số liệu không đọc được):
// câu trả lời có từ 2 tiêu đề thì hiện dàn ý (các tiêu đề nối bằng " · "), không thì hiện đoạn văn đầu tiên.
// Ô hiển thị tự cắt sau 2 dòng; max chỉ để chuỗi không quá dài.
export const toPreview = (blocks, max = 240) => {
  const strip = (t) => t.replace(/\*\*([^*]+)\*\*/g, "$1").replace(LINK, "$1");
  const heads = blocks.filter((b) => b.type === "h").map((b) => strip(b.text));
  const first = blocks.find((b) => b.type === "p" || b.type === "ul");
  const lead = first ? (first.type === "ul" ? first.items.map(strip).join(" · ") : strip(first.text)) : heads[0] ?? "";
  const text = (heads.length >= 2 ? heads.join(" · ") : lead).replace(/\s+/g, " ").trim();
  // Cắt ở ranh giới từ, bỏ dấu nối thừa trước "…"
  return text.length > max ? `${text.slice(0, max).replace(/[\s·]*\S*$/, "").replace(/[\s·]+$/, "")}…` : text;
};
