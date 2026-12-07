import { useCallback, useSyncExternalStore } from "react";
import { MOBILE_QUERY } from "@/lib/constants.js";

// Kết quả một media query, tự cập nhật khi đổi (xoay máy, đổi cỡ cửa sổ, đổi cài đặt hệ thống)
export function useMediaQuery(query) {
  const subscribe = useCallback(
    (notify) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}

export const useIsMobile = () => useMediaQuery(MOBILE_QUERY);
