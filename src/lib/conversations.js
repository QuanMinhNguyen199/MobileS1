import { DeleteIcon, FavoriteFilledIcon, FavoriteIcon, RenameIcon, UnreadIcon } from "@/icons/index.jsx";

// Phiên chưa có chủ đề tóm tắt thì tạm dùng tên
export const topicOf = (c) => c.topic ?? c.name;

export const isFavorite = (c) => c.tags.includes("favorite");

// Đưa chuỗi về dạng so khớp: chữ thường, bỏ dấu tiếng Việt (đ → d), gộp khoảng trắng.
// Gõ "hoi thoai" vẫn tìm ra "Hội thoại"; gõ có dấu cũng khớp như không dấu.
export const foldText = (s) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/[đĐ]/g, "d").toLocaleLowerCase("vi").replace(/\s+/g, " ").trim();

// Lọc danh sách theo bộ lọc (null = tất cả, "unread", hoặc một tag) và chuỗi tìm kiếm
// (không phân biệt hoa thường và dấu)
export function filterConversations(conversations, { filter, query }) {
  const q = foldText(query);
  return conversations.filter((c) => {
    if (filter === "unread" && !c.unread) return false;
    if (filter && filter !== "unread" && !c.tags.includes(filter)) return false;
    if (q && !foldText(`${c.topic ?? ""} ${c.name} ${c.preview}`).includes(q)) return false;
    return true;
  });
}

// Các thao tác trên một phiên chat, dùng chung cho menu ⋮ ở danh sách (sidebar) và ở header khung chat.
// selected: phiên đang mở (luôn là đã đọc nên không có "Đánh dấu chưa đọc").
// canDelete: có cho xóa không (xóa phiên đang mở thì App về màn chat mới, nên xóa được cả phiên cuối cùng).
// renameMovesFocus: đổi tên tại chỗ (ô nhập trong danh sách) thì menu không trả focus về nút ⋮.
export function conversationActions(
  c,
  { selected, canDelete, onUpdate, onRename, onDelete, renameMovesFocus = false },
) {
  const fav = isFavorite(c);
  return [
    {
      key: "favorite",
      label: fav ? "Bỏ khỏi Yêu thích" : "Thêm vào Yêu thích",
      // Đang yêu thích: sao tô (khớp ngôi sao trên dòng phiên); chưa: sao rỗng
      Icon: fav ? FavoriteFilledIcon : FavoriteIcon,
      onSelect: () =>
        onUpdate(c.id, (x) => ({
          ...x,
          tags: fav ? x.tags.filter((t) => t !== "favorite") : [...x.tags, "favorite"],
        })),
    },
    { key: "rename", label: "Đổi tên", Icon: RenameIcon, movesFocus: renameMovesFocus, onSelect: onRename },
    ...(selected
      ? []
      : [
          {
            key: "unread",
            label: c.unread ? "Đánh dấu đã đọc" : "Đánh dấu chưa đọc",
            Icon: UnreadIcon,
            onSelect: () => onUpdate(c.id, (x) => ({ ...x, unread: !x.unread })),
          },
        ]),
    ...(canDelete ? [{ key: "delete", label: "Xóa", Icon: DeleteIcon, onSelect: onDelete }] : []),
  ];
}
