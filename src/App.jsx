import { useEffect, useState } from "react";
import { COMPOSER_INPUT_ID } from "@/lib/constants.js";
import { conversationActions, topicOf } from "@/lib/conversations.js";
import { focusById, focusLater } from "@/lib/focus.js";
import { watchScrolling } from "@/lib/scrollbars.js";
import useConversations from "@/hooks/useConversations.js";
import useInstallApp from "@/hooks/useInstallApp.js";
import { useIsMobile } from "@/hooks/useMediaQuery.js";
import useOnline from "@/hooks/useOnline.js";
import useWebLinks from "@/hooks/useWebLinks.js";
import ChatPane from "@/components/chat/ChatPane.jsx";
import { DeleteDialog, RenameDialog } from "@/components/sidebar/ConversationDialogs.jsx";
import DesktopSidebar from "@/components/sidebar/DesktopSidebar.jsx";
import MobileDrawer from "@/components/sidebar/MobileDrawer.jsx";
import SettingsDialog from "@/components/settings/SettingsDialog.jsx";
import DesktopWebPane from "@/components/web/DesktopWebPane.jsx";

// Màn làm việc sau khi đăng nhập. Máy tính: sidebar (kéo đổi rộng / thu gọn) · khung chat · khung web (nếu mở).
// Điện thoại: khung chat; danh sách hội thoại dạng ngăn kéo, khung web nằm trong khung chat.
// logoRef/logoHidden: logo trong sidebar là chỗ hạ cánh của chuyển cảnh đăng nhập (Root.jsx).
export default function App({ logoRef, logoHidden, onLogout }) {
  const chats = useConversations();
  const { conversations, active, saved, activeId } = chats;
  const web = useWebLinks(activeId);
  const isMobile = useIsMobile();
  const online = useOnline();
  const install = useInstallApp();
  const [drawer, setDrawer] = useState(false); // điện thoại: danh sách hội thoại dạng ngăn kéo (kiểu Gemini)
  const [query, setQuery] = useState("");
  // Hộp xóa / đổi tên dùng chung cho menu ⋮ ở danh sách và ở header khung chat
  const [pendingDelete, setPendingDelete] = useState(null); // { id, topic, from: "sidebar" | "header" }
  const [renaming, setRenaming] = useState(null); // { id, topic }
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => watchScrolling(), []);

  // Chuyển sang máy tính thì đóng ngăn kéo (đặt lại ngay khi vẽ, không chờ effect)
  if (drawer && !isMobile) setDrawer(false);

  const closeDrawer = () => {
    setDrawer(false);
    focusLater("[data-menu-button]");
  };

  const open = (id) => {
    chats.open(id);
    if (drawer) closeDrawer();
  };

  // Đang ở màn chat mới thì chỉ đưa focus vào ô soạn tin
  const newChat = () => {
    chats.newChat();
    if (drawer) closeDrawer();
    focusById(COMPOSER_INPUT_ID);
  };

  // Ngăn kéo (điện thoại) vẫn mở để xóa tiếp
  const remove = (id) => {
    chats.remove(id);
    web.forget(id);
  };

  const confirmDelete = (id) => {
    // Xóa từ danh sách: dòng đó biến mất nên focus sang dòng kế tiếp (hoặc dòng trước).
    // Xóa phiên đang mở (từ header, hoặc dòng cuối trong danh sách): màn chat mới không có nút ⋮ nên focus vào ô soạn tin.
    let next = null;
    if (pendingDelete?.from === "sidebar") {
      const row = [...document.querySelectorAll(`aside button[data-id="${id}"]`)]
        .find((b) => b.offsetParent)
        ?.closest("li");
      next = (row?.nextElementSibling ?? row?.previousElementSibling)?.querySelector("button[data-id]");
    }
    const wasActive = id === activeId;
    remove(id);
    if (next) focusLater(next);
    else if (wasActive) focusById(COMPOSER_INPUT_ID);
  };

  // Cài đặt › Lịch sử hội thoại › Xóa tất cả: bỏ luôn khung web đang giữ của từng phiên
  const clearHistory = () => {
    chats.clear();
    Object.keys(web.links).forEach(web.forget);
  };

  // Màn chat mới chưa lưu: chưa có gì để đổi tên/xóa
  const headerActions = saved
    ? conversationActions(saved, {
        selected: true,
        canDelete: true,
        onUpdate: chats.update,
        onRename: () => setRenaming({ id: saved.id, topic: topicOf(saved) }),
        onDelete: () => setPendingDelete({ id: saved.id, topic: topicOf(saved), from: "header" }),
      })
    : [];

  const sidebarProps = {
    conversations,
    activeId,
    showActive: true,
    onOpen: open,
    onUpdate: chats.update,
    onRequestDelete: setPendingDelete,
    onNewChat: newChat,
    onOpenSettings: () => setSettingsOpen(true),
    query,
    onQuery: setQuery,
    logoHidden,
  };

  const webBeside = !isMobile && Boolean(web.current); // máy tính: khung web bên phải, cột chat hẹp lại

  return (
    <div className="flex h-dvh bg-app-bg text-app-text">
      <DesktopSidebar {...sidebarProps} hidden={isMobile} logoRef={isMobile ? undefined : logoRef} />
      <ChatPane
        conversation={active}
        typing={chats.typing}
        onSend={chats.send}
        onRetry={chats.retry}
        actions={headerActions}
        onNewChat={newChat}
        temporary={Boolean(active.temporary)}
        onToggleTemporary={chats.toggleTemporary}
        install={install}
        online={online}
        onMenu={() => setDrawer(true)}
        webLink={web.current}
        onOpenWeb={web.open}
        onCloseWeb={() => web.close()}
        compact={webBeside}
        inert={drawer}
        className={webBeside ? "w-[clamp(380px,36vw,520px)] shrink-0" : "min-w-0 flex-1"}
      />
      {/* Máy tính: mỗi phiên giữ khung web riêng (ẩn khi không xem) để quay lại vẫn đúng chỗ đang đọc, không tải lại */}
      {!isMobile &&
        Object.entries(web.links).map(([id, link]) => (
          <DesktopWebPane
            key={id}
            link={link}
            active={id === activeId}
            onClose={() => web.close(id)}
            className="min-w-0 flex-1 border-l border-web-pane-border"
          />
        ))}

      <MobileDrawer {...sidebarProps} open={isMobile && drawer} onClose={closeDrawer} />

      <DeleteDialog target={pendingDelete} onConfirm={confirmDelete} onDone={() => setPendingDelete(null)} />
      <RenameDialog target={renaming} onSave={chats.rename} onDone={() => setRenaming(null)} />
      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onLogout={onLogout}
        conversations={conversations}
        onClearHistory={clearHistory}
      />
    </div>
  );
}
