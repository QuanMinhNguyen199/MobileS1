import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

const EDGE = 40; // px: cách mép trên/dưới chừng này coi như đang ở mép

// Vùng tin nhắn: nhớ vị trí cuộn của từng phiên và tự cuộn xuống khi có tin mới.
// Quay lại phiên cũ thì đứng đúng chỗ đã đọc; phiên chưa mở lần nào thì xuống tin mới nhất.
// Chỉ tự cuộn khi chính phiên đang xem có tin mới hoặc bắt đầu trả lời (không phải khi đổi phiên).
export default function useScrollMemory({ id, count, typing }) {
  const scroller = useRef(null);
  const positions = useRef(new Map());
  const currentId = useRef(id);
  const lastCount = useRef(count);
  const [atTop, setAtTop] = useState(true);
  const [atBottom, setAtBottom] = useState(true);
  const reduce = useReducedMotion();

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    positions.current.set(currentId.current, el.scrollTop);
    setAtTop(el.scrollTop < EDGE);
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < EDGE);
  }, []);

  const scrollTo = (top, smooth = true) =>
    scroller.current?.scrollTo({ top, behavior: smooth && !reduce ? "smooth" : "auto" });
  const scrollToTop = () => scrollTo(0);
  const scrollToEnd = (smooth = true) => scrollTo(scroller.current?.scrollHeight ?? 0, smooth);

  const restore = useEffectEvent(() => {
    currentId.current = id;
    lastCount.current = count;
    const saved = positions.current.get(id);
    if (saved === undefined) scrollToEnd(false);
    else scrollTo(saved, false);
    measure();
  });
  useLayoutEffect(() => restore(), [id]);

  const follow = useEffectEvent(() => {
    const grew = count > lastCount.current;
    lastCount.current = count;
    if (grew || typing) scrollToEnd();
  });
  useEffect(() => follow(), [count, typing]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  return { scroller, atTop, atBottom, measure, scrollToTop, scrollToEnd };
}
