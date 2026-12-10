import { useState } from "react";
import { version } from "@/../package.json";
import { LOGIN_ASSETS } from "@/data/assets.js";
import { CURRENT_USER } from "@/data/mock.js";
import { deviceId, deviceName, supportsNotification } from "@/lib/device.js";
import { downloadText } from "@/lib/download.js";
import useColorScheme, { SCHEMES } from "@/hooks/useColorScheme.js";
import useSettings from "@/hooks/useSettings.js";
import { CheckIcon, DownloadIcon } from "@/icons/index.jsx";
import { Avatar } from "@/components/ui/Avatar.jsx";
import { CopyButton, Group, Row, SegmentedRow, SwitchRow, TextRow, ThemePreview, smallButton } from "./controls.jsx";
import { TYPE } from "./type.js";

const ANSWER_LENGTHS = [
  ["short", "Ngắn gọn"],
  ["balanced", "Vừa đủ"],
  ["detailed", "Chi tiết"],
];

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const SEND_SHORTCUT = isMac ? "⌘ + Enter" : "Ctrl + Enter";

function Stack({ children }) {
  return <div className="flex flex-col gap-6 md:gap-8">{children}</div>;
}

// ---- Tài khoản ----
export function AccountPage({ isMobile, onConfirm }) {
  const [settings, set] = useSettings();
  return (
    <Stack>
      <div className="flex items-center gap-4 px-4 md:px-0">
        <Avatar name={settings.displayName} size={64} />
        <div className="min-w-0 flex-1">
          <p className="m-0 text-body-lead font-semibold wrap-anywhere">{settings.displayName}</p>
          <p className={`m-0 mt-0.5 truncate ${TYPE.secondary}`}>{CURRENT_USER.id}</p>
        </div>
      </div>
      <Group title="Hồ sơ">
        <TextRow
          label="Tên hiển thị"
          description="Hiện ở cuối danh sách hội thoại và với người khác trên máy chủ."
          value={settings.displayName}
          onSave={(displayName) => set({ displayName })}
          maxLength={64}
        />
        <Row label="Mã người dùng" description={CURRENT_USER.id}>
          <CopyButton text={CURRENT_USER.id} label="mã người dùng" />
        </Row>
        <Row label="Máy chủ" description={CURRENT_USER.server} />
      </Group>
      {/* Điện thoại: Xóa tài khoản nằm ở màn gốc như app native */}
      {!isMobile && (
        <Group title="Xóa tài khoản">
          <Row
            label="Xóa vĩnh viễn tài khoản"
            description="Tài khoản và toàn bộ hội thoại sẽ bị xóa khỏi máy chủ. Không thể hoàn tác."
          >
            <button
              type="button"
              onClick={() => onConfirm("delete-account")}
              className={`${smallButton} text-settings-danger`}
            >
              Xóa tài khoản…
            </button>
          </Row>
        </Group>
      )}
    </Stack>
  );
}

// ---- Giao diện ----
export function AppearancePage() {
  const [pref, choose] = useColorScheme();
  return (
    <Stack>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className={`mb-2 px-4 md:px-0 ${TYPE.group}`}>Chủ đề</legend>
        <div className="grid grid-cols-3 gap-3 rounded-2xl bg-settings-group-bg p-3 md:max-w-xl md:gap-4 md:bg-transparent md:p-0">
          {SCHEMES.map(([value, label]) => (
            <label key={value} className="flex min-w-0 cursor-pointer flex-col gap-2">
              <input
                type="radio"
                name="settings-scheme"
                value={value}
                checked={pref === value}
                onChange={() => choose(value)}
                className="peer sr-only"
              />
              <span className="block aspect-[4/3] overflow-hidden rounded-xl border-2 border-settings-choice-border transition-colors duration-(--duration-hover) peer-checked:border-settings-choice-border-selected peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus-ring">
                <ThemePreview scheme={value} />
              </span>
              <span className="flex items-center justify-center gap-1 text-body text-settings-text-muted peer-checked:font-medium peer-checked:text-settings-text md:justify-start [&_svg]:size-4">
                {pref === value && <CheckIcon />}
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </Stack>
  );
}

// ---- Cá nhân hóa ----
export function PersonalizationPage() {
  const [settings, set] = useSettings();
  return (
    <Stack>
      <Group title="Cách GeoAgent trò chuyện với bạn">
        <SegmentedRow
          label="Độ dài câu trả lời"
          options={ANSWER_LENGTHS}
          value={settings.answerLength}
          onChange={(answerLength) => set({ answerLength })}
        />
        <TextRow
          label="Hướng dẫn riêng"
          description="GeoAgent đọc phần này trước mỗi câu trả lời."
          placeholder="Ví dụ: Tôi là kế toán doanh nghiệp nhỏ. Khi trả lời, dẫn số hiệu văn bản pháp luật."
          value={settings.instructions}
          onSave={(instructions) => set({ instructions })}
          maxLength={1000}
          multiline
        />
      </Group>
      <Group title="Ghi nhớ">
        <SwitchRow
          label="Ghi nhớ giữa các hội thoại"
          description="Dùng thông tin bạn đã nói ở hội thoại trước để trả lời sát hơn. Trò chuyện tạm thời không được ghi nhớ."
          checked={settings.memory}
          onChange={(memory) => set({ memory })}
        />
      </Group>
    </Stack>
  );
}

// ---- Thông báo ----

export function NotificationsPage() {
  const [settings, set] = useSettings();
  // Quyền của trình duyệt quyết định công tắc chính: đã chặn thì không bật được từ trang
  const [permission, setPermission] = useState(() => (supportsNotification ? Notification.permission : "unsupported"));
  const on = settings.notify && permission === "granted";

  const toggle = async (checked) => {
    if (!checked) return set({ notify: false });
    let result = permission;
    if (result === "default") {
      result = await Notification.requestPermission();
      setPermission(result);
    }
    if (result === "granted") set({ notify: true });
  };

  let note = null;
  if (permission === "unsupported") {
    note = "Trình duyệt này không hỗ trợ thông báo. Trên iPhone, thêm GeoAgent vào Màn hình chính rồi mở từ đó.";
  } else if (permission === "denied") {
    note = "Trình duyệt đang chặn thông báo của trang này. Bấm biểu tượng cạnh địa chỉ trang để cho phép lại.";
  }

  return (
    <Stack>
      <Group>
        <SwitchRow
          label="Thông báo trên trình duyệt"
          description={note ?? (permission === "default" ? "Trình duyệt sẽ hỏi bạn cho phép khi bật." : undefined)}
          checked={on}
          disabled={permission === "unsupported" || permission === "denied"}
          onChange={toggle}
        />
      </Group>
      <Group title="Báo khi">
        <SwitchRow
          label="GeoAgent trả lời xong"
          description="Chỉ khi bạn đang ở tab hoặc ứng dụng khác."
          checked={on && settings.notifyOnReply}
          disabled={!on}
          onChange={(notifyOnReply) => set({ notifyOnReply })}
        />
        <SwitchRow
          label="Phát âm báo"
          checked={on && settings.notifySound}
          disabled={!on}
          onChange={(notifySound) => set({ notifySound })}
        />
      </Group>
    </Stack>
  );
}

// ---- Lịch sử hội thoại ----
export function HistoryPage({ conversations, onConfirm }) {
  const count = conversations.length;
  const exportAll = () => {
    const day = new Date().toISOString().slice(0, 10);
    const data = { app: "GeoAgent", exportedAt: new Date().toISOString(), user: CURRENT_USER.id, conversations };
    downloadText(`geoagent-hoi-thoai-${day}.json`, JSON.stringify(data, null, 2), "application/json");
  };
  return (
    <Stack>
      <Group>
        <Row
          label="Hội thoại đã lưu"
          description={count ? `${count} hội thoại trên trình duyệt này.` : "Chưa có hội thoại nào."}
        />
        <Row label="Xuất hội thoại" description="Tải toàn bộ hội thoại về máy dạng tệp JSON.">
          <button type="button" onClick={exportAll} disabled={!count} className={smallButton}>
            <DownloadIcon />
            Tải xuống
          </button>
        </Row>
        <Row label="Xóa tất cả hội thoại" description="Xóa khỏi danh sách trên trình duyệt này. Không thể hoàn tác.">
          <button
            type="button"
            onClick={() => onConfirm("clear-history")}
            disabled={!count}
            className={`${smallButton} text-settings-danger`}
          >
            Xóa tất cả…
          </button>
        </Row>
      </Group>
    </Stack>
  );
}

// ---- Cài đặt nâng cao ----
export function AdvancedPage() {
  const [settings, set] = useSettings();
  return (
    <Stack>
      <Group title="Soạn tin">
        <SwitchRow
          label="Gửi tin bằng Enter"
          description={
            settings.enterToSend ? "Shift + Enter để xuống dòng." : `Enter để xuống dòng, ${SEND_SHORTCUT} để gửi.`
          }
          checked={settings.enterToSend}
          onChange={(enterToSend) => set({ enterToSend })}
        />
      </Group>
      <Group title="Quyền riêng tư">
        <SwitchRow
          label="Chia sẻ trạng thái trực tuyến"
          description="Người khác trên máy chủ thấy khi bạn đang hoạt động."
          checked={settings.presence}
          onChange={(presence) => set({ presence })}
        />
      </Group>
    </Stack>
  );
}

// ---- Giới thiệu ----
export function AboutPage() {
  return (
    <Stack>
      <div className="flex items-center gap-4 px-4 md:px-0">
        <img src={LOGIN_ASSETS.logo} alt="" width="512" height="512" className="size-14 shrink-0" />
        <p className="m-0 font-heading text-heading-brand">GeoAgent</p>
      </div>
      <Group>
        <Row label="Phiên bản" description={version} />
        <Row label="Trình duyệt" description={deviceName()} />
        <Row label="Mã thiết bị" description={deviceId()}>
          <CopyButton text={deviceId()} label="mã thiết bị" />
        </Row>
      </Group>
    </Stack>
  );
}
