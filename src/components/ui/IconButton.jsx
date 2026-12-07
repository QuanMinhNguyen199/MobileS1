// Nút chỉ có icon: tên đọc qua aria-label, rê chuột thấy title.
// tone: "sheet" trên nền sáng (mặc định) · "frame" trên sidebar đỏ.
export default function IconButton({ label, children, className = "", tone = "sheet", ...rest }) {
  const tones = {
    sheet: "text-icon-button-icon hover:bg-icon-button-bg-hover hover:text-icon-button-icon-hover",
    frame: "text-sidebar-icon hover:bg-sidebar-item-bg-hover hover:text-sidebar-text",
  };
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-grid size-9 shrink-0 place-items-center rounded-lg [&_svg]:size-5 ${tones[tone]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
