import { useEffect, useRef, useState } from "react";
import { version } from "@/../package.json";
import { AnimatePresence, motion } from "motion/react";
import { CURRENT_USER } from "@/data/mock.js";
import { focusLater } from "@/lib/focus.js";
import { spring } from "@/lib/motion-tokens.js";
import useColorScheme, { SCHEMES } from "@/hooks/useColorScheme.js";
import { useIsMobile } from "@/hooks/useMediaQuery.js";
import useSettings from "@/hooks/useSettings.js";
import {
  BackIcon,
  ChevronRightIcon,
  CloseIcon,
  DeleteIcon,
  SignOutIcon,
  ThemeDarkIcon,
  ThemeLightIcon,
  ThemeSystemIcon,
} from "@/icons/index.jsx";
import { Avatar } from "@/components/ui/Avatar.jsx";
import IconButton from "@/components/ui/IconButton.jsx";
import { closeOnBackdrop } from "@/lib/dialog.js";
import { ConfirmDialog } from "@/components/ui/ModalDialog.jsx";
import { Group, LinkRow, MenuRow } from "./controls.jsx";
import { TYPE } from "./type.js";
import { NAV_ITEMS, PAGES } from "./registry.js";

const DESKTOP_START = "account"; // máy tính mở vào mục Tài khoản: người dùng vừa bấm vào tên mình

// Cài đặt (kiểu ChatGPT/Claude trên máy tính, kiểu app native trên điện thoại), mở từ dòng tên ở cuối sidebar.
// Một <dialog> modal gốc: khóa trang, giữ focus, Esc đóng, đóng xong focus về nút đã mở.
// Máy tính: hộp hai cột (cột mục · nội dung). Điện thoại: tấm toàn màn; mục con trượt vào từ phải,
// Esc / cử chỉ quay lại của máy lùi về danh sách trước khi đóng hẳn.
// Thiết lập áp ngay khi đổi, không có nút Lưu chung. Đăng xuất, xóa tài khoản, xóa lịch sử luôn hỏi lại.
export default function SettingsDialog({ open, onClose, onLogout, conversations, onClearHistory }) {
  const ref = useRef(null);
  const isMobile = useIsMobile();
  const [page, setPage] = useState(null); // điện thoại: null = danh sách gốc
  const [confirm, setConfirm] = useState(null); // "logout" | "delete-account" | "clear-history"

  // Mỗi lần mở lại bắt đầu từ đầu (đặt lại ngay khi vẽ, không chờ effect)
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setPage(null);
  }

  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const openPage = (id) => {
    setPage(id);
    if (isMobile) focusLater("[data-settings-back]", { preventScroll: true });
  };
  const back = () => {
    const from = page;
    setPage(null);
    focusLater(`[data-settings-page="${from}"]`, { preventScroll: true });
  };

  const finish = (kind) => {
    if (kind === "clear-history") return onClearHistory();
    ref.current.close();
    onLogout(); // xóa tài khoản (bản demo) cũng kết thúc bằng đăng xuất
  };

  const shared = { isMobile, conversations, onConfirm: setConfirm };
  const current = isMobile ? page : (page ?? DESKTOP_START);

  return (
    <>
      <dialog
        ref={ref}
        closedby="any"
        aria-label="Cài đặt"
        onClick={closeOnBackdrop}
        onClose={onClose}
        onCancel={(e) => {
          // Điện thoại đang ở mục con: Esc / quay lại chỉ lùi một bước
          if (isMobile && page) {
            e.preventDefault();
            back();
          }
        }}
        className={
          isMobile
            ? "settings-sheet m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-settings-bg p-0 text-settings-text open:flex open:flex-col"
            : "m-auto h-[min(40rem,calc(100dvh-2rem))] w-[min(56rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-2xl border border-menu-border bg-settings-pane-bg p-0 text-settings-text shadow-card backdrop:bg-overlay-scrim open:grid open:grid-cols-[15rem_minmax(0,1fr)]"
        }
      >
        {open &&
          (isMobile ? (
            <MobileSettings page={page} onOpen={openPage} onBack={back} shared={shared} />
          ) : (
            <DesktopSettings page={current} onOpen={setPage} shared={shared} />
          ))}
      </dialog>

      <ConfirmDialog
        target={confirm === "logout" ? confirm : null}
        title="Đăng xuất khỏi trình duyệt này?"
        confirmLabel="Đăng xuất"
        onConfirm={finish}
        onDone={() => setConfirm(null)}
      >
        <p>Lần sau mở GeoAgent trên trình duyệt này, bạn cần đăng nhập lại.</p>
      </ConfirmDialog>
      <ConfirmDialog
        target={confirm === "delete-account" ? confirm : null}
        title="Xóa tài khoản?"
        confirmLabel="Xóa tài khoản"
        onConfirm={finish}
        onDone={() => setConfirm(null)}
      >
        <p>
          Tài khoản <span className="break-all text-menu-text">{CURRENT_USER.id}</span>, toàn bộ hội thoại sẽ bị xóa
          vĩnh viễn. Không thể hoàn tác.
        </p>
        <p>Bản thử nghiệm chưa nối máy chủ: tài khoản không bị xóa thật, bạn chỉ được đăng xuất.</p>
      </ConfirmDialog>
      <ConfirmDialog
        target={confirm === "clear-history" ? confirm : null}
        title="Xóa tất cả hội thoại?"
        confirmLabel="Xóa tất cả"
        onConfirm={finish}
        onDone={() => setConfirm(null)}
      >
        <p>{conversations.length} hội thoại và toàn bộ tin nhắn trong đó sẽ bị xóa. Không thể hoàn tác.</p>
      </ConfirmDialog>
    </>
  );
}

function VersionNote({ className = "" }) {
  return <p className={`m-0 ${TYPE.secondary} ${className}`}>Phiên bản {version}</p>;
}

// ---- Máy tính: cột mục bên trái, nội dung bên phải ----
function DesktopSettings({ page, onOpen, shared }) {
  const [settings] = useSettings();
  const { label, Component } = PAGES[page];
  const item = (id, icon) => (
    <li key={id}>
      <button
        type="button"
        aria-current={page === id ? "page" : undefined}
        onClick={() => onOpen(id)}
        className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-body text-settings-text transition-colors duration-(--duration-hover) hover:bg-settings-nav-bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring aria-[current=page]:bg-settings-nav-bg-selected aria-[current=page]:font-medium [&_svg]:size-[18px] [&_svg]:text-settings-icon"
      >
        {icon}
        <span className="min-w-0 flex-1 truncate">{PAGES[id].label}</span>
      </button>
    </li>
  );

  return (
    <>
      <nav aria-label="Mục cài đặt" className="flex min-h-0 flex-col border-r border-settings-divider bg-settings-bg">
        <h1 className={`m-0 px-5 pt-5 pb-3 ${TYPE.title}`}>Cài đặt</h1>
        <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-3">
          <ul className="m-0 list-none p-0">{item("account", <Avatar name={settings.displayName} size={20} />)}</ul>
          <ul className="m-0 mt-2 list-none border-t border-settings-divider p-0 pt-2">
            {NAV_ITEMS.map((id) => {
              const Icon = PAGES[id].Icon;
              return item(id, <Icon />);
            })}
          </ul>
        </div>
        <div className="border-t border-settings-divider p-2.5">
          <button
            type="button"
            onClick={() => shared.onConfirm("logout")}
            className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-body text-settings-danger transition-colors duration-(--duration-hover) hover:bg-settings-nav-bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring [&_svg]:size-[18px]"
          >
            <SignOutIcon />
            Đăng xuất
          </button>
          <VersionNote className="px-2.5 pt-2" />
        </div>
      </nav>

      <section aria-labelledby="settings-page-title" className="flex min-h-0 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-settings-divider pr-3 pl-8">
          <h2 id="settings-page-title" className={`m-0 min-w-0 flex-1 truncate ${TYPE.title}`}>
            {label}
          </h2>
          <form method="dialog">
            <IconButton
              label="Đóng cài đặt"
              type="submit"
              className="focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <CloseIcon />
            </IconButton>
          </form>
        </header>
        {/* key: đổi mục thì cuộn về đầu và đặt lại ô nhập đang gõ dở */}
        <div key={page} className="min-h-0 flex-1 overflow-y-auto px-8 pt-6 pb-10">
          <div className="max-w-2xl">
            <Component {...shared} />
          </div>
        </div>
      </section>
    </>
  );
}

// ---- Điện thoại: danh sách nhóm như app native; mục con trượt vào từ phải ----
const SCHEME_ICONS = { system: ThemeSystemIcon, light: ThemeLightIcon, dark: ThemeDarkIcon };

const roundButton =
  "grid size-10 shrink-0 place-items-center rounded-full bg-settings-close-bg text-settings-text shadow-composer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring [&_svg]:size-5";

function MobileSettings({ page, onOpen, onBack, shared }) {
  const [settings] = useSettings();
  const [scheme, chooseScheme] = useColorScheme();
  const sub = page && PAGES[page];
  const hintArgs = { settings, scheme, conversations: shared.conversations };
  const header = "relative flex shrink-0 items-center justify-center px-14 pt-[var(--safe-top)]";
  const headerHeight = { height: "calc(3.75rem + var(--safe-top))" };

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <motion.div
        className="absolute inset-0 flex flex-col"
        initial={false}
        animate={{ x: page ? "-25%" : 0 }}
        transition={spring.drawer}
        inert={Boolean(page)}
      >
        <header className={header} style={headerHeight}>
          <h1 className={`m-0 truncate ${TYPE.title}`}>Cài đặt</h1>
          <form method="dialog" className="absolute right-4 bottom-2.5">
            <button type="submit" aria-label="Đóng cài đặt" className={roundButton}>
              <CloseIcon />
            </button>
          </form>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-[calc(2rem+var(--safe-bottom))]">
          <div className="mx-auto flex max-w-lg flex-col gap-6">
            {/* Thẻ hồ sơ: vào mục Tài khoản */}
            <button
              type="button"
              data-settings-page="account"
              onClick={() => onOpen("account")}
              className="flex w-full items-center gap-4 rounded-2xl bg-settings-group-bg px-4 py-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring active:bg-settings-row-bg-hover"
            >
              <Avatar name={settings.displayName} size={56} />
              <span className="min-w-0 flex-1">
                <span className="block text-body-lead font-semibold wrap-anywhere">{settings.displayName}</span>
                <span className={`mt-0.5 block truncate ${TYPE.secondary}`}>{CURRENT_USER.id}</span>
              </span>
              <ChevronRightIcon aria-hidden="true" className="-mr-1 size-5 text-settings-icon" />
            </button>

            <Group>
              {NAV_ITEMS.map((id) => {
                const { label, Icon, hint } = PAGES[id];
                // Giao diện: chọn ngay trong menu tại dòng (kiểu Gemini). Máy tính vẫn có trang với hình xem trước.
                if (id === "appearance") {
                  return (
                    <MenuRow
                      key={id}
                      icon={<Icon />}
                      label={label}
                      value={hint(hintArgs)}
                      groupLabel={label}
                      items={SCHEMES.map(([key, text]) => ({
                        key,
                        label: text,
                        Icon: SCHEME_ICONS[key],
                        role: "menuitemradio",
                        checked: scheme === key,
                        onSelect: () => chooseScheme(key),
                      }))}
                    />
                  );
                }
                return (
                  <LinkRow
                    key={id}
                    data-settings-page={id}
                    icon={<Icon />}
                    label={label}
                    value={hint?.(hintArgs)}
                    onClick={() => onOpen(id)}
                  />
                );
              })}
            </Group>

            <Group>
              <LinkRow
                danger
                chevron={false}
                icon={<SignOutIcon />}
                label="Đăng xuất thiết bị này"
                onClick={() => shared.onConfirm("logout")}
              />
              <LinkRow
                danger
                chevron={false}
                icon={<DeleteIcon />}
                label="Xóa tài khoản"
                onClick={() => shared.onConfirm("delete-account")}
              />
            </Group>

            <VersionNote className="text-center" />
          </div>
        </div>
      </motion.div>

      <AnimatePresence initial={false}>
        {sub && (
          <motion.div
            key={page}
            className="absolute inset-0 flex flex-col bg-settings-bg shadow-drawer"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={spring.drawer}
          >
            <header className={header} style={headerHeight}>
              <button
                type="button"
                data-settings-back
                onClick={onBack}
                aria-label="Quay lại Cài đặt"
                className={`${roundButton} absolute bottom-2.5 left-4`}
              >
                <BackIcon platform="ios" />
              </button>
              <h2 className={`m-0 truncate ${TYPE.title}`}>{sub.label}</h2>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-[calc(2rem+var(--safe-bottom))]">
              <div className="mx-auto max-w-lg">
                <sub.Component {...shared} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
