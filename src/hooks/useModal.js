import { useEffect, useRef } from "react";

// Mở hộp (showModal) khi có target; target null thì hộp đóng (đóng bằng form method="dialog" hoặc Esc)
export default function useModal(target) {
  const ref = useRef(null);
  useEffect(() => {
    if (!target) return;
    const d = ref.current;
    d.returnValue = "";
    d.showModal();
  }, [target]);
  return ref;
}
