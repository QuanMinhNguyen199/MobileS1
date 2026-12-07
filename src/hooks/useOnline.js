import { useSyncExternalStore } from "react";

// Trạng thái mạng của trình duyệt (sự kiện online/offline)
const subscribe = (notify) => {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
};

export default function useOnline() {
  return useSyncExternalStore(subscribe, () => navigator.onLine);
}
