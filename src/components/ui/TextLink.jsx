// Link mở trang ngoài trong tab mới, kiểu chữ link trong nội dung (gạch chân, màu link)
export default function TextLink({ href, className = "", children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`font-medium text-content-link underline underline-offset-[0.3em] [text-decoration-skip-ink:none] ${className}`}
    >
      {children}
    </a>
  );
}
