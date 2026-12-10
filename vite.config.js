import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Relative URLs work on GitHub project Pages and when serving dist elsewhere.
  base: "./",
  plugins: [react(), tailwindcss()],
  build: {
    // Hai trang: app (index.html) và trang giả lập điện thoại (phones/index.html → /phones/)
    rollupOptions: {
      input: {
        main: "index.html",
        phones: "phones/index.html",
      },
    },
  },
  resolve: {
    // "@/…" trỏ vào src/. Khai báo cùng đường dẫn trong jsconfig.json cho editor.
    // Dùng đường dẫn tính từ thư mục gốc dự án, không dùng đường dẫn tuyệt đối: trên Windows ổ đĩa có thể là
    // "C:" hoặc "c:" tùy cách mở terminal, Vite coi là hai module khác nhau và đóng gói React hai lần.
    alias: [{ find: /^@\//, replacement: "/src/" }],
  },
});
