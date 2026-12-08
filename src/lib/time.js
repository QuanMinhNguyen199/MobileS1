const TIME_FMT = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" });
const WEEKDAY_FMT = new Intl.DateTimeFormat("vi-VN", { weekday: "long" });
const DAY_MONTH_FMT = new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "long" });
const FULL_DATE_FMT = new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "long", year: "numeric" });

// Giờ gửi của một tin: tin có mốc thời gian (at, mili giây) thì định dạng theo giờ máy; tin cũ chỉ có chuỗi time
export const messageTime = (m) => (m.at ? TIME_FMT.format(m.at) : m.time);

// Giá trị máy đọc được cho <time datetime>
export const messageDateTime = (m) => (m.at ? new Date(m.at).toISOString() : undefined);

// Nửa đêm (giờ máy) của ngày chứa mốc t
export const startOfDay = (t) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

// Số ngày lịch giữa hai mốc (dùng Date để đúng cả khi đổi giờ mùa hè)
const dayDiff = (from, to) => Math.round((startOfDay(to) - startOfDay(from)) / 86_400_000);

const capitalize = (s) => s.charAt(0).toLocaleUpperCase("vi") + s.slice(1);

// Nhãn dòng phân cách ngày: Hôm nay / Hôm qua / Thứ Hai (trong 7 ngày) / 2 tháng 12 / 2 tháng 12, 2025
export function dayLabel(t, now = Date.now()) {
  const diff = dayDiff(t, now);
  if (diff === 0) return "Hôm nay";
  if (diff === 1) return "Hôm qua";
  if (diff > 1 && diff < 7) return capitalize(WEEKDAY_FMT.format(t));
  if (new Date(t).getFullYear() === new Date(now).getFullYear()) return DAY_MONTH_FMT.format(t);
  return FULL_DATE_FMT.format(t);
}

// Ngày dạng YYYY-MM-DD theo giờ máy, cho thuộc tính datetime của <time>
export const isoDate = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Mốc thời gian n ngày trước lúc hh:mm (giờ máy), cho dữ liệu mẫu luôn "tươi" so với hôm nay
export const daysAgoAt = (n, hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(h, m, 0, 0);
  return d.getTime();
};
