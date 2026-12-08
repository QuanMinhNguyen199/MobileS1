import { useEffect, useState } from "react";
import { startOfDay } from "@/lib/time.js";

// Mốc nửa đêm của hôm nay (giờ máy). Tự đổi khi qua nửa đêm, để "Hôm nay" thành "Hôm qua" mà không cần tải lại.
// Kiểm tra lại khi quay lại tab, vì hẹn giờ có thể trễ lúc máy ngủ.
export default function useToday() {
  const [today, setToday] = useState(() => startOfDay(Date.now()));

  useEffect(() => {
    const sync = () => setToday(startOfDay(Date.now()));
    const next = new Date(today);
    next.setDate(next.getDate() + 1);
    const timer = setTimeout(sync, next.getTime() - Date.now() + 1000);
    const onVisible = () => document.visibilityState === "visible" && sync();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [today]);

  return today;
}
