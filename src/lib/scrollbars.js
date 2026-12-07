// Thanh cuộn chỉ hiện khi người dùng đang cuộn: gắn data-scrolling lên vùng đang cuộn,
// gỡ sau HIDE_AFTER ms kể từ lần cuộn cuối. CSS (index.css) đọc thuộc tính này để hiện thanh cuộn.
const HIDE_AFTER = 800;

export function watchScrolling() {
  const timers = new WeakMap();
  const onScroll = (e) => {
    const el = e.target === document ? document.scrollingElement : e.target;
    if (!(el instanceof Element)) return;
    if (!el.hasAttribute("data-scrolling")) el.setAttribute("data-scrolling", "");
    clearTimeout(timers.get(el));
    timers.set(
      el,
      setTimeout(() => el.removeAttribute("data-scrolling"), HIDE_AFTER),
    );
  };
  // Sự kiện scroll không nổi bọt, nên bắt ở pha capture để theo dõi mọi vùng cuộn
  document.addEventListener("scroll", onScroll, { capture: true, passive: true });
  return () => document.removeEventListener("scroll", onScroll, { capture: true });
}

// Bề rộng thanh cuộn của trang nhúng (máy tính ~15–17px; điện thoại thanh cuộn nổi = 0).
// Đo trong shadow DOM để quy tắc ẩn thanh cuộn của app không ảnh hưởng. Dùng để đẩy thanh cuộn của trang nhúng ra ngoài khung.
let frameScrollbar;
export function frameScrollbarWidth() {
  if (frameScrollbar !== undefined) return frameScrollbar;
  const host = document.createElement("div");
  const box = document.createElement("div");
  box.style.cssText = "position:absolute;top:-9999px;width:100px;height:100px;overflow:scroll;";
  host.attachShadow({ mode: "open" }).append(box);
  document.body.append(host);
  const measured = box.offsetWidth - box.clientWidth;
  host.remove();
  // Giả lập điện thoại trên máy tính (DevTools, cửa sổ hẹp): app đo ra thanh cuộn nổi = 0 nhưng trang khác nguồn
  // trong iframe vẫn vẽ thanh cuộn kiểu máy tính. Điện thoại thật không vào nhánh này.
  const desktop =
    window.outerWidth - window.innerWidth > 100 || (navigator.userAgentData && !navigator.userAgentData.mobile);
  frameScrollbar = measured || (desktop ? 17 : 0);
  return frameScrollbar;
}
