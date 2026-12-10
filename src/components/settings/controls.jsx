import { useEffect, useId, useRef, useState } from "react";
import { CheckIcon, ChevronRightIcon, CopyIcon } from "@/icons/index.jsx";
import PopupMenu from "@/components/ui/PopupMenu.jsx";
import { TYPE } from "./type.js";

// Khối dựng của màn Cài đặt. Điện thoại: nhóm là thẻ trắng bo góc trên nền xám ấm, đường kẻ thụt vào tới chữ
// (như app native). Máy tính (md:): nhóm không có thẻ, các dòng cách nhau bằng đường kẻ toàn chiều ngang.

// Dòng: đường kẻ phía trên (trừ dòng đầu nhóm) vẽ bằng ::before để thụt vào được. Màu chữ kế thừa từ hộp Cài đặt
// (không đặt ở đây để dòng nguy hiểm đổi được sang màu đỏ).
const ROW =
  "relative flex min-h-14 items-center gap-3 px-4 py-3 before:pointer-events-none before:absolute before:top-0 before:right-4 before:border-t before:border-settings-divider first:before:hidden md:min-h-16 md:px-0 md:py-4 md:before:inset-x-0";
const INSET = { text: "before:left-4", icon: "before:left-12" };

const LABEL = TYPE.label;
const HINT = TYPE.secondary;

export const smallButton =
  "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full border border-button-secondary-border px-4 text-body font-medium text-button-secondary-text hover:bg-button-secondary-bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent pointer-coarse:h-11 [&_svg]:size-4";

export function Group({ title, children }) {
  const id = useId();
  return (
    <section aria-labelledby={title ? id : undefined} className="min-w-0">
      {title && (
        <h3 id={id} className={`m-0 px-4 pb-2 md:px-0 md:pb-1 ${TYPE.group}`}>
          {title}
        </h3>
      )}
      <div className="overflow-hidden rounded-2xl bg-settings-group-bg md:overflow-visible md:rounded-none md:bg-transparent">
        {children}
      </div>
    </section>
  );
}

// Dòng thông tin: nhãn + mô tả bên trái, giá trị hoặc nút bên phải
export function Row({ label, description, children, stack = false }) {
  return (
    <div className={`${ROW} ${INSET.text} ${stack ? "flex-wrap" : ""}`}>
      <div className="min-w-0 flex-1">
        <div className={LABEL}>{label}</div>
        {description && <div className={`${HINT} mt-0.5 wrap-anywhere`}>{description}</div>}
      </div>
      {children}
    </div>
  );
}

// Dòng bấm được (điện thoại): icon · nhãn · giá trị hiện tại · mũi tên
const linkRowClass = (icon, danger) =>
  `${ROW} ${icon ? INSET.icon : INSET.text} w-full cursor-pointer text-left transition-colors duration-(--duration-hover) hover:bg-settings-row-bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring active:bg-settings-row-bg-hover aria-expanded:bg-settings-row-bg-hover md:px-3 ${danger ? "text-settings-danger" : ""}`;

function LinkRowContent({ icon, label, value, danger, chevron }) {
  return (
    <>
      {icon && (
        <span aria-hidden="true" className={`[&_svg]:size-5 ${danger ? "" : "text-settings-icon"}`}>
          {icon}
        </span>
      )}
      <span className={`min-w-0 flex-1 ${LABEL}`}>{label}</span>
      {value && <span className={`${TYPE.value} max-w-[45%] truncate text-right`}>{value}</span>}
      {chevron && <ChevronRightIcon aria-hidden="true" className="-mr-1 size-5 text-settings-icon" />}
    </>
  );
}

// Dòng dẫn vào mục con hoặc mở hộp xác nhận
export function LinkRow({ icon, label, value, danger = false, chevron = true, ...props }) {
  return (
    <button type="button" className={linkRowClass(icon, danger)} {...props}>
      <LinkRowContent icon={icon} label={label} value={value} danger={danger} chevron={chevron} />
    </button>
  );
}

// Dòng mở menu chọn nhanh ngay tại chỗ, không vào mục con (Giao diện trên điện thoại, kiểu Gemini).
// Menu bám mép phải của dòng; items theo PopupMenu (menuitemradio có dấu tích).
export function MenuRow({ icon, label, value, items, groupLabel }) {
  return (
    <PopupMenu
      label={value ? `${label}: ${value}` : label}
      title={null}
      icon={<LinkRowContent icon={icon} label={label} value={value} chevron />}
      items={items}
      groupLabel={groupLabel}
      align="end"
      size="lg"
      triggerClassName={linkRowClass(icon, false)}
    />
  );
}

// Công tắc bật/tắt: checkbox thật với role="switch" (Chrome/Firefox chưa có <input switch>), vẽ bằng hai span.
// Cả dòng là nhãn nên bấm đâu trên dòng cũng đổi được.
export function SwitchRow({ label, description, checked, onChange, disabled = false, children }) {
  const id = useId();
  return (
    <div className={`${ROW} ${INSET.text} flex-wrap ${disabled ? "" : "cursor-pointer"}`}>
      <label htmlFor={id} className={`flex min-w-0 flex-1 items-center gap-3 ${disabled ? "" : "cursor-pointer"}`}>
        <span className="min-w-0 flex-1">
          <span className={`block ${LABEL} ${disabled ? "text-settings-text-muted" : ""}`}>{label}</span>
          {description && <span className={`mt-0.5 block ${HINT}`}>{description}</span>}
        </span>
        <span className="relative inline-flex shrink-0">
          <input
            id={id}
            type="checkbox"
            role="switch"
            checked={checked}
            disabled={disabled}
            onChange={(e) => onChange(e.target.checked)}
            className="peer absolute inset-0 m-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
          />
          <span
            aria-hidden="true"
            className="flex h-6 w-10 items-center rounded-full bg-switch-track p-0.5 transition-colors duration-(--duration-toggle) peer-checked:bg-switch-track-on peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus-ring peer-disabled:opacity-50 peer-checked:[&>span]:translate-x-4"
          >
            <span className="size-5 rounded-full bg-switch-thumb shadow-composer transition-transform duration-(--duration-toggle) ease-emphasized" />
          </span>
        </span>
      </label>
      {children && <div className="w-full">{children}</div>}
    </div>
  );
}

// Ô nhập có nút Lưu: chỉ lưu khi bấm Lưu / Enter, để gõ dở không đổi lời chào hay tên hiển thị.
// multiline: ô nhiều dòng, cho phép để trống (xóa hướng dẫn), có bộ đếm ký tự.
export function TextRow({ label, description, value, onSave, maxLength, placeholder, multiline = false }) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const [saved, setSaved] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const next = draft.trim();
  const dirty = next !== value && (multiline || next !== "");
  const save = (e) => {
    e.preventDefault();
    if (!dirty) return;
    onSave(next);
    setDraft(next);
    setSaved(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaved(false), 2000);
  };
  const field =
    "block w-full min-w-0 rounded-xl border border-settings-input-border bg-settings-input-bg px-3 text-settings-label text-settings-text outline-none placeholder:text-settings-text-muted focus-visible:border-focus-ring focus-visible:ring-1 focus-visible:ring-focus-ring md:text-settings-value-desktop";
  const Input = multiline ? "textarea" : "input";

  return (
    <form onSubmit={save} className={`${ROW} ${INSET.text} flex-col items-stretch gap-2`}>
      <div>
        <label htmlFor={id} className={`block ${LABEL}`}>
          {label}
        </label>
        {description && (
          <p id={`${id}-desc`} className={`m-0 mt-0.5 ${HINT}`}>
            {description}
          </p>
        )}
      </div>
      <div className={`flex gap-2 ${multiline ? "flex-col" : "items-center"}`}>
        <Input
          id={id}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setSaved(false);
          }}
          onKeyDown={(e) => {
            // Ô nhiều dòng: Ctrl/⌘ + Enter để lưu, Enter xuống dòng
            if (multiline && e.key === "Enter" && (e.ctrlKey || e.metaKey)) save(e);
          }}
          maxLength={maxLength}
          placeholder={placeholder}
          autoComplete="off"
          aria-describedby={description ? `${id}-desc` : undefined}
          rows={multiline ? 4 : undefined}
          className={`${field} ${multiline ? "resize-y py-2.5" : "h-11 md:h-10"}`}
        />
        <div className="flex items-center justify-end gap-3">
          <span aria-live="polite" className={`${TYPE.secondary} tabular-nums`}>
            {saved ? "Đã lưu" : multiline ? `${[...draft].length}/${maxLength}` : ""}
          </span>
          <button type="submit" disabled={!dirty} className={smallButton}>
            Lưu
          </button>
        </div>
      </div>
    </form>
  );
}

// Nhóm lựa chọn dạng nút liền (độ dài câu trả lời…): radio thật, mũi tên trái/phải đổi lựa chọn
export function SegmentedRow({ label, description, options, value, onChange }) {
  const id = useId();
  return (
    <div className={`${ROW} ${INSET.text} flex-wrap gap-y-3`}>
      <div className="min-w-0 flex-1 basis-56">
        <div id={id} className={LABEL}>
          {label}
        </div>
        {description && <div className={`mt-0.5 ${HINT}`}>{description}</div>}
      </div>
      <div
        role="radiogroup"
        aria-labelledby={id}
        className="flex w-full rounded-full border border-settings-segment-border p-0.5 md:w-auto"
      >
        {options.map(([key, text]) => (
          <label
            key={key}
            className="relative flex h-9 flex-1 cursor-pointer items-center justify-center rounded-full px-3.5 text-body whitespace-nowrap text-settings-text-muted transition-colors duration-(--duration-hover) select-none hover:text-settings-text has-checked:bg-settings-segment-bg-selected has-checked:font-medium has-checked:text-settings-text has-focus-visible:outline-2 has-focus-visible:outline-focus-ring pointer-coarse:h-10"
          >
            <input
              type="radio"
              name={id}
              value={key}
              checked={value === key}
              onChange={() => onChange(key)}
              className="absolute inset-0 m-0 cursor-pointer opacity-0"
            />
            {text}
          </label>
        ))}
      </div>
    </div>
  );
}

// Nút sao chép chuỗi (mã người dùng, mã thiết bị): đổi thành dấu tích "Đã chép" trong 2 giây
export function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setCopied(false), 2000);
        } catch {
          // Trình duyệt không cho chép (trang không an toàn, bị chặn quyền): giữ nguyên, chuỗi vẫn hiện để chọn tay
        }
      }}
      className={smallButton}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
      <span aria-live="polite">{copied ? "Đã chép" : "Sao chép"}</span>
      <span className="sr-only">{label}</span>
    </button>
  );
}

// Hình thu nhỏ của app ở một chế độ màu: sidebar đỏ · bong bóng người dùng · câu trả lời · ô soạn tin.
// Class scheme-light / scheme-dark (sinh từ token) ép hình theo một chế độ, kể cả khi trang đang ở chế độ kia.
function MiniApp({ scheme }) {
  return (
    <span className={`flex size-full bg-chat-bg ${scheme === "dark" ? "scheme-dark" : "scheme-light"}`}>
      <span className="w-[24%] bg-sidebar-bg" />
      <span className="flex flex-1 flex-col justify-end gap-[7%] p-[9%]">
        <span className="ml-auto h-[13%] w-3/5 rounded-full bg-message-user-bg" />
        <span className="h-[22%] w-4/5 rounded-md border border-message-bot-border bg-message-bot-bg" />
        <span className="mt-[4%] h-[16%] rounded-full border border-composer-border bg-composer-bg" />
      </span>
    </span>
  );
}

export function ThemePreview({ scheme }) {
  if (scheme !== "system") return <MiniApp scheme={scheme} />;
  // Theo hệ thống: nửa trái sáng, nửa phải tối
  return (
    <span className="relative block size-full">
      <MiniApp scheme="light" />
      <span className="absolute inset-0 [clip-path:inset(0_0_0_50%)]">
        <MiniApp scheme="dark" />
      </span>
    </span>
  );
}
