import { ReplyIcon, RetryIcon, WarningIcon } from "@/icons/index.jsx";
import { AttachmentList } from "./Attachments.jsx";
import { messageDateTime, messageTime } from "@/lib/time.js";
import QuoteText from "./QuoteText.jsx";

// Tin của người dùng: bên phải, không cần avatar. Chân tin là giờ gửi, hoặc báo lỗi kèm nút Thử lại.
export default function UserMessage({ message: m, compact, online, onRetry }) {
  return (
    <div className={`flex max-w-[85%] flex-col items-end self-end ${compact ? "" : "md:max-w-[75%]"}`}>
      <span className="sr-only">Bạn: </span>
      {/* Cùng kiểu với khung trích trong ô soạn tin: vạch trái, nền nhạt, chỉ bo góc bên phải */}
      {m.quote && (
        <blockquote className="m-0 mb-1.5 flex max-w-full items-start gap-1.5 rounded-r-lg border-l-2 border-quote-bar bg-quote-bg py-1.5 pr-3 pl-2.5 text-body-small text-quote-text">
          <ReplyIcon size={14} className="mt-0.5 shrink-0 text-quote-icon" />
          <QuoteText quote={m.quote} />
        </blockquote>
      )}
      {m.attachments && <AttachmentList files={m.attachments} align="end" className={m.text ? "mb-1.5" : ""} />}
      {m.text && (
        <div className="rounded-bubble rounded-br-bubble-tip bg-message-user-bg px-4 py-2.5 text-body-bubble [overflow-wrap:anywhere] whitespace-pre-wrap">
          {m.text}
        </div>
      )}
      {m.status === "failed" ? (
        <p className="m-0 mt-1.5 flex flex-wrap items-center justify-end gap-x-2 text-caption text-message-user-error">
          <WarningIcon size={14} className="shrink-0" />
          <span>Chưa gửi được{online ? "." : ": mất kết nối mạng."}</span>
          <button
            type="button"
            onClick={() => onRetry(m.id)}
            disabled={!online}
            className="inline-flex h-8 items-center gap-1 rounded-full px-2 font-medium text-message-user-error underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:no-underline disabled:opacity-60 pointer-coarse:h-10 [&_svg]:size-3.5"
          >
            <RetryIcon />
            Thử lại
          </button>
        </p>
      ) : (
        <p className="m-0 mt-1.5 text-caption text-message-user-meta">
          <time dateTime={messageDateTime(m)} className="tabular-nums">
            {messageTime(m)}
          </time>
        </p>
      )}
    </div>
  );
}
