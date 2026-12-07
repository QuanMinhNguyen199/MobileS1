import { ChevronDown, ChevronUp } from "@/icons/index.jsx";

function ScrollButton({ label, onClick, disabled, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="pointer-events-auto grid size-9 place-items-center rounded-full border border-scroll-button-border bg-scroll-button-bg text-scroll-button-icon shadow-float transition-opacity hover:text-scroll-button-icon-hover disabled:pointer-events-none disabled:opacity-0 motion-reduce:transition-none [&_svg]:size-[18px]"
    >
      {children}
    </button>
  );
}

// Máy tính: nút lên đầu / xuống tin mới nhất ở mép phải vùng tin nhắn; ẩn khi đã ở mép tương ứng
export default function ScrollButtons({ atTop, atBottom, onTop, onBottom, compact }) {
  return (
    <div
      className={`pointer-events-none absolute top-[calc(4rem+var(--safe-top)+1rem)] right-4 bottom-[104px] hidden flex-col justify-between ${compact ? "" : "md:flex"}`}
    >
      <ScrollButton label="Lên đầu hội thoại" disabled={atTop} onClick={onTop}>
        <ChevronUp />
      </ScrollButton>
      <ScrollButton label="Xuống tin mới nhất" disabled={atBottom} onClick={onBottom}>
        <ChevronDown />
      </ScrollButton>
    </div>
  );
}
