import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CONVERSATIONS } from "./data.js";
import Sidebar from "./components/Sidebar.jsx";
import { DeleteDialog, RenameDialog } from "./components/ConversationDialogs.jsx";
import { conversationActions, topicOf } from "./conversationActions.js";
import DesktopSidebar from "./components/DesktopSidebar.jsx";
import ChatPane from "./components/ChatPane.jsx";
import DesktopWebPane from "./components/DesktopWebPane.jsx";
import { watchScrolling } from "./scrollbars.js";
import useInstallApp from "./useInstallApp.js";
import { briefTopic } from "./topic.js";

// Phiên mới chưa gửi tin (kiểu ChatGPT/Gemini): chưa vào danh sách, gửi tin đầu tiên mới được lưu
const blankChat = () => ({ id: `new-${Date.now()}`, name: "Cuộc trò chuyện mới", bot: true, tags: [], unread: false, preview: "", messages: [] });

const now = () => new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

function useIsMobile() {
  const mq = "(max-width: 767px)";
  const [mobile, setMobile] = useState(() => window.matchMedia(mq).matches);
  useEffect(() => {
    const m = window.matchMedia(mq);
    const onChange = () => setMobile(m.matches);
    m.addEventListener("change", onChange);
    return () => m.removeEventListener("change", onChange);
  }, []);
  return mobile;
}

// Trạng thái mạng của trình duyệt (sự kiện online/offline)
function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

export default function App({ logoRef, logoHidden, onLogout }) {
  const [conversations, setConversations] = useState(CONVERSATIONS);
  // Vào app là màn chat mới (lời chào + ô soạn tin), chưa mở phiên cũ nào
  const [draft, setDraft] = useState(blankChat);
  const [activeId, setActiveId] = useState(draft.id);
  const [drawer, setDrawer] = useState(false); // điện thoại: danh sách hội thoại dạng ngăn kéo (kiểu Gemini)
  const [typing, setTyping] = useState(false);
  const [query, setQuery] = useState("");
  const timer = useRef(null);
  const isMobile = useIsMobile();
  const online = useOnline();
  // Link đang mở trong khung web, lưu riêng theo từng phiên: đổi phiên thì khung web đổi theo,
  // quay lại phiên cũ thì thấy lại đúng trang đã để dở (hoặc không có khung nếu lần trước chưa mở link nào).
  const [webs, setWebs] = useState({}); // { [conversationId]: link }
  const webOrigin = useRef(null);
  const openWeb = (link, origin) => {
    webOrigin.current = origin;
    setWebs((all) => ({ ...all, [activeId]: link }));
  };
  const closeWeb = (id = activeId) => {
    setWebs(({ [id]: _closed, ...rest }) => rest);
    const origin = webOrigin.current;
    requestAnimationFrame(() => (origin?.isConnected ? origin : document.getElementById("chat-title"))?.focus({ preventScroll: true }));
  };
  const web = webs[activeId] ?? null;

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => watchScrolling(), []);

  // Đóng ngăn kéo khi chuyển sang máy tính; Esc để đóng
  useEffect(() => {
    if (!isMobile) setDrawer(false);
  }, [isMobile]);

  const closeDrawer = () => {
    setDrawer(false);
    requestAnimationFrame(() => document.querySelector("[data-menu-button]")?.focus());
  };

  const saved = conversations.find((c) => c.id === activeId);
  const active = saved ?? draft;
  // Cập nhật phiên; phiên mới chưa lưu thì thêm vào đầu danh sách (lúc gửi tin đầu tiên).
  // Trò chuyện tạm thời: không bao giờ vào danh sách, tin nhắn chỉ nằm trong phiên đang mở.
  const update = (id, fn) => {
    if (id === draft.id && draft.temporary) {
      setDraft(fn);
      return;
    }
    setConversations((list) =>
      list.some((c) => c.id === id) ? list.map((c) => (c.id === id ? fn(c) : c)) : id === draft.id ? [fn(draft), ...list] : list
    );
  };

  // Bật/tắt trò chuyện tạm thời (kiểu ChatGPT). Màn chat mới: chỉ đổi chế độ.
  // Đang trò chuyện tạm thời có tin nhắn: tắt nghĩa là rời đi, mở màn chat mới bình thường.
  const toggleTemporary = () => {
    if (active.messages.length === 0) {
      setDraft((d) => ({ ...d, temporary: !d.temporary }));
      return;
    }
    clearTimeout(timer.current);
    setTyping(false);
    const next = blankChat();
    setDraft(next);
    setActiveId(next.id);
  };
  const install = useInstallApp();

  const open = (id) => {
    clearTimeout(timer.current);
    setTyping(false);
    setActiveId(id);
    update(id, (c) => ({ ...c, unread: false }));
    if (drawer) closeDrawer();
  };

  // Xóa phiên; xóa đúng phiên đang mở thì về màn chat mới (như lúc vào app), không tự mở một phiên khác.
  // Nhờ vậy xóa được cả phiên cuối cùng: khung chat luôn còn màn chat mới để hiển thị.
  const remove = (id) => {
    if (id === activeId) {
      clearTimeout(timer.current);
      setTyping(false);
      const next = blankChat();
      setDraft(next);
      setActiveId(next.id);
    }
    setWebs(({ [id]: _removed, ...others }) => others);
    setConversations((list) => list.filter((c) => c.id !== id)); // ngăn kéo (điện thoại) vẫn mở để xóa tiếp
  };

  // Phản hồi giả lập: thay bằng lời gọi API GeoAgent thật. Lỗi mạng thì đánh dấu tin chưa gửi để người dùng thử lại.
  const reply = (id) => {
    setTyping(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setTyping(false);
      update(id, (c) => ({
        ...c,
        // Phiên mới: có câu trả lời đầu tiên thì đặt chủ đề ngắn (trước đó danh sách hiện "Cuộc trò chuyện mới").
        // Khi nối API, dùng chủ đề máy chủ tóm tắt thay cho briefTopic.
        topic: c.topic ?? (c.firstQuestion ? briefTopic(c.firstQuestion) : undefined),
        messages: [
          ...c.messages,
          {
            id: Date.now(),
            from: "bot",
            time: now(),
            blocks: [{ type: "p", text: "Đây là giao diện mẫu. Hãy kết nối **API của GeoAgent** để nhận câu trả lời thật." }],
          },
        ],
      }));
    }, 900);
  };

  // quote: { text, label? } — đoạn đang trả lời (bôi đen) hoặc cả câu trả lời (nút ↩ / vuốt, có label để hiển thị).
  // Khi nối API, gửi quote.text kèm làm ngữ cảnh; label chỉ để hiển thị.
  // attachments: tệp/ảnh chọn từ nút + của ô soạn tin. Khi nối API, tải lên cùng tin nhắn.
  const send = (text, quote, attachments) => {
    const id = activeId;
    const failed = !navigator.onLine;
    // Chỉ gửi tệp, không có chữ: lấy tên tệp làm chủ đề / xem trước
    const summary = text || (attachments?.length === 1 ? attachments[0].name : `${attachments?.length ?? 0} tệp đính kèm`);
    update(id, (c) => ({
      ...c,
      // Phiên mới: nhớ câu hỏi đầu tiên; chủ đề ngắn được đặt khi có câu trả lời (reply)
      firstQuestion: c.firstQuestion ?? summary,
      preview: `Bạn: ${summary}`,
      messages: [...c.messages, { id: Date.now(), from: "user", time: now(), text, ...(quote ? { quote } : {}), ...(attachments ? { attachments } : {}), ...(failed ? { status: "failed" } : {}) }],
    }));
    if (!failed) reply(id);
  };

  const retry = (messageId) => {
    if (!navigator.onLine) return;
    const id = activeId;
    update(id, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === messageId ? { ...m, status: undefined, time: now() } : m)) }));
    reply(id);
  };

  // Cuộc trò chuyện mới: mở màn chat mới (chưa vào danh sách). Đang ở màn chat mới thì chỉ đưa focus vào ô soạn tin.
  const newChat = () => {
    clearTimeout(timer.current);
    setTyping(false);
    if (drawer) closeDrawer();
    if (active.messages.length > 0) {
      const next = blankChat();
      setDraft(next);
      setActiveId(next.id);
    }
    requestAnimationFrame(() => document.getElementById("msg")?.focus());
  };

  // Hộp xóa / đổi tên dùng chung cho menu ⋮ ở danh sách và ở header khung chat
  const [pendingDelete, setPendingDelete] = useState(null); // { id, topic, from }
  const [renaming, setRenaming] = useState(null); // { id, topic }
  const confirmDelete = (id) => {
    // Xóa từ danh sách: dòng đó biến mất nên focus sang dòng kế tiếp (hoặc dòng trước).
    // Xóa phiên đang mở (từ header, hoặc dòng cuối trong danh sách): màn chat mới không có nút ⋮ nên focus vào ô soạn tin.
    let next = null;
    if (pendingDelete?.from === "sidebar") {
      const row = [...document.querySelectorAll(`aside button[data-id="${id}"]`)].find((b) => b.offsetParent)?.closest("li");
      next = (row?.nextElementSibling ?? row?.previousElementSibling)?.querySelector("button[data-id]");
    }
    const wasActive = id === activeId;
    remove(id);
    if (next) requestAnimationFrame(() => next.focus());
    else if (wasActive) requestAnimationFrame(() => document.getElementById("msg")?.focus());
  };
  // Màn chat mới chưa lưu: chưa có gì để đổi tên/xóa
  const headerActions = saved
    ? conversationActions(saved, {
        selected: true,
        canDelete: true,
        onUpdate: update,
        onRename: () => setRenaming({ id: saved.id, topic: topicOf(saved) }),
        onDelete: () => setPendingDelete({ id: saved.id, topic: topicOf(saved), from: "header" }),
      })
    : [];

  const sidebarProps = {
    conversations,
    activeId,
    showActive: true,
    onOpen: open,
    onUpdate: update,
    onRequestDelete: setPendingDelete,
    onNewChat: newChat,
    onLogout,
    query,
    onQuery: setQuery,
    logoHidden,
  };

  // Máy tính: kéo đổi chiều rộng hoặc thu về thanh menu. Điện thoại: danh sách dạng ngăn kéo.
  return (
    <div className="flex h-dvh bg-app-bg text-app-text">
      <DesktopSidebar {...sidebarProps} hidden={isMobile} logoRef={isMobile ? undefined : logoRef} />
      <ChatPane
        conversation={active}
        typing={typing}
        onSend={send}
        onRetry={retry}
        actions={headerActions}
        onNewChat={newChat}
        temporary={Boolean(active.temporary)}
        onToggleTemporary={toggleTemporary}
        install={install}
        online={online}
        onMenu={() => setDrawer(true)}
        webLink={web}
        onOpenWeb={openWeb}
        onCloseWeb={() => closeWeb()}
        compact={!isMobile && Boolean(web)}
        inert={drawer}
        className={!isMobile && web ? "w-[clamp(380px,36vw,520px)] shrink-0" : "min-w-0 flex-1"}
      />
      {/* Máy tính: khung web bên phải khung chat. Mỗi phiên giữ khung riêng (ẩn khi không xem) để
          quay lại vẫn đúng chỗ đang đọc trong trang, không tải lại. */}
      {!isMobile &&
        Object.entries(webs).map(([id, link]) => (
          <DesktopWebPane
            key={id}
            link={link}
            active={id === activeId}
            onClose={() => closeWeb(id)}
            className="min-w-0 flex-1 border-l border-web-pane-border"
          />
        ))}

      <AnimatePresence>
        {isMobile && drawer && (
          <>
            <motion.div
              key="scrim"
              aria-hidden="true"
              onClick={closeDrawer}
              className="fixed inset-0 z-40 bg-overlay-scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            />
            <motion.div
              key="drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Danh sách hội thoại"
              onKeyDown={(e) => e.key === "Escape" && closeDrawer()}
              className="fixed inset-y-0 left-0 z-50 flex w-[86%] max-w-[340px] shadow-drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", bounce: 0, visualDuration: 0.28 }}
              onAnimationComplete={() => document.querySelector("[aria-label='Đóng danh sách hội thoại']")?.focus({ preventScroll: true })}
            >
              <Sidebar {...sidebarProps} onClose={closeDrawer} className="w-full" />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <DeleteDialog target={pendingDelete} onConfirm={confirmDelete} onDone={() => setPendingDelete(null)} />
      <RenameDialog target={renaming} onSave={(id, topic) => update(id, (c) => ({ ...c, topic }))} onDone={() => setRenaming(null)} />
    </div>
  );
}
