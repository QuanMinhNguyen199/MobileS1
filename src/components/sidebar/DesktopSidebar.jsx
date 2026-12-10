import { useEffect, useRef, useState } from "react";
import { DESKTOP_CONVERSATIONS_ID } from "@/lib/constants.js";
import { focusLater } from "@/lib/focus.js";
import { PanelIcon } from "@/icons/index.jsx";
import Sidebar from "./Sidebar.jsx";

const WIDTH = 264;
const PEEK_OPEN_MS = 120; // tránh mở nhầm khi chuột lướt qua
const PEEK_CLOSE_MS = 240; // cho phép chuột đi chéo từ nút sang bảng

// Máy tính: nút cạnh logo thu gọn sidebar; khi thu gọn chỉ còn một nút nổi ở góc trên trái.
// Khi thu gọn: rê chuột lên nút mở thì sidebar trượt ra phủ lên nội dung (peek);
// bấm nút thì mở cố định. Bàn phím: Enter/Space mở cố định, Esc đóng peek.
export default function DesktopSidebar({ hidden, ...sidebarProps }) {
  const [collapsed, setCollapsed] = useState(false);
  const [peek, setPeek] = useState(false);
  const root = useRef(null);
  const panel = useRef(null);
  const expandBtn = useRef(null);
  const timer = useRef(0);

  const clearTimer = () => clearTimeout(timer.current);
  useEffect(() => clearTimer, []);

  // Hết thu gọn hoặc chuyển sang điện thoại thì thôi peek (đặt lại ngay khi vẽ, không chờ effect)
  if (peek && (hidden || !collapsed)) setPeek(false);

  // Đang peek: bấm ra ngoài hoặc Esc thì đóng
  useEffect(() => {
    if (!peek) return;
    const onDown = (e) => {
      if (!root.current?.contains(e.target) && !e.target.closest?.("[role=menu], [role=dialog], dialog"))
        setPeek(false);
    };
    const onKey = (e) => {
      // Esc trong hộp thoại (Cài đặt, xác nhận) chỉ đóng hộp đó
      if (e.key !== "Escape" || panel.current?.querySelector("[aria-expanded=true]") || e.target.closest?.("dialog"))
        return;
      setPeek(false);
      if (panel.current?.contains(document.activeElement)) expandBtn.current?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [peek]);

  function schedulePeek(open, delay) {
    clearTimer();
    timer.current = setTimeout(() => setPeek(open), delay);
  }

  function collapse() {
    clearTimer();
    setPeek(false);
    setCollapsed(true);
    focusLater(() => expandBtn.current, { preventScroll: true });
  }

  function expand() {
    clearTimer();
    setPeek(false);
    setCollapsed(false);
    focusLater(() => panel.current?.querySelector(".sidebar-collapse"), { preventScroll: true });
  }

  return (
    <div
      ref={root}
      hidden={hidden}
      className="desktop-sidebar bg-frame text-on-frame"
      data-collapsed={collapsed}
      data-peek={peek}
      style={{ flexBasis: collapsed ? 0 : WIDTH }}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse" && peek) clearTimer();
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse" || !collapsed) return;
        // Đang mở menu con (tùy chọn phiên, bộ lọc) hoặc hộp Cài đặt thì giữ peek, để focus còn về được nút đã mở
        if (panel.current?.querySelector("[aria-expanded=true]") || document.querySelector("dialog:modal")) {
          clearTimer();
          return;
        }
        schedulePeek(false, PEEK_CLOSE_MS);
      }}
    >
      {collapsed && (
        <button
          ref={expandBtn}
          type="button"
          className="sidebar-expand"
          aria-label="Mở danh sách hội thoại"
          title="Mở danh sách hội thoại"
          aria-expanded={false}
          aria-controls={DESKTOP_CONVERSATIONS_ID}
          onClick={expand}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") schedulePeek(true, PEEK_OPEN_MS);
          }}
        >
          <PanelIcon />
        </button>
      )}
      <div ref={panel} id={DESKTOP_CONVERSATIONS_ID} className="sidebar-panel" inert={collapsed && !peek}>
        <Sidebar
          {...sidebarProps}
          onCollapse={collapsed ? expand : collapse}
          collapseLabel={collapsed ? "Mở cố định danh sách hội thoại" : "Thu gọn danh sách hội thoại"}
          className="h-full w-full"
        />
      </div>
    </div>
  );
}
