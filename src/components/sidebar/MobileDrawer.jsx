import { AnimatePresence, motion } from "motion/react";
import Sidebar from "./Sidebar.jsx";

const drawerSpring = { type: "spring", bounce: 0, visualDuration: 0.28 };

// Điện thoại: danh sách hội thoại dạng ngăn kéo trượt từ trái (kiểu Gemini), nền mờ phía sau.
// Esc hoặc bấm nền mờ để đóng. Mở xong thì focus vào nút đóng.
export default function MobileDrawer({ open, onClose, ...sidebarProps }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="scrim"
            aria-hidden="true"
            onClick={onClose}
            className="fixed inset-0 z-40 bg-overlay-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <motion.div
            key="drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Danh sách hội thoại"
            onKeyDown={(e) => e.key === "Escape" && onClose()}
            className="fixed inset-y-0 left-0 z-50 flex w-[86%] max-w-[340px] shadow-drawer"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={drawerSpring}
            onAnimationComplete={() =>
              document.querySelector("[aria-label='Đóng danh sách hội thoại']")?.focus({ preventScroll: true })
            }
          >
            <Sidebar {...sidebarProps} onClose={onClose} className="w-full" />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
