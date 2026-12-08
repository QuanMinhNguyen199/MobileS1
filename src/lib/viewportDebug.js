// TẠM THỜI: bảng đo khung nhìn để tìm lỗi bàn phím iOS (khung web + chat). Chỉ chạy khi URL có ?debug=viewport.
// Xóa file này và dòng import trong main.jsx khi đã sửa xong.
const round = (n) => Math.round(n * 10) / 10;
const rect = (el) => {
  if (!el) return "—";
  const r = el.getBoundingClientRect();
  return `${round(r.top)}→${round(r.bottom)} (h${round(r.height)})`;
};
const label = (el) =>
  el.id
    ? `#${el.id}`
    : el.tagName.toLowerCase() + (el.classList[0] ? `.${[...el.classList].slice(0, 2).join(".")}` : "");

export function startViewportDebug() {
  const box = document.createElement("pre");
  box.setAttribute("aria-hidden", "true");
  box.style.cssText =
    "position:fixed;left:4px;right:4px;z-index:2147483647;margin:0;padding:6px;font:10px/1.35 ui-monospace,monospace;" +
    "background:rgb(0 0 0/.78);color:#7CFC00;white-space:pre-wrap;pointer-events:none;border-radius:6px";
  document.body.append(box);
  const tick = () => {
    const vv = window.visualViewport;
    const main = document.querySelector("main");
    const active = document.activeElement;
    // Mọi khối cha của ô đang nhập có scrollTop ≠ 0 (iOS cuộn cả khối overflow:hidden khi focus)
    const scrolled = [];
    for (let el = active; el && el !== document.documentElement; el = el.parentElement)
      if (el.scrollTop) scrolled.push(`${label(el)}=${round(el.scrollTop)}`);
    box.style.top = `${(vv?.offsetTop || 0) + 4}px`;
    box.textContent = [
      `vv h=${round(vv?.height)} top=${round(vv?.offsetTop)} pageTop=${round(vv?.pageTop)} scale=${round(vv?.scale)}`,
      `inner h=${innerHeight} scrollY=${round(scrollY)} docEl.scrollTop=${round(document.documentElement.scrollTop)} body.scrollTop=${round(document.body.scrollTop)}`,
      `main ${rect(main)} style.top=${main?.style.top || "—"} pos=${main ? getComputedStyle(main).position : "—"}`,
      `web ${rect(document.querySelector(".mobile-web-pane"))}`,
      `sheet ${rect(document.querySelector(".mobile-web-chat"))}`,
      `input ${rect(main?.querySelector("textarea"))}`,
      `active ${active ? label(active) : "—"}`,
      `scrolled: ${scrolled.join(" ") || "không"}`,
    ].join("\n");
    requestAnimationFrame(tick);
  };
  tick();
}
