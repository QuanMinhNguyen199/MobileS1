import { dayLabel, isoDate } from "@/lib/time.js";

// Dòng phân cách ngày giữa các tin: chữ nhỏ, nhạt, ở giữa, vạch mảnh hai bên. Đứng trước tin đầu tiên của mỗi ngày.
// Là tiêu đề nhóm tin (h2) để trình đọc màn hình nhảy theo ngày; vạch chỉ để nhìn.
export default function DateSeparator({ at, today }) {
  return (
    <h2 className="m-0 flex items-center gap-3 text-caption font-medium text-date-separator-text">
      <span aria-hidden="true" className="h-px flex-1 bg-date-separator-line" />
      <time dateTime={isoDate(at)} className="shrink-0">
        {dayLabel(at, today)}
      </time>
      <span aria-hidden="true" className="h-px flex-1 bg-date-separator-line" />
    </h2>
  );
}
