import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import Root from "./Root.jsx";
import "./index.css";

// TẠM THỜI: bảng đo khung nhìn (lỗi bàn phím iOS). Chỉ tải khi URL có ?debug=viewport.
if (new URLSearchParams(location.search).get("debug") === "viewport")
  import("./lib/viewportDebug.js").then((m) => m.startViewportDebug());

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <Root />
    </MotionConfig>
  </StrictMode>,
);
