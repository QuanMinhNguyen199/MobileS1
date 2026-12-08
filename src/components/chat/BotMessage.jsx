import { ASSISTANT_NAME } from "@/lib/constants.js";
import { messageDateTime, messageTime } from "@/lib/time.js";
import { toPreview, toQuote } from "@/lib/answerText.js";
import { BotAvatar } from "@/components/ui/Avatar.jsx";
import AnswerFooter from "./AnswerFooter.jsx";
import MessageContent from "./MessageContent.jsx";
import SwipeReply from "./SwipeReply.jsx";

// Câu trả lời của GeoAgent. Hỏi tiếp về cả câu trả lời: vuốt (điện thoại) hoặc nút ↩ ở chân.
// onReply(text, label): text là toàn văn gửi kèm cho AI, label là bản xem trước để hiển thị.
// mobile: bật vuốt để trả lời, link mở trong khung web cạnh chat thay vì hộp thoại.
export default function BotMessage({ message: m, title, mobile, onReply, onOpenLink }) {
  const label = toPreview(m.blocks);
  return (
    <article className="w-full">
      <div className="min-w-0">
        <SwipeReply enabled={mobile} onReply={() => onReply(toQuote(m.blocks), label)}>
          <p className="m-0 mb-2 flex items-center gap-2 text-body-small">
            <BotAvatar size={28} />
            <span className="text-label-small text-message-bot-sender">{ASSISTANT_NAME}</span>
            <time dateTime={messageDateTime(m)} className="text-caption text-message-bot-meta tabular-nums">
              {messageTime(m)}
            </time>
          </p>
          <div
            data-reply-source
            className="w-full rounded-bubble rounded-tl-bubble-tip border border-message-bot-border bg-message-bot-bg px-4 py-3.5 shadow-bubble md:px-5 md:py-4"
          >
            <MessageContent blocks={m.blocks} onOpenLink={onOpenLink} linkPreviewMode={mobile ? "panel" : "dialog"} />
          </div>
        </SwipeReply>
        <AnswerFooter blocks={m.blocks} title={title} onReply={(text) => onReply(text, label)} />
      </div>
    </article>
  );
}
