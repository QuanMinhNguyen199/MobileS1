import { useEffect, useRef, useState } from "react";
import { CONVERSATIONS } from "@/data/mock.js";
import { summarizeAttachments } from "@/lib/attachments.js";
import { briefTopic } from "@/lib/topic.js";

const REPLY_DELAY_MS = 900;
const MOCK_REPLY = [
  { type: "p", text: "Đây là giao diện mẫu. Hãy kết nối **API của GeoAgent** để nhận câu trả lời thật." },
];

// Phiên mới chưa gửi tin (kiểu ChatGPT/Gemini): chưa vào danh sách, gửi tin đầu tiên mới được lưu
const blankChat = () => ({
  id: `new-${Date.now()}`,
  name: "Cuộc trò chuyện mới",
  bot: true,
  tags: [],
  unread: false,
  preview: "",
  messages: [],
});

// Dữ liệu và thao tác trên các phiên chat. Chỉ giữ trạng thái, không đụng tới focus hay giao diện.
// active: phiên đang mở (đã lưu, hoặc màn chat mới chưa lưu). saved: như active nhưng null nếu chưa lưu.
export default function useConversations(initial = CONVERSATIONS) {
  const [conversations, setConversations] = useState(initial);
  // Vào app là màn chat mới (lời chào + ô soạn tin), chưa mở phiên cũ nào
  const [draft, setDraft] = useState(blankChat);
  const [activeId, setActiveId] = useState(draft.id);
  const [typing, setTyping] = useState(false);
  const replyTimer = useRef(null);
  useEffect(() => () => clearTimeout(replyTimer.current), []);

  const saved = conversations.find((c) => c.id === activeId) ?? null;
  const active = saved ?? draft;

  // Cập nhật phiên; phiên mới chưa lưu thì thêm vào đầu danh sách (lúc gửi tin đầu tiên).
  // Trò chuyện tạm thời: không bao giờ vào danh sách, tin nhắn chỉ nằm trong phiên đang mở.
  const update = (id, fn) => {
    if (id === draft.id && draft.temporary) {
      setDraft(fn);
      return;
    }
    setConversations((list) =>
      list.some((c) => c.id === id)
        ? list.map((c) => (c.id === id ? fn(c) : c))
        : id === draft.id
          ? [fn(draft), ...list]
          : list,
    );
  };

  const stopReply = () => {
    clearTimeout(replyTimer.current);
    setTyping(false);
  };

  const startBlank = () => {
    const next = blankChat();
    setDraft(next);
    setActiveId(next.id);
  };

  const open = (id) => {
    stopReply();
    setActiveId(id);
    update(id, (c) => ({ ...c, unread: false }));
  };

  // Xóa phiên; xóa đúng phiên đang mở thì về màn chat mới (như lúc vào app), không tự mở một phiên khác.
  // Nhờ vậy xóa được cả phiên cuối cùng: khung chat luôn còn màn chat mới để hiển thị.
  const remove = (id) => {
    if (id === activeId) {
      stopReply();
      startBlank();
    }
    setConversations((list) => list.filter((c) => c.id !== id));
  };

  // Xóa tất cả hội thoại đã lưu (Cài đặt › Lịch sử hội thoại), về màn chat mới
  const clear = () => {
    stopReply();
    startBlank();
    setConversations([]);
  };

  const rename = (id, topic) => update(id, (c) => ({ ...c, topic }));

  // Cuộc trò chuyện mới: mở màn chat mới (chưa vào danh sách). Đang ở màn chat mới thì giữ nguyên.
  const newChat = () => {
    stopReply();
    if (active.messages.length > 0) startBlank();
  };

  // Bật/tắt trò chuyện tạm thời (kiểu ChatGPT). Màn chat mới: chỉ đổi chế độ.
  // Đang trò chuyện tạm thời có tin nhắn: tắt nghĩa là rời đi, mở màn chat mới bình thường.
  const toggleTemporary = () => {
    if (active.messages.length === 0) {
      setDraft((d) => ({ ...d, temporary: !d.temporary }));
      return;
    }
    stopReply();
    startBlank();
  };

  // Phản hồi giả lập: thay bằng lời gọi API GeoAgent thật.
  const reply = (id) => {
    setTyping(true);
    clearTimeout(replyTimer.current);
    replyTimer.current = setTimeout(() => {
      setTyping(false);
      update(id, (c) => ({
        ...c,
        // Phiên mới: có câu trả lời đầu tiên thì đặt chủ đề ngắn (trước đó danh sách hiện "Cuộc trò chuyện mới").
        // Khi nối API, dùng chủ đề máy chủ tóm tắt thay cho briefTopic.
        topic: c.topic ?? (c.firstQuestion ? briefTopic(c.firstQuestion) : undefined),
        messages: [...c.messages, { id: Date.now(), from: "bot", at: Date.now(), blocks: MOCK_REPLY }],
      }));
    }, REPLY_DELAY_MS);
  };

  // quote: { text, label? } — đoạn đang trả lời (bôi đen) hoặc cả câu trả lời (nút ↩ / vuốt, có label để hiển thị).
  // Khi nối API, gửi quote.text kèm làm ngữ cảnh; label chỉ để hiển thị.
  // attachments: tệp/ảnh chọn từ nút + của ô soạn tin. Khi nối API, tải lên cùng tin nhắn.
  // Mất mạng: đánh dấu tin chưa gửi để người dùng thử lại.
  const send = (text, quote, attachments) => {
    const id = activeId;
    const failed = !navigator.onLine;
    const summary = text || summarizeAttachments(attachments);
    const message = {
      id: Date.now(),
      from: "user",
      at: Date.now(),
      text,
      ...(quote ? { quote } : {}),
      ...(attachments ? { attachments } : {}),
      ...(failed ? { status: "failed" } : {}),
    };
    update(id, (c) => ({
      ...c,
      // Phiên mới: nhớ câu hỏi đầu tiên; chủ đề ngắn được đặt khi có câu trả lời (reply)
      firstQuestion: c.firstQuestion ?? summary,
      preview: `Bạn: ${summary}`,
      messages: [...c.messages, message],
    }));
    if (!failed) reply(id);
  };

  const retry = (messageId) => {
    if (!navigator.onLine) return;
    const id = activeId;
    update(id, (c) => ({
      ...c,
      messages: c.messages.map((m) => (m.id === messageId ? { ...m, status: undefined, at: Date.now() } : m)),
    }));
    reply(id);
  };

  return {
    conversations,
    active,
    saved,
    activeId,
    typing,
    update,
    open,
    remove,
    clear,
    rename,
    newChat,
    toggleTemporary,
    send,
    retry,
  };
}
