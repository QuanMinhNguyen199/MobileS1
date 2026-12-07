import { useEffect, useRef, useState } from "react";
import { LINK_PREVIEWS } from "@/data/mock.js";
import { MOBILE_WEB_PANEL_ID } from "@/lib/constants.js";
import { frameScrollbarWidth } from "@/lib/scrollbars.js";
import { parseHttpUrl } from "@/lib/url.js";
import { CloseIcon, ExternalLinkIcon } from "@/icons/index.jsx";
import TextLink from "@/components/ui/TextLink.jsx";

const SLOW_AFTER_MS = 10000; // chưa tải xong sau chừng này thì gợi ý mở tab mới

// Điện thoại: khung web phía trên khung chat. Không phải modal: chat vẫn dùng được khi trang ngoài đang mở.
export default function MobileWebPane({ link, onClose }) {
  const [phase, setPhase] = useState("loading");
  const heading = useRef(null);
  const url = parseHttpUrl(link.url); // null: hiện thông báo liên kết không hợp lệ bên dưới
  const valid = Boolean(url);
  const mixed = valid && location.protocol === "https:" && url.protocol === "http:";
  const blocked = LINK_PREVIEWS[link.url]?.embed === false;
  const canEmbed = valid && !mixed && !blocked;
  const host = url?.hostname.replace(/^www\./, "") || link.label;

  useEffect(() => {
    if (!canEmbed) return;
    const timeout = setTimeout(() => setPhase((value) => (value === "loading" ? "slow" : value)), SLOW_AFTER_MS);
    return () => clearTimeout(timeout);
  }, [canEmbed]);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      id={MOBILE_WEB_PANEL_ID}
      aria-label={`Website: ${host}`}
      className="mobile-web-pane bg-web-pane-bg text-web-pane-text"
      style={{ "--frame-scrollbar": `${frameScrollbarWidth()}px` }}
    >
      <div className="flex h-12 shrink-0 items-center gap-1 border-b border-web-pane-border px-2 pt-[var(--safe-top)]">
        <p
          ref={heading}
          tabIndex={-1}
          className="m-0 min-w-0 flex-1 truncate pl-2 text-label-small outline-none"
          title={link.url}
        >
          {host}
        </p>
        {valid && (
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Mở website trong tab mới"
            title="Mở website trong tab mới"
            className="grid size-11 shrink-0 place-items-center rounded-lg text-web-pane-text-muted hover:bg-icon-button-bg-hover focus-visible:outline-2 focus-visible:outline-focus-ring"
          >
            <ExternalLinkIcon />
          </a>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng khung web"
          title="Đóng khung web"
          className="grid size-11 shrink-0 place-items-center rounded-lg text-web-pane-text-muted hover:bg-icon-button-bg-hover focus-visible:outline-2 focus-visible:outline-focus-ring"
        >
          <CloseIcon />
        </button>
      </div>
      <div className="mobile-web-body">
        {blocked && (
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 text-body-small text-web-pane-text-muted">
            <p className="m-0">Trang này không cho phép xem trong GeoAgent. Mở tab mới để sử dụng website.</p>
          </div>
        )}
        {canEmbed && (
          <iframe
            src={link.url}
            title={link.label || `Website ${host}`}
            referrerPolicy="no-referrer"
            allow="focus-without-user-activation 'none'"
            // Same-origin embeds keep an opaque origin, so scripts cannot remove the sandbox.
            sandbox={`allow-forms allow-scripts allow-popups${url.origin !== location.origin ? " allow-same-origin" : ""}`}
            onLoad={() => setPhase("settled")}
            onError={() => setPhase("error")}
            className="mobile-web-frame"
          />
        )}
        {(!canEmbed || phase !== "settled") && (
          <p
            role="status"
            className="m-0 shrink-0 border-t border-web-pane-border px-3 py-1 text-caption text-web-pane-text-muted"
          >
            {!valid
              ? "Liên kết không hợp lệ."
              : mixed
                ? "Trang HTTP không mở được trong khung này. "
                : blocked
                  ? "Xem website: "
                  : phase === "loading"
                    ? "Đang mở website… "
                    : phase === "error"
                      ? "Không mở được trang. "
                      : phase === "slow"
                        ? "Trang chưa hiển thị? "
                        : "Trang trống hoặc bị chặn? "}
            {valid && <TextLink href={link.url}>Mở tab mới</TextLink>}
          </p>
        )}
      </div>
    </section>
  );
}
