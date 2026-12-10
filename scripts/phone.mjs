// Giả lập điện thoại trong cửa sổ Chrome riêng. Chạy kèm máy chủ dev (npm run dev).
//
// npm run phone
//   Mở trang nhiều máy (phones/index.html): 4 khung điện thoại cạnh nhau, có giả lập chạm (pointer: coarse,
//   hover: none) cho cả các khung.
// npm run phone -- --device iphone | android | small
//   Một máy chiếm cả cửa sổ: thêm mật độ điểm ảnh và user agent của máy đó (giống chế độ thiết bị của DevTools).
// --origin http://localhost:5173  đổi địa chỉ máy chủ dev.
//
// Cửa sổ dùng hồ sơ Chrome riêng (thư mục tạm), không đụng hồ sơ thường ngày. Đóng cửa sổ là script dừng.
// Không giả lập được: bàn phím ảo, vùng tai thỏ (safe-area), thanh địa chỉ co giãn. Thử những phần đó trên máy thật.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const DEVICES = {
  iphone: {
    name: "iPhone 14",
    width: 390,
    height: 844,
    dpr: 3,
    platform: "iPhone",
    ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  },
  android: {
    name: "Pixel 7",
    width: 412,
    height: 915,
    dpr: 2.625,
    platform: "Linux armv8l",
    ua: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  },
  small: {
    name: "Điện thoại nhỏ 375",
    width: 375,
    height: 667,
    dpr: 2,
    platform: "iPhone",
    ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  },
};

const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 || argv[i + 1] === undefined ? def : argv[i + 1];
};
const origin = opt("origin", "http://localhost:5173").replace(/\/$/, "");
const deviceKey = opt("device", null);
const device = deviceKey && DEVICES[deviceKey];
const url = device ? `${origin}/` : `${origin}/phones/`;
if (deviceKey && !device) {
  console.error(`Thiết bị không có. Chọn: ${Object.keys(DEVICES).join(", ")}`);
  process.exit(1);
}

const CHROME = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => p && fs.existsSync(p));
if (!CHROME) {
  console.error("Không tìm thấy Chrome/Edge. Đặt biến CHROME_PATH.");
  process.exit(1);
}

const port = 9400 + Math.floor(Math.random() * 400);
const profile = path.join(os.tmpdir(), "geoagent-phone-profile");
const chrome = spawn(
  CHROME,
  [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--no-default-browser-check",
    ...(device ? [`--window-size=${device.width + 16},${device.height + 48}`] : ["--start-maximized"]),
    `--app=${url}`,
  ],
  { stdio: "ignore" },
);
chrome.on("exit", () => process.exit(0));

// Chờ Chrome mở cổng gỡ lỗi và có trang
let page;
for (let i = 0; i < 50 && !page; i++) {
  await new Promise((r) => setTimeout(r, 200));
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    page = list.find((t) => t.type === "page");
  } catch {
    // chưa sẵn sàng
  }
}
if (!page) {
  console.error("Không kết nối được Chrome.");
  chrome.kill();
  process.exit(1);
}

const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const myId = ++id;
    const onMessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.id !== myId) return;
      ws.removeEventListener("message", onMessage);
      if (msg.error) console.error(method, msg.error.message);
      resolve(msg.result);
    };
    ws.addEventListener("message", onMessage);
    ws.send(JSON.stringify({ id: myId, method, params }));
  });
await new Promise((r) => ws.addEventListener("open", r, { once: true }));

if (device) {
  await send("Emulation.setDeviceMetricsOverride", {
    width: device.width,
    height: device.height,
    deviceScaleFactor: device.dpr,
    mobile: true,
    screenOrientation: { type: "portraitPrimary", angle: 0 },
  });
  await send("Emulation.setUserAgentOverride", { userAgent: device.ua, platform: device.platform });
}
await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
await send("Emulation.setEmitTouchEventsForMouse", { enabled: true, configuration: "mobile" });
await send("Page.reload", { ignoreCache: true });

console.log(
  device
    ? `Đang giả lập ${device.name} (${device.width}×${device.height}, DPR ${device.dpr}) tại ${url}`
    : `Đang mở trang nhiều máy tại ${url}`,
);
console.log("Đóng cửa sổ để dừng. Ctrl+R tải lại vẫn giữ giả lập.");
ws.addEventListener("close", () => {
  chrome.kill();
  process.exit(0);
});
