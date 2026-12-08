import { useEffect, useState } from "react";
import { MOBILE_QUERY } from "@/lib/constants.js";

// Vùng đang nhìn thấy (visual viewport). Bàn phím ảo làm vùng này co lại mà không đổi dvh (iOS, Chrome Android
// mặc định resizes-visual), đồng thời trình duyệt cuộn vùng nhìn xuống (offsetTop) để lộ ô nhập. Phần tử muốn bám
// màn hình khi có bàn phím cần cả height lẫn top. Đang phóng to (scale ≠ 1) thì bỏ qua, dùng cửa sổ.
const measure = () => {
  const vv = window.visualViewport;
  const visual = vv?.scale === 1;
  return {
    mobile: window.matchMedia(MOBILE_QUERY).matches,
    height: visual ? vv.height : window.innerHeight,
    top: visual ? Math.max(0, vv.offsetTop) : 0,
  };
};
const same = (a, b) => a.mobile === b.mobile && a.height === b.height && a.top === b.top;

export default function useMobileViewport() {
  const [viewport, setViewport] = useState(measure);
  useEffect(() => {
    const update = () => setViewport((prev) => (same(prev, measure()) ? prev : measure()));
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    window.visualViewport?.addEventListener("scroll", update);
    return () => {
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("scroll", update);
    };
  }, []);
  return viewport;
}
