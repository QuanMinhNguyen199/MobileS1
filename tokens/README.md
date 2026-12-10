# Design token GeoAgent

Một nguồn token cho cả Figma và code. Tên trong Figma, tên biến CSS và class Tailwind khớp nhau,
nên khi code chỉ cần đọc tên token trong Figma (Inspect / Code syntax) rồi dùng class tương ứng.

## Các file

| File                          | Vai trò                                 | Sửa tay?                |
| ----------------------------- | --------------------------------------- | ----------------------- |
| `tokens/geoagent.tokens.json` | Nguồn gốc, chuẩn W3C DTCG               | Có (hoặc xuất từ Figma) |
| `scripts/build-tokens.mjs`    | Sinh CSS từ JSON                        | Khi đổi cách sinh       |
| `src/tokens.css`              | Biến CSS + theme Tailwind, sinh tự động | **Không**               |

## Xem token

Trang **Token** trên site thư viện (`/geoagent-icons/tokens.html`, cạnh trang Icon) hiển thị dạng bảng Variables:
Global (màu gốc), Alias (tham chiếu Light / Dark), Component (bộ phận → alias, kèm màu Light / Dark cuối cùng), kiểu chữ, bo góc và đổ bóng. Có tìm kiếm và sao chép tên, giá trị hoặc class. Trang được sinh từ file JSON này bởi
`npm run icons:export` (bước deploy đã chạy lệnh này), nên luôn khớp token hiện tại.

Muốn xem file khác (bản vừa xuất từ Figma, token của dự án khác): kéo thả file `.json` vào trang hoặc bấm
**Chọn file…**. File chỉ đọc trên máy, không tải lên. File có `global` + `alias` (+ `component`; file cũ: `primitive` + `semantic`) hiển thị như trang gốc;
file DTCG khác được nhóm theo `$type` (màu, kiểu chữ, đổ bóng, còn lại). Tham chiếu hỏng được liệt kê ở đầu trang.
Phần hiển thị dùng chung `scripts/token-view.mjs` với bước build, nên hai bên luôn giống nhau.

Rê chuột (hoặc Tab) vào một dòng bất kỳ để hiện nút **tải JSON riêng token đó** (`motion-animation-typing.tokens.json`…). File giữ đường dẫn
nhóm như file gốc và kèm các token nó tham chiếu (vd. `typing` kèm `duration.blink`, `easing.pulse`; màu component kèm alias và màu gốc sáng/tối),
nên mở riêng vẫn đọc được. Đang xem file thả vào thì tải từ file đó.

Tên hiển thị trên bảng: `red/50` thành `red_50`, `base/white` thành `white`, màu vai trò `surface/surface`
thành `alias_surface`. Đây là quy ước trình bày; đường dẫn trong JSON, tên Figma và biến CSS không đổi.
Cột **Dùng trong code** sao chép tên thật đang dùng (`bg-surface`, `var(--surface)`). File JSON tải xuống
giữ nguyên cấu trúc nguồn. CSS của bảng nằm ở `scripts/token-page.css`, được sao chép khi export.

## Ba tầng màu

| Tầng          | Ví dụ                                                          | Trỏ về                | Ai dùng        |
| ------------- | -------------------------------------------------------------- | --------------------- | -------------- |
| **Global**    | `red/700` → `--red-700: #a3141a`                               | mã màu                | chỉ Alias      |
| **Alias**     | `brand/brand` → `--brand: var(--red-700)` (tối: `--ember-600`) | Global, có Light/Dark | Component      |
| **Component** | `button-primary/bg` → `--button-primary-bg: var(--brand)`      | Alias                 | code component |

- Code component dùng **class Component**: `bg-button-primary-bg`, `text-composer-send-icon`, `border-search-border`…
  Không dùng thẳng Alias (`bg-brand`) hay Global trong component; class Alias vẫn còn ở vài file chưa chuyển
  (`MobileWebPane.jsx`, `DesktopSidebar.jsx`, `Root.jsx`).
- Đổi màu cho dự án khác: sửa Global (ví dụ `red/700` là màu thương hiệu).
- Đổi màu riêng một bộ phận (ví dụ nút gửi khác nút chính): trỏ token Component đó sang alias khác.
- Thêm bộ phận mới: thêm token vào `component` trong JSON, trỏ về alias có sẵn, rồi `npm run tokens`.

## Giao diện tối

Mỗi màu vai trò có thêm bản tối ở `$extensions.geoagent.dark`, cũng trỏ về một màu gốc
(họ `night/*` cho nền và chữ, `ember/*` cho đỏ, thêm vài bậc của `gold`, `teal`, `violet`, `blue`).
Class không đổi: `bg-brand` tự là đỏ sáng hơn khi tối. Component không cần `dark:`.

- `src/tokens.css` dùng `light-dark()`; trình duyệt cũ dùng `prefers-color-scheme` khi chọn Theo hệ thống.
  Lựa chọn Sáng/Tối thủ công ghi đè token trực tiếp để vẫn hoạt động khi chưa hỗ trợ `light-dark()`.
- Mặc định theo máy. Người dùng chọn Sáng / Tối / Theo hệ thống trong **Cài đặt › Giao diện** (nút ở dòng tên người dùng,
  cuối sidebar). Lựa chọn lưu ở `localStorage` (`color-scheme`) và ghi vào `<meta name="color-scheme">`
  (`src/hooks/useColorScheme.js`; đoạn script trong `index.html` áp trước khi vẽ để không lóe sai màu).
- Hộp Cài đặt và các tab khác đọc chung trạng thái đang áp dụng; đổi ở đâu thì ô chọn ở nơi khác cũng cập nhật.
- Cần một vùng luôn sáng hoặc luôn tối bất kể lựa chọn của trang (hình xem trước trong Cài đặt › Giao diện): đặt class
  `scheme-light` / `scheme-dark` lên vùng đó. Class sinh từ token, khai báo lại alias và component cho vùng.
- Thêm màu vai trò mới: khai báo cả bản sáng và bản tối, rồi kiểm tra tương phản ở cả hai.
- Ảnh đơn sắc màu đen (logo) cần class `invert-on-dark`.
- Figma: plugin thêm mode **Dark** cho bộ GeoAgent / Alias và các màn điện thoại xem trước ở giao diện tối.
  Nếu gói Figma không cho thêm mode, báo cáo của plugin ghi rõ; bản tối vẫn có trong code và tokens.json xuất ra.
- `npm run tokens` cũng ghi bảng token vào `figma-plugin/code.js` (giữa hai dấu `<token-data>`), nên plugin luôn khớp file này.

## Bảng tra nhanh

| Figma                                                                                                     | Code                                                                                               |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Biến Component `button-primary/bg`, `composer/send-icon`…                                                 | `bg-button-primary-bg`, `text-composer-send-icon` (thay `/` bằng `-`)                              |
| Biến Alias `brand/brand`, `text/ink-2`… (khi chưa có token Component)                                     | `bg-brand`, `text-ink-2` (tên sau dấu `/`)                                                         |
| Biến `font/family/body`, `font/family/heading`                                                            | `var(--font-family-body)`, `font-heading` (họ font)                                                |
| Biến `font/size/15`, `font/weight/semibold`…                                                              | `var(--font-size-15)`, `var(--font-weight-semibold)` (thường dùng qua `text-*`)                    |
| Kiểu chữ `Body/Message`, `Body/Bubble`, `Body/Input`                                                      | `text-body-message`, `text-body-bubble`, `text-body-input`                                         |
| `Display/Welcome title`, `Heading/Chat title`, `Heading/Message heading`                                  | `text-display-welcome-title`, `text-heading-chat-title`, `text-heading-message-heading`            |
| `Heading/Brand`, `Label/Button`, `Body/Small`                                                             | `font-heading text-heading-brand`, `text-label-button`, `text-body-small`                          |
| `Body/Default`, `Body/Lead`, `Caption/Default`                                                            | `text-body`, `text-body-lead`, `text-caption`                                                      |
| `Label/Small`, `Caption/Table head`                                                                       | `text-label-small`, `text-caption-table-head` (đã gồm độ đậm 500)                                  |
| `Label/List title`, `Label/List title unread`                                                             | `text-label-list-title`; chưa đọc: `text-label-list-title font-unread` (650, Figma 600)            |
| `Settings/Label`, `Settings/Secondary`, `Settings/Group` (+ bản `… desktop`, và `Settings/Value desktop`) | `text-settings-label md:text-settings-label-desktop`…, gom sẵn ở `src/components/settings/type.js` |
| Biến `font/weight/regular`, `medium`, `semibold`, `bold`                                                  | `font-regular`, `font-medium`, `font-semibold`, `font-bold`                                        |
| Bo góc `radius/bubble`, `radius/bubble-tip`, `radius/composer`                                            | `rounded-bubble`, `rounded-br-bubble-tip`, `rounded-composer`                                      |
| Đổ bóng `Shadow/Composer`, `Bot bubble`, `Floating button`, `Login card`, `Drawer`                        | `shadow-composer`, `shadow-bubble`, `shadow-float`, `shadow-card`, `shadow-drawer`                 |
| Màu bóng `shadow/soft`, `shadow/medium`, `shadow/strong`, `shadow/card` (biến Alias, scope Effect color)  | không dùng trực tiếp; nằm trong `shadow-*` qua `var(--shadow-color-*)`                             |

### Đổ bóng

Offset, blur, spread nằm trong Effect Style (Figma) và `shadow` trong JSON. Riêng màu bóng là biến Alias `shadow/*`
có bản sáng và bản tối (bóng tối dùng đen đậm hơn để còn thấy trên nền tối). Mỗi lớp bóng trong JSON trỏ màu về
alias, ví dụ `"color": "{alias.shadow.medium}"`, và sinh ra `--shadow-composer: 0 4px 16px var(--shadow-color-medium)`.
Biến `shadow/*` không sinh class màu (`bg-…`, `text-…`).

Trong Figma, lệnh plugin **Đồng bộ đổ bóng và kiểu chữ** tạo biến `shadow/*` (và màu gốc alpha còn thiếu), gắn màu vào từng
Effect Style, đổi màu bóng sang biến tối trong khung "GeoAgent DS · Dark" nếu có, rồi mở báo cáo kèm tokens.json.
Lệnh **Dựng design system** cũng chạy bước này.

### Kiểu chữ

Hai tầng, giống màu (Global → Alias):

| Tầng     | JSON                                                       | Figma                                                                                                            | CSS                                                                    |
| -------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Gốc      | `font.family.*`, `font.size.*`, `font.weight.*`            | biến `font/*` trong bộ **GeoAgent / Typography**                                                                 | `--font-family-body`, `--font-size-15`, `--font-weight-semibold`       |
| Kiểu chữ | `typography.body.message`: `"fontSize": "{font.size.15}"`… | Biến vai trò `Body/Message/size`, `Body/Message/weight` trỏ về `font/*`; Text Style `Body/Message` gắn vào chúng | `--text-body-message: var(--font-size-15)` → class `text-body-message` |

- Trong Figma, biến `font/size/*` và `font/weight/*` ẩn khỏi bộ chọn (như màu Global): chọn cỡ, độ đậm qua biến vai trò
  `<Text Style>/size`, `<Text Style>/weight` trong bộ GeoAgent / Typography. Họ font chưa có tầng vai trò.
- Lệnh **Cập nhật variables** viết lại bảng kiểu chữ trên trang tài liệu từ token (thông số, mô tả, class), thêm thẻ còn thiếu
  và xếp theo nhóm. Bảng được nhận diện theo nội dung: thẻ có tên style và dòng `Font Style · cỡ/line-height`.
- Tên kiểu chữ theo Text Style Figma `Nhóm/Vai trò` (nhóm: Display, Heading, Body, Label, Caption; Settings là thang chữ riêng của màn Cài đặt, mỗi vai trò có bản điện thoại và bản `desktop` dùng từ 768px):
  `Body/Message` → JSON `typography.body.message` → class `text-body-message`. Vai trò `Default` không vào tên class:
  `Body/Default` → `text-body`, `Caption/Default` → `text-caption`. Thêm kiểu chữ mới: đặt đúng nhóm, thêm tên vào
  `TEXT_STYLES` trong `figma-plugin/code.js` để lệnh xuất tokens.json giữ được nó.
- Line-height và letter-spacing nằm trong từng kiểu chữ, không thành biến: code dùng tỉ lệ (1.6, 1.375…), còn biến
  line-height của Figma chỉ nhận px nên sẽ ra số lẻ (20.625px).
- Đổi font cho dự án khác: sửa `font.family.*` (cả `$extensions.geoagent.stack` là chuỗi font dự phòng trong CSS).
- Thang chữ mặc định của Tailwind (`text-sm`, `text-xs`, `font-normal`, `leading-relaxed`…) đã bị tắt trong `src/tokens.css`:
  chỉ còn class sinh từ token. Cần cỡ hay độ đậm mới thì thêm vào `font.*` / `typography` rồi `npm run tokens`.
- Text Style chưa có trong token: plugin chỉ gắn họ font.
- Figma xếp biến theo thứ tự tạo. Lệnh plugin tự tạo lại biến `font/*` theo thứ tự file token khi bị lệch (size tăng dần,
  weight nhẹ → đậm) và chuyển liên kết Text Style sang biến mới. Nếu có lớp chữ gắn thẳng vào biến font, lệnh giữ nguyên và báo.
- Lệnh plugin ghi Text Style theo file token (cỡ, line-height, letter-spacing), rồi gắn biến. Sửa trong Figma thì
  xuất lại tokens.json như màu.

### Chuyển động

Nhóm `motion` trong JSON, giá trị lấy từ chuyển động đang có trong app:

| JSON                                                     | CSS / Tailwind                                               | JS (Motion, `@/lib/motion-tokens`)             |
| -------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------- |
| `motion.duration.hover` (`$type: duration`, `"150ms"`)   | `var(--duration-hover)`, class `duration-(--duration-hover)` | `duration.hover` (0.15, giây)                  |
| `motion.easing.emphasized` (`$type: cubicBezier`)        | `var(--ease-emphasized)`, class `ease-emphasized`            | `easing.emphasized` (`[0.2, 0, 0, 1]`)         |
| `motion.spring.drawer` (`$type: spring`, riêng GeoAgent) | không có (spring chỉ dùng qua Motion)                        | `spring.drawer` → `transition={spring.drawer}` |

- Hoạt ảnh lặp ở `motion.animation` (`$type: animation`, kiểu riêng): keyframes + tham chiếu thời lượng/easing + `stagger`.
  `motion.animation.typing` (ba chấm bot đang trả lời) sinh class `animate-typing` cùng `@keyframes typing`, và
  `--animate-typing-stagger` để lệch từng chấm: `animation-delay: calc(var(--animate-typing-stagger) * i)`.
- `npm run tokens` ghi thêm `src/lib/motion-tokens.js` (không sửa tay); `tokens:check` báo lỗi nếu file lệch JSON.
- Spring dùng `visualDuration` + `bounce` của Motion. DTCG chưa có kiểu spring nên `$type: "spring"` là kiểu riêng.
- Tailwind không có thang `duration-*` theo theme, nên viết `duration-(--duration-hover)`. Class `ease-in`, `ease-out` mặc định vẫn còn.
- Chưa đồng bộ sang Figma: plugin và trang xem token chưa đọc nhóm `motion`.

Mô tả của từng component trong Figma ghi sẵn cách gọi component React và class cần dùng.

## Đồng bộ từ Figma

1. Sửa token trong Figma (Variables → GeoAgent / Global, Alias hoặc Component; Text / Effect styles).
2. Chạy plugin **GeoAgent DS Builder** → cửa sổ báo cáo → **Tải tokens.json**.
3. Chép đè file vừa tải vào `tokens/geoagent.tokens.json`.
4. `npm run tokens` (ghi `src/tokens.css`). Xem lại diff, chạy app kiểm tra.

## Đồng bộ từ code sang Figma

1. Sửa `tokens/geoagent.tokens.json`, chạy `npm run tokens` (ghi luôn bảng token vào `figma-plugin/code.js`).
2. Trong Figma: Plugins → Development → **GeoAgent DS Builder** → **Cập nhật variables**.

Lệnh này chỉ cập nhật biến: Global, Alias (Light, và Dark nếu file có mode), Component, hai bộ `Alias Dark` / `Component Dark`,
màu bóng, biến `font/*` cùng Text Style. Biến đã bỏ khỏi file token sẽ bị xóa. Trang, component và khung bản tối không bị dựng lại,
nhưng vẫn đổi màu theo vì chúng gắn biến. Thêm component hay đổi bố cục thì vẫn chạy **Dựng design system**.

`npm run tokens:check` báo lỗi nếu `src/tokens.css` không khớp JSON (dùng được trong CI).
Script cũng từ chối Alias không trỏ về Global và Component không trỏ về Alias, để không ai gõ mã màu thẳng vào tầng trên.
