import { dayLabel, isoDate } from "@/lib/time.js";

// Dòng phân cách ngày giữa các tin: chữ nhỏ, nhạt, ở giữa. Đứng trước tin đầu tiên của mỗi ngày.
// Là tiêu đề nhóm tin (h2) để trình đọc màn hình nhảy theo ngày.
export default function DateSeparator({ at, today }) {
  return (
    <h2 className="m-0 text-center text-caption font-medium text-date-separator-text">
      <time dateTime={isoDate(at)}>{dayLabel(at, today)}</time>
    </h2>
  );
}
