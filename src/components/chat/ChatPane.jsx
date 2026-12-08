import { Fragment, useState } from "react";
import { ASSISTANT_NAME, MOBILE_WEB_CHAT_ID } from "@/lib/constants.js";
import { topicOf } from "@/lib/conversations.js";
import { focusLater } from "@/lib/focus.js";
import { startOfDay } from "@/lib/time.js";
import { ChevronDown, ChevronUp } from "@/icons/index.jsx";
import useKeyedState from "@/hooks/useKeyedState.js";
import useMobileViewport from "@/hooks/useMobileViewport.js";
import useScrollMemory from "@/hooks/useScrollMemory.js";
import useToday from "@/hooks/useToday.js";
import useWebChatSheet from "@/hooks/useWebChatSheet.js";
import { BotAvatar } from "@/components/ui/Avatar.jsx";
import MobileWebPane from "@/components/web/MobileWebPane.jsx";
import BotMessage from "./BotMessage.jsx";
import ChatHeader from "./ChatHeader.jsx";
import Composer from "./Composer.jsx";
import DateSeparator from "./DateSeparator.jsx";
import EmptyChat from "./EmptyChat.jsx";
import ScrollButtons from "./ScrollButtons.jsx";
import SelectionReply from "./SelectionReply.jsx";
import TypingIndicator from "./TypingIndicator.jsx";
import UserMessage from "./UserMessage.jsx";

// Khung chat: header, tin nhắn, ô soạn tin. Điện thoại khi có khung web: web ở trên, chat là tấm kéo được ở dưới.
// webLink/onOpenWeb/onCloseWeb: link đang mở của phiên này (App lưu theo phiên; máy tính hiện bên phải, điện thoại hiện trong khung).
// compact: cột chat hẹp khi khung web mở (máy tính).
// temporary/onToggleTemporary: trò chuyện tạm thời (không lưu lịch sử). install: { canInstall, install } từ useInstallApp.
// actions: mục menu ⋮ của phiên đang mở. inert: khóa khung khi ngăn kéo danh sách (điện thoại) đang mở.
export default function ChatPane({
  conversation,
  typing,
  onSend,
  onRetry,
  onNewChat,
  temporary = false,
  onToggleTemporary,
  install,
  actions = [],
  online = true,
  onMenu,
  webLink = null,
  onOpenWeb,
  onCloseWeb,
  compact = false,
  inert = false,
  className = "",
}) {
  const { id, messages } = conversation;
  const title = topicOf(conversation);
  const viewport = useMobileViewport();
  const today = useToday();
  const { scroller, atTop, atBottom, measure, scrollToTop, scrollToEnd } = useScrollMemory({
    id,
    count: messages.length,
    typing,
  });

  // Bản nháp ô soạn tin của từng phiên: đổi phiên rồi quay lại vẫn còn chữ đang gõ dở.
  // Kho không đổi suốt vòng đời (không phải state hiển thị): Composer chỉ đọc lúc mở phiên, ghi khi gõ.
  const [drafts] = useState(() => new Map());

  // Đoạn đang trả lời của từng phiên ({ text, label?, key }).
  // Bôi đen: text là đoạn đã chọn, hiện nguyên văn. Cả câu trả lời (nút ↩, vuốt trên điện thoại): text là toàn văn
  // để gửi kèm cho AI, còn hiển thị chỉ là nhãn ngắn (label), vì toàn văn ghép phẳng bảng số liệu không đọc được.
  const [quote, setQuote, clearQuote] = useKeyedState(id, null);
  const replyTo = (text, label) => {
    if (text) setQuote({ text, ...(label ? { label } : {}), key: Date.now() });
  };

  // Điện thoại: khung trò chuyện cạnh trang web mở/thu gọn, nhớ theo phiên
  const [webChatOpen, setWebChatOpen] = useKeyedState(id, true);
  const collapseWebChat = () => {
    setWebChatOpen(false);
    focusLater(".mobile-web-chat-toggle");
  };
  const sheet = useWebChatSheet({ onCollapse: collapseWebChat });

  const mobileWeb = viewport.mobile && Boolean(webLink);

  const openLink = (next, origin) => {
    onOpenWeb?.(next, origin || document.activeElement);
    if (viewport.mobile) setWebChatOpen(true);
  };

  const sheetStyle = mobileWeb
    ? {
        "--chat-sheet-size": webChatOpen ? `${sheet.extent}%` : "0px",
        "--chat-sheet-gap": webChatOpen ? "8px" : "0px",
        "--chat-bar-size": webChatOpen ? "0px" : "calc(64px + var(--safe-bottom))",
      }
    : undefined;

  return (
    <main
      inert={inert}
      data-web-active={mobileWeb}
      // Điện thoại + khung web: bám đúng vùng đang nhìn thấy. Bàn phím bật lên thì trình duyệt cuộn vùng nhìn xuống
      // (top); nếu main vẫn ở đầu trang, khung chat trôi lên trên và phía dưới chỉ còn nền trống.
      style={
        mobileWeb
          ? { position: "fixed", insetInline: 0, top: viewport.top, height: viewport.height, maxHeight: "100%" }
          : undefined
      }
      className={`relative flex min-h-0 flex-col bg-chat-bg ${className}`}
    >
      <ChatHeader
        title={title}
        inFlow={mobileWeb}
        install={install}
        temporary={temporary}
        canToggleTemporary={messages.length === 0 || temporary}
        onToggleTemporary={onToggleTemporary}
        onNewChat={onNewChat}
        onMenu={onMenu}
        actions={actions}
      />

      <div
        className="chat-workspace flex min-h-0 flex-1 flex-col"
        data-web-active={mobileWeb}
        data-sheet-resizing={mobileWeb && sheet.resizing}
        style={sheetStyle}
      >
        {/* onClose: App trả focus về link vừa bấm */}
        {mobileWeb && <MobileWebPane key={`${id}|${webLink.url}`} link={webLink} onClose={() => onCloseWeb?.()} />}
        <div
          id={MOBILE_WEB_CHAT_ID}
          hidden={mobileWeb && !webChatOpen}
          role={mobileWeb ? "region" : undefined}
          aria-label={mobileWeb ? `Trò chuyện với ${ASSISTANT_NAME}` : undefined}
          className="mobile-web-chat flex min-h-0 flex-1 flex-col overflow-hidden bg-chat-bg"
          onKeyDown={(event) => {
            if (mobileWeb && event.key === "Escape") collapseWebChat();
          }}
        >
          {mobileWeb && (
            <div className="mobile-web-chat-heading">
              <div
                {...sheet.handleProps}
                className="mobile-web-chat-handle"
                title="Kéo lên/xuống; phím mũi tên để đổi chiều cao"
              >
                <span className="mobile-web-chat-grip" aria-hidden="true" />
              </div>
              <button
                type="button"
                aria-label="Thu gọn khung trò chuyện"
                onClick={collapseWebChat}
                className="grid size-11 shrink-0 place-items-center rounded-lg text-icon-button-icon hover:bg-icon-button-bg-hover focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                <ChevronDown />
              </button>
            </div>
          )}
          <div className="mobile-web-chat-body relative min-h-0 flex-1">
            <div
              ref={scroller}
              onScroll={measure}
              tabIndex={0}
              aria-label="Tin nhắn"
              className="h-full overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring"
            >
              {/* Ô soạn tin nằm trong vùng cuộn và dính ở đáy (sticky): nội dung cuộn ra phía sau, không còn dải nền che chữ */}
              <div className="flex min-h-full flex-col">
                <div
                  className={`mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-8 px-4 pb-6 ${compact ? "" : "md:px-6"} ${mobileWeb ? "pt-4" : "pt-[calc(4rem+var(--safe-top)+1rem)]"}`}
                  aria-live="polite"
                >
                  {messages.length === 0 && !typing && <EmptyChat temporary={temporary} />}
                  {messages.map((m, i) => {
                    // Dòng phân cách ngày trước tin đầu tiên của mỗi ngày (kể cả tin đầu phiên). Tin cũ không có mốc at thì bỏ qua.
                    const prev = messages[i - 1];
                    const newDay = m.at && (!prev?.at || startOfDay(prev.at) !== startOfDay(m.at));
                    return (
                      <Fragment key={m.id}>
                        {newDay && <DateSeparator at={m.at} today={today} />}
                        {m.from === "user" ? (
                          <UserMessage message={m} compact={compact} online={online} onRetry={onRetry} />
                        ) : (
                          <BotMessage
                            message={m}
                            title={title}
                            mobile={viewport.mobile}
                            onReply={replyTo}
                            onOpenLink={openLink}
                          />
                        )}
                      </Fragment>
                    );
                  })}
                  {typing && <TypingIndicator />}
                </div>
                <Composer
                  key={id}
                  draft={drafts.get(id)}
                  onDraft={(text) => drafts.set(id, text)}
                  onSend={onSend}
                  quote={quote}
                  onClearQuote={clearQuote}
                  compact={compact}
                  offline={!online}
                  placeholder="Hỏi GeoAgent"
                />
              </div>
            </div>

            <ScrollButtons
              atTop={atTop}
              atBottom={atBottom}
              onTop={scrollToTop}
              onBottom={() => scrollToEnd()}
              compact={compact}
            />
          </div>
        </div>
        {/* Khung chat thu gọn: mép tấm cùng chất liệu với khung chat lúc mở (nền chat, bo góc trên, vạch kéo), bấm để mở lại */}
        {mobileWeb && !webChatOpen && (
          <button
            type="button"
            className="mobile-web-chat-toggle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring"
            aria-expanded={webChatOpen}
            aria-controls={MOBILE_WEB_CHAT_ID}
            onClick={() => setWebChatOpen((value) => !value)}
          >
            <span className="mobile-web-chat-grip" aria-hidden="true" />
            <span className="flex w-full items-center gap-3">
              <BotAvatar size={28} />
              <span className="min-w-0 flex-1 truncate text-left text-label-small text-web-pane-text">
                Mở lại cuộc trò chuyện
              </span>
              <ChevronUp />
            </span>
          </button>
        )}
      </div>
      {!inert && <SelectionReply onReply={replyTo} scroller={scroller} />}
    </main>
  );
}
