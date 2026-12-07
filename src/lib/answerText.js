// Chuyển câu trả lời có cấu trúc (blocks) thành chữ: sao chép, trích dẫn khi trả lời, xuất CSV.
// Block: { type: "h" | "p", text } · { type: "ul", items } · { type: "table", head, rows } · { type: "hr" }

export const LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
const BOLD = /\*\*([^*]+)\*\*/g;

// Bỏ định dạng **đậm**; link giữ nhãn, kèm địa chỉ trong ngoặc nếu withUrl
const stripInline = (text, { withUrl = false } = {}) =>
  text.replace(BOLD, "$1").replace(LINK, withUrl ? "$1 ($2)" : "$1");

export const plain = (text) => stripInline(text, { withUrl: true });

// Câu trả lời có bảng số liệu / có dẫn link (văn bản pháp luật, bài viết)
export const hasTable = (blocks) => blocks.some((b) => b.type === "table");
export const hasLink = (blocks) =>
  blocks.some((b) => [b.text, ...(b.items ?? [])].some((t) => t && /\[[^\]]+\]\(https?:\/\//.test(t)));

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
      if (b.type === "table") return [b.head, ...b.rows].map((r) => r.join(" ")).join(" · ");
      if (b.type === "ul") return b.items.map((t) => stripInline(t)).join(" · ");
      return stripInline(b.text ?? "");
    })
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

// Xem trước khi hỏi tiếp về cả câu trả lời (thay vì ghép phẳng toàn văn, bảng số liệu không đọc được):
// câu trả lời có từ 2 tiêu đề thì hiện dàn ý (các tiêu đề nối bằng " · "), không thì hiện đoạn văn đầu tiên.
// Ô hiển thị tự cắt sau 2 dòng; max chỉ để chuỗi không quá dài.
export const toPreview = (blocks, max = 240) => {
  const heads = blocks.filter((b) => b.type === "h").map((b) => stripInline(b.text));
  const first = blocks.find((b) => b.type === "p" || b.type === "ul");
  const lead = first
    ? first.type === "ul"
      ? first.items.map((t) => stripInline(t)).join(" · ")
      : stripInline(first.text)
    : (heads[0] ?? "");
  const text = (heads.length >= 2 ? heads.join(" · ") : lead).replace(/\s+/g, " ").trim();
  // Cắt ở ranh giới từ, bỏ dấu nối thừa trước "…"
  return text.length > max
    ? `${text
        .slice(0, max)
        .replace(/[\s·]*\S*$/, "")
        .replace(/[\s·]+$/, "")}…`
    : text;
};

// CSV cho Excel: BOM UTF-8 để giữ dấu tiếng Việt, mỗi bảng có tên mục phía trên
export const toCsv = (blocks) => {
  const cell = (v) => (/[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const out = [];
  let heading = "";
  for (const b of blocks) {
    if (b.type === "h") heading = b.text;
    if (b.type !== "table") continue;
    if (out.length) out.push("");
    if (heading) out.push(cell(heading));
    for (const r of [b.head, ...b.rows]) out.push(r.map(cell).join(","));
  }
  return "﻿" + out.join("\r\n");
};
