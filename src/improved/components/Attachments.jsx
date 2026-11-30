import { CloseIcon, DocumentIcon } from "../icons.jsx";

// Thẻ tệp/ảnh đính kèm: trong ô soạn tin (có nút bỏ) và trong tin đã gửi (chỉ xem).
// files: [{ id, name, size, type, url? }] — url có khi là ảnh (xem trước).
const sizeFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const formatSize = (bytes) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${sizeFormat.format(bytes / 1024)} KB` : `${sizeFormat.format(bytes / 1024 ** 2)} MB`;
const kindOf = (f) => (f.name.includes(".") ? f.name.split(".").pop().toUpperCase() : f.type.startsWith("image/") ? "Ảnh" : "Tệp");

export function AttachmentList({ files, onRemove, align = "start", className = "" }) {
  return (
    <ul aria-label="Tệp đính kèm" className={`m-0 flex list-none flex-wrap gap-2 p-0 ${align === "end" ? "justify-end" : ""} ${className}`}>
      {files.map((f) => (
        <li key={f.id} className="flex max-w-64 min-w-0 items-center gap-2.5 rounded-xl border border-attachment-border bg-attachment-bg p-1.5 pr-2">
          {f.url ? (
            <img src={f.url} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
          ) : (
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg text-attachment-meta [&_svg]:size-5">
              <DocumentIcon />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-small font-medium text-attachment-text">{f.name}</span>
            <span className="block text-xs text-attachment-meta">
              {kindOf(f)} · {formatSize(f.size)}
            </span>
          </span>
          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(f.id)}
              aria-label={`Bỏ tệp ${f.name}`}
              title="Bỏ tệp"
              className="grid size-8 shrink-0 place-items-center rounded-full text-attachment-meta hover:bg-attachment-remove-bg-hover focus-visible:outline-2 focus-visible:outline-focus-ring pointer-coarse:size-10 [&_svg]:size-4"
            >
              <CloseIcon />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
