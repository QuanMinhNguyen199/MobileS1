import { useRef, useState } from "react";
import { CHAT_TITLE_ID } from "@/lib/constants.js";
import { focusLater } from "@/lib/focus.js";

// Link đang mở trong khung web, lưu riêng theo từng phiên: đổi phiên thì khung web đổi theo,
// quay lại phiên cũ thì thấy lại đúng trang đã để dở (hoặc không có khung nếu lần trước chưa mở link nào).
// Đóng khung: trả focus về link vừa bấm (còn trên trang), không thì về tiêu đề khung chat.
export default function useWebLinks(activeId) {
  const [links, setLinks] = useState({}); // { [conversationId]: { label, url } }
  const origin = useRef(null);

  const forget = (id) => setLinks(({ [id]: _removed, ...rest }) => rest);

  const open = (link, from) => {
    origin.current = from;
    setLinks((all) => ({ ...all, [activeId]: link }));
  };

  const close = (id = activeId) => {
    forget(id);
    const from = origin.current;
    focusLater(() => (from?.isConnected ? from : document.getElementById(CHAT_TITLE_ID)), { preventScroll: true });
  };

  return { links, current: links[activeId] ?? null, open, close, forget };
}
