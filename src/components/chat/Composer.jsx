import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { COMPOSER_INPUT_ID } from "@/lib/constants.js";
import { toAttachment } from "@/lib/attachments.js";
import useSettings from "@/hooks/useSettings.js";
import {
  CameraIcon,
  ClipIcon,
  CloseIcon,
  ImageIcon,
  MicIcon,
  PlusIcon,
  ReplyIcon,
  SendIcon,
  WarningIcon,
} from "@/icons/index.jsx";
import PopupMenu from "@/components/ui/PopupMenu.jsx";
import { AttachmentList } from "./Attachments.jsx";
import QuoteText from "./QuoteText.jsx";

const buttonSpring = { type: "spring", bounce: 0, visualDuration: 0.2 };

// compact: cột chat hẹp (máy tính khi khung web đang mở bên phải) dùng lề như điện thoại.
// offline: hiện dòng báo mất kết nối phía trên ô; vẫn cho gõ và gửi (tin gửi lúc mất mạng hiện "Chưa gửi được" kèm nút Thử lại).
// Nút + (trái) mở menu: Máy ảnh, Thư viện ảnh, Tệp đính kèm; mỗi mục mở bộ chọn tệp của hệ điều hành.
// Tệp đã chọn hiện thành thẻ trong ô soạn tin (bỏ được từng tệp) và gửi kèm tin nhắn. Micro (phải) chưa nối chức năng.
// draft/onDraft: chữ đang gõ dở của phiên (ChatPane giữ theo từng phiên).
// quote/onClearQuote: đoạn đang trả lời ({ text, label?, key }), hiện phía trên ô nhập; gửi tin thì đi kèm tin. key mới thì đưa focus vào ô nhập.
export default function Composer({
  draft = "",
  onDraft,
  onSend,
  quote = null,
  onClearQuote,
  placeholder = "Nhắn tin",
  compact = false,
  offline = false,
}) {
  const [text, setTextState] = useState(draft);
  const setText = (value) => {
    setTextState(value);
    onDraft?.(value);
  };
  const formRef = useRef(null);
  const inputRef = useRef(null);
  const hasText = text.trim() !== "";
  const [files, setFiles] = useState([]);
  const [{ enterToSend }] = useSettings(); // Cài đặt › Nâng cao › Gửi tin bằng Enter
  const canSend = hasText || files.length > 0;
  const cameraInput = useRef(null);
  const photoInput = useRef(null);
  const fileInput = useRef(null);
  const addFiles = (e) => {
    const picked = [...e.target.files].map(toAttachment);
    e.target.value = ""; // chọn lại đúng tệp vừa bỏ vẫn nhận
    if (!picked.length) return;
    setFiles((list) => [...list, ...picked]);
    inputRef.current?.focus();
  };
  const removeFile = (id) => {
    setFiles((list) => {
      const gone = list.find((f) => f.id === id);
      if (gone?.url) URL.revokeObjectURL(gone.url);
      return list.filter((f) => f.id !== id);
    });
    inputRef.current?.focus();
  };
  const addMenu = [
    { key: "camera", label: "Máy ảnh", Icon: CameraIcon, onSelect: () => cameraInput.current?.click() },
    { key: "photos", label: "Thư viện ảnh", Icon: ImageIcon, onSelect: () => photoInput.current?.click() },
    { key: "files", label: "Tệp đính kèm", Icon: ClipIcon, onSelect: () => fileInput.current?.click() },
  ];

  // Vừa chọn trả lời một đoạn: đưa con trỏ vào ô nhập (không chạy khi chỉ đổi phiên có sẵn trích dẫn)
  const lastQuoteKey = useRef(quote?.key);
  useEffect(() => {
    if (quote && quote.key !== lastQuoteKey.current) inputRef.current?.focus();
    lastQuoteKey.current = quote?.key;
  }, [quote]);

  const submit = (e) => {
    e.preventDefault();
    if (!canSend) return;
    // Gửi kèm trích dẫn: toàn văn cho AI (text) và nhãn hiển thị nếu là cả câu trả lời (label)
    onSend(
      text.trim(),
      quote ? { text: quote.text, ...(quote.label ? { label: quote.label } : {}) } : undefined,
      files.length ? files : undefined,
    );
    setText("");
    setFiles([]); // URL xem trước đi theo tin đã gửi, không thu hồi
    onClearQuote?.();
  };

  // Enter gửi, Shift+Enter xuống dòng (tắt "Gửi tin bằng Enter": Enter xuống dòng, Ctrl/⌘ + Enter gửi).
  // Bỏ qua khi bộ gõ (Telex/IME) đang ghép chữ. Esc bỏ trích dẫn.
  const onKeyDown = (e) => {
    if (e.key === "Escape" && quote) {
      e.preventDefault();
      onClearQuote?.();
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && (enterToSend || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
      formRef.current.requestSubmit();
    }
  };

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      className="sticky bottom-0 z-10 pt-6 pb-[calc(12px+var(--safe-bottom))] md:pb-5"
    >
      {/* Như Gemini: chữ phía trên ô soạn tin nhạt dần vào màu nền, không làm mờ (blur).
          Từ giữa ô soạn trở xuống nền đặc: chữ không lọt ra dưới ô soạn (nhất là khung chat nổi trên trang web). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b/srgb from-composer-fade/0 via-composer-fade/85 via-30% to-composer-fade to-55%"
      />
      {/* Cùng khung với cột tin nhắn (ChatPane): mép ô soạn trùng mép nội dung */}
      <div className={`mx-auto w-full max-w-[1040px] ${compact ? "px-4" : "px-8 md:px-[72px]"}`}>
        {/* Dải che phía sau là kính mờ (thấy lờ mờ nội dung bên dưới); ô soạn tin trắng đặc để chữ luôn dễ đọc */}
        <p role="status" className="m-0 empty:hidden">
          {offline && (
            <span className="mb-2 flex items-center gap-2 px-2 text-body-small text-chat-notice-text">
              <WarningIcon size={16} className="shrink-0 text-chat-notice-icon" />
              Mất kết nối mạng. Tin nhắn chưa gửi được cho đến khi có mạng lại.
            </span>
          )}
        </p>
        <div className="rounded-composer border border-composer-border bg-composer-bg p-2 shadow-composer">
          {quote && (
            // Ngữ cảnh hỏi tiếp: chat một người với một bot nên không cần dòng "đang trả lời ai"; chỉ hiện nội dung.
            // Thẻ bo theo góc trong của ô soạn tin, vạch nhấn tròn đầu, icon ↩ thẳng dòng đầu, tối đa 2 dòng.
            // Bôi đen: nguyên văn đoạn chọn. Cả câu trả lời: bản xem trước (label), toàn văn vẫn gửi kèm cho AI.
            <div className="mb-2 flex items-center gap-3 rounded-bubble bg-quote-bg py-2 pr-1.5 pl-3">
              <span aria-hidden="true" className="w-[3px] self-stretch rounded-full bg-quote-bar" />
              <p
                id="composer-quote"
                className="m-0 flex min-w-0 flex-1 items-start gap-1.5 text-body-small text-quote-text"
              >
                <ReplyIcon size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-quote-icon" />
                <QuoteText quote={quote} />
              </p>
              <button
                type="button"
                onClick={() => {
                  onClearQuote?.();
                  inputRef.current?.focus();
                }}
                aria-label="Bỏ trích dẫn"
                title="Bỏ trích dẫn (Esc)"
                className="grid size-8 shrink-0 place-items-center rounded-full text-quote-icon hover:bg-quote-close-bg-hover focus-visible:outline-2 focus-visible:outline-focus-ring pointer-coarse:size-10 [&_svg]:size-4"
              >
                <CloseIcon />
              </button>
            </div>
          )}
          {files.length > 0 && <AttachmentList files={files} onRemove={removeFile} className="mb-2" />}
          <div className="flex min-h-10 items-end gap-1">
            <PopupMenu
              label="Thêm ảnh và tệp"
              gap={17} /* lề trong ô soạn tin 8 + viền 1 + cách mép 8 */
              icon={<PlusIcon />}
              items={addMenu}
              triggerClassName="grid size-10 shrink-0 place-items-center rounded-full text-composer-icon hover:bg-composer-icon-bg-hover hover:text-composer-icon-hover focus-visible:outline-2 focus-visible:outline-focus-ring aria-expanded:bg-composer-icon-bg-hover aria-expanded:text-composer-icon-hover [&_svg]:transition-transform [&_svg]:duration-200 [&_svg]:ease-[cubic-bezier(0.2,0,0,1)] aria-expanded:[&_svg]:rotate-45 motion-reduce:[&_svg]:transition-none"
            />
            {/* Menu mở: dấu + xoay 45° thành ×, báo rằng bấm lần nữa để đóng (theo trạng thái aria-expanded của nút) */}
            {/* Bộ chọn tệp của hệ điều hành. capture: điện thoại mở thẳng máy ảnh; máy tính không có nên mở bộ chọn ảnh. */}
            <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={addFiles} />
            <input ref={photoInput} type="file" accept="image/*" multiple hidden onChange={addFiles} />
            <input ref={fileInput} type="file" multiple hidden onChange={addFiles} />
            <label htmlFor={COMPOSER_INPUT_ID} className="sr-only">
              Nội dung tin nhắn
            </label>
            <textarea
              ref={inputRef}
              id={COMPOSER_INPUT_ID}
              aria-describedby={quote ? "composer-quote" : undefined}
              rows={1}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={placeholder}
              enterKeyHint="send"
              className="field-sizing-content max-h-[8lh] min-h-[1lh] w-full min-w-0 flex-1 resize-none self-center bg-transparent px-1 py-2 text-body-input outline-none placeholder:text-composer-placeholder"
            />
            {/* Góc phải: micro luôn có; khi có chữ, micro trượt sang trái nhường chỗ cho nút gửi */}
            <motion.button
              layout
              type="button"
              aria-label="Nhập bằng giọng nói"
              title="Nhập bằng giọng nói"
              transition={buttonSpring}
              className="grid size-10 shrink-0 place-items-center rounded-full text-composer-icon hover:bg-composer-icon-bg-hover hover:text-composer-icon-hover focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <MicIcon />
            </motion.button>
            <AnimatePresence initial={false} mode="popLayout">
              {canSend && (
                <motion.button
                  key="send"
                  type="submit"
                  aria-label="Gửi tin nhắn"
                  title={enterToSend ? "Gửi (Enter)" : "Gửi (Ctrl + Enter)"}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  transition={buttonSpring}
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-composer-send-bg text-composer-send-icon hover:bg-composer-send-bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                >
                  <SendIcon />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </form>
  );
}
