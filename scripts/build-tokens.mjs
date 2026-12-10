// Sinh src/tokens.css từ tokens/geoagent.tokens.json (chuẩn W3C DTCG).
// Chạy: npm run tokens  ·  Kiểm tra không ghi file: npm run tokens -- --check
//
// Luồng đồng bộ: sửa token trong Figma → plugin GeoAgent DS Builder → "Tải tokens.json"
// → chép đè tokens/geoagent.tokens.json → npm run tokens. Không sửa tay src/tokens.css.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(root, "tokens/geoagent.tokens.json");
const OUT = path.join(root, "src/tokens.css");
const OUT_JS = path.join(root, "src/lib/motion-tokens.js");
const SCOPE = ":root";

const T = JSON.parse(fs.readFileSync(SRC, "utf8"));
const errors = [];

// Duyệt cây token: trả về [đường dẫn, token] cho mọi nút có $value
// Tên class kiểu chữ theo đường dẫn: typography.body.message → text-body-message; vai trò "default" bỏ đi
// (typography.body.default → text-body). Tên Text Style Figma "Body/Message" cùng quy tắc.
const typeKey = (p) => p.slice(1).filter((x, i, a) => !(i === a.length - 1 && i > 0 && x === "default")).join("-");
const leaves = (node, prefix = []) =>
  Object.entries(node).flatMap(([k, v]) => (k.startsWith("$") || typeof v !== "object" ? [] : "$value" in v ? [[[...prefix, k], v]] : leaves(v, [...prefix, k])));
const lookup = (ref) => ref.split(".").reduce((o, k) => (o ? o[k] : undefined), T);
const cssName = (tok, fallback) => tok.$extensions?.geoagent?.css || fallback;

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const colorCss = (v, where) => {
  if (typeof v === "string") {
    if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
    errors.push(`${where}: màu không hợp lệ "${v}"`);
    return v;
  }
  const [r, g, b] = v.hex ? hexToRgb(v.hex) : v.components.map((c) => Math.round(c * 255));
  return v.alpha == null || v.alpha === 1 ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${+v.alpha.toFixed(3)})`;
};
const px = (d) => (d === "0px" ? "0" : d);

const lines = [];
const out = (s = "") => lines.push(s);
out("/* SINH TỰ ĐỘNG bởi scripts/build-tokens.mjs từ tokens/geoagent.tokens.json. Không sửa tay: sửa token rồi chạy `npm run tokens`. */");
out();

// ---- 3 tầng: global (mã màu) → alias (vai trò, sáng/tối) → component (bộ phận).
const prim = leaves(T.global, ["global"]);
const sem = leaves(T.alias, ["alias"]);
const comp = leaves(T.component || {}, ["component"]);
out(`${SCOPE} {`);
out("  /* Tầng 1 · Global: mã màu gốc. Đổi màu cho dự án khác: sửa ở đây (qua token JSON). */");
const primCss = new Map();
for (const [p, tok] of prim) {
  const name = cssName(tok, "--" + p.slice(1).join("-"));
  primCss.set(p.join("."), name);
  out(`  ${name}: ${colorCss(tok.$value, p.join("."))};`);
}
out();
out("  /* Tầng 2 · Alias: vai trò, luôn trỏ về global; có bản sáng và bản tối. */");
const semNames = [];
const shadowColorNames = new Set(); // alias shadow/*: chỉ dùng trong --shadow-*, không sinh class bg-/text-
const darkPairs = []; // [tên biến, primitive sáng, primitive tối]
const aliasOf = (value, where) => {
  const m = typeof value === "string" && value.match(/^\{(.+)\}$/);
  if (!m) { errors.push(`${where}: phải trỏ về {global...}, đang là ${JSON.stringify(value)}`); return null; }
  if (!primCss.has(m[1])) { errors.push(`${where}: không có global ${m[1]}`); return null; }
  return primCss.get(m[1]);
};
for (const [p, tok] of sem) {
  const name = cssName(tok, "--" + p.at(-1));
  const light = aliasOf(tok.$value, p.join("."));
  if (!light) continue;
  semNames.push(name);
  if (p[1] === "shadow") shadowColorNames.add(name);
  out(`  ${name}: var(${light});${tok.$description ? " /* " + tok.$description + " */" : ""}`);
  const darkRef = tok.$extensions?.geoagent?.dark;
  if (darkRef) { const dark = aliasOf(darkRef, p.join(".") + " (bản tối)"); if (dark && dark !== light) darkPairs.push([name, light, dark]); }
}
if (darkPairs.length) {
  out();
  out("  /* Giao diện tối. Trình duyệt cũ (chưa có light-dark()): theo cài đặt sáng/tối của máy. */");
  out("  @media (prefers-color-scheme: dark) {");
  for (const [name, , dark] of darkPairs) out(`    ${name}: var(${dark});`);
  out("  }");
  out("  /* Trình duyệt mới: light-dark() theo color-scheme của trang, nên lựa chọn Sáng/Tối trong Cài đặt của app có tác dụng. */");
  out("  @supports (color: light-dark(white, black)) {");
  for (const [name, light, dark] of darkPairs) out(`    ${name}: light-dark(var(${light}), var(${dark}));`);
  out("  }");
  out("  /* Lựa chọn thủ công luôn thắng màu theo hệ thống, kể cả khi chưa hỗ trợ light-dark(). */");
  for (const [scheme, index] of [["light", 1], ["dark", 2]]) {
    out(`  &:has(> head > meta[name="color-scheme"][content="${scheme}"]) {`);
    for (const pair of darkPairs) out(`    ${pair[0]}: var(${pair[index]});`);
    out("  }");
  }
}

// Tầng 3 · Component: bộ phận của component, trỏ về alias nên tự theo sáng/tối
const aliasCss = new Map(sem.map(([p, tok]) => [p.join("."), cssName(tok, "--" + p.at(-1))]));
const compNames = [];
const compDecls = []; // để khai báo lại trong .scheme-light / .scheme-dark
if (comp.length) { out(); out("  /* Tầng 3 · Component: bộ phận của từng component, trỏ về alias. Code component dùng tầng này. */"); }
for (const [p, tok] of comp) {
  const name = cssName(tok, "--" + p.slice(1).join("-"));
  const m = typeof tok.$value === "string" && tok.$value.match(/^\{(alias\..+)\}$/);
  if (!m || !aliasCss.has(m[1])) { errors.push(`${p.join(".")}: phải trỏ về một alias {alias...}, đang là ${JSON.stringify(tok.$value)}`); continue; }
  compNames.push(name);
  compDecls.push(`${name}: var(${aliasCss.get(m[1])});`);
  out(`  ${name}: var(${aliasCss.get(m[1])});${tok.$description ? " /* " + tok.$description + " */" : ""}`);
}
// Kiểu chữ tầng gốc: họ font, cỡ chữ, độ đậm. Kiểu chữ (--text-*) trỏ về đây.
const fontLeaves = leaves(T.font || {}, ["font"]);
const fontCss = new Map();
if (fontLeaves.length) { out(); out("  /* Kiểu chữ tầng gốc: họ font, cỡ chữ, độ đậm (biến font/* trong Figma). */"); }
for (const [p, tok] of fontLeaves) {
  const name = cssName(tok, "--font-" + p.slice(1).join("-"));
  const value = tok.$type === "fontFamily" ? tok.$extensions?.geoagent?.stack || JSON.stringify(tok.$value) : tok.$value;
  fontCss.set(p.join("."), { name, value: tok.$value });
  out(`  ${name}: ${value};${tok.$description ? " /* " + tok.$description + " */" : ""}`);
}
// Chuyển động · thời lượng: biến CSS (Tailwind không có namespace duration: dùng duration-(--duration-hover))
const durations = leaves(T.motion?.duration || {}, ["motion", "duration"]);
const easings = leaves(T.motion?.easing || {}, ["motion", "easing"]);
const springs = leaves(T.motion?.spring || {}, ["motion", "spring"]);
const animations = leaves(T.motion?.animation || {}, ["motion", "animation"]);
// Hoạt ảnh trỏ về thời lượng / easing: {motion.duration.blink} → [token, tên biến CSS]
const motionRef = (v, group, where) => {
  const m = typeof v === "string" && v.match(/^\{(motion\.(duration|easing)\..+)\}$/);
  if (!m) return [null, null];
  const tok = lookup(m[1]);
  if (!tok || m[2] !== group) { errors.push(`${where}: tham chiếu hỏng ${v}`); return [null, null]; }
  return [tok, cssName(tok, `--${group === "easing" ? "ease" : "duration"}-${m[1].split(".").at(-1)}`)];
};
// "150ms" | "0.15s" | DTCG mới { value, unit } → số ms
const ms = (v, where) => {
  const m = typeof v === "string" && v.match(/^(\d+(?:\.\d+)?)(ms|s)$/);
  if (m) return m[2] === "s" ? +m[1] * 1000 : +m[1];
  if (v && typeof v === "object" && typeof v.value === "number") return v.unit === "s" ? v.value * 1000 : v.value;
  errors.push(`${where}: thời lượng không hợp lệ ${JSON.stringify(v)}`);
  return 0;
};
if (durations.length) { out(); out("  /* Chuyển động · thời lượng. Easing là --ease-* (class ease-*); spring cho Motion ở src/lib/motion-tokens.js. */"); }
for (const [p, tok] of durations) out(`  ${cssName(tok, "--duration-" + p.at(-1))}: ${ms(tok.$value, p.join("."))}ms;${tok.$description ? " /* " + tok.$description + " */" : ""}`);
// Độ lệch giữa các phần tử của một hoạt ảnh (ba chấm): animation-delay: calc(var(--animate-typing-stagger) * i)
for (const [p, tok] of animations) if (tok.$value?.stagger) out(`  ${cssName(tok, "--animate-" + p.at(-1))}-stagger: ${ms(tok.$value.stagger, p.join(".") + ".stagger")}ms; /* Lệch giữa các phần tử của animate-${p.at(-1)} */`);
out("}");
out();

// ---- Vùng ép theo một chế độ, bất kể lựa chọn của trang: hình xem trước trong Cài đặt › Giao diện.
// Biến tầng Component đã được tính sẵn ở :root, nên phải khai báo lại trong vùng để trỏ về alias của vùng này.
if (darkPairs.length) {
  out("/* Ép một vùng theo chế độ sáng / tối, bất kể lựa chọn của trang (hình xem trước trong Cài đặt › Giao diện). */");
  out(":root .scheme-light,");
  out(":root .scheme-dark {");
  for (const decl of compDecls) out(`  ${decl}`);
  out("}");
  for (const [scheme, index] of [["light", 1], ["dark", 2]]) {
    out(`:root .scheme-${scheme} {`);
    out(`  color-scheme: ${scheme};`);
    for (const pair of darkPairs) out(`  ${pair[0]}: var(${pair[index]});`);
    out("}");
  }
  out();
}

// ---- Tailwind: class màu bg-*, text-*, border-* cho mọi biến alias và component
out("@theme inline {");
for (const name of [...semNames, ...compNames]) if (!shadowColorNames.has(name)) out(`  --color-${name.slice(2)}: var(${name});`);
out("}");
out();

// ---- Tailwind: họ font (font-body, font-heading) trỏ về biến gốc
const families = fontLeaves.filter(([p]) => p[1] === "family");
if (families.length) {
  out("@theme inline {");
  for (const [p, tok] of families) out(`  --font-${p.at(-1)}: var(${cssName(tok, "--font-" + p.slice(1).join("-"))});`);
  out("}");
  out();
}

// ---- Tailwind: bo góc, kiểu chữ, độ đậm, đổ bóng
out("@theme {");
for (const [p, tok] of leaves(T.radius, ["radius"])) out(`  --radius-${p.at(-1)}: ${tok.$value};${tok.$description ? " /* " + tok.$description + " */" : ""}`);
out();
// Giá trị trong kiểu chữ: tham chiếu {font...} → var(--font-...), kèm giá trị thật để so (vd. độ đậm 400)
const fontRef = (v, where) => {
  const m = typeof v === "string" && v.match(/^\{(font\..+)\}$/);
  if (!m) return { css: v, value: v };
  const hit = fontCss.get(m[1]);
  if (!hit) { errors.push(`${where}: không có ${m[1]}`); return { css: v, value: v }; }
  return { css: `var(${hit.name})`, value: hit.value };
};
// Bỏ thang chữ mặc định của Tailwind (text-sm, font-medium, leading-relaxed…): chỉ còn class sinh từ token
out("  --text-*: initial;");
out("  --font-weight-*: initial;");
out("  --leading-*: initial;");
out("  --tracking-*: initial;");
for (const [p, tok] of leaves(T.typography, ["typography"])) {
  const k = typeKey(p), v = tok.$value;
  const size = fontRef(v.fontSize, p.join(".")), weight = fontRef(v.fontWeight, p.join("."));
  fontRef(v.fontFamily, p.join(".")); // chỉ kiểm tra tham chiếu; họ font dùng qua class font-heading / font mặc định
  out(`  --text-${k}: ${size.css};${tok.$description ? " /* " + tok.$description + " */" : ""}`);
  out(`  --text-${k}--line-height: ${v.lineHeight};`);
  if (weight.value && weight.value !== 400) out(`  --text-${k}--font-weight: ${weight.css};`);
  if (v.letterSpacing) out(`  --text-${k}--letter-spacing: ${v.letterSpacing};`);
}
out();
// Class font-regular, font-medium… lấy từ font.weight (giá trị số, không var(): cùng tên biến với tầng gốc)
for (const [p, tok] of fontLeaves.filter(([p]) => p[1] === "weight")) out(`  --font-weight-${p.at(-1)}: ${tok.$value};`);
for (const [p, tok] of leaves(T.fontWeight || {}, ["fontWeight"])) out(`  --font-weight-${p.at(-1)}: ${tok.$value};`);
out();
// Màu bóng trỏ về alias shadow/* (có bản tối) → var(--shadow-color-*); mã màu trực tiếp vẫn nhận (file cũ).
const shadowColor = (c, where) => {
  const m = typeof c === "string" && c.match(/^\{(alias\..+)\}$/);
  if (!m) return colorCss(c, where);
  if (!aliasCss.has(m[1])) { errors.push(`${where}: không có alias ${m[1]}`); return "transparent"; }
  return `var(${aliasCss.get(m[1])})`;
};
// Easing → class ease-standard, ease-emphasized… (biến --ease-* cùng tên)
const bezier = (v, where) => {
  if (Array.isArray(v) && v.length === 4 && v.every((n) => typeof n === "number")) return v;
  errors.push(`${where}: cubicBezier phải là [x1, y1, x2, y2], đang là ${JSON.stringify(v)}`);
  return [0, 0, 1, 1];
};
for (const [p, tok] of easings) out(`  ${cssName(tok, "--ease-" + p.at(-1))}: cubic-bezier(${bezier(tok.$value, p.join(".")).join(", ")});${tok.$description ? " /* " + tok.$description + " */" : ""}`);
if (easings.length) out();
// Hoạt ảnh → class animate-typing; keyframes sinh cùng chỗ (Tailwind chỉ xuất keyframes khi class được dùng)
const kebab = (k) => k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
for (const [p, tok] of animations) {
  const v = tok.$value || {}, where = p.join("."), key = p.at(-1);
  const [, durCss] = motionRef(v.duration, "duration", where);
  const [, easeCss] = motionRef(v.timingFunction, "easing", where);
  const dur = durCss ? `var(${durCss})` : `${ms(v.duration, where + ".duration")}ms`;
  const ease = easeCss ? `var(${easeCss})` : Array.isArray(v.timingFunction) ? `cubic-bezier(${bezier(v.timingFunction, where).join(", ")})` : v.timingFunction || "ease";
  if (!v.keyframes || typeof v.keyframes !== "object") { errors.push(`${where}: thiếu keyframes`); continue; }
  out(`  ${cssName(tok, "--animate-" + key)}: ${key} ${dur} ${ease}${v.iterationCount ? " " + v.iterationCount : ""}${v.fillMode ? " " + v.fillMode : ""};${tok.$description ? " /* " + tok.$description + " */" : ""}`);
  out(`  @keyframes ${key} {`);
  for (const [sel, props] of Object.entries(v.keyframes)) out(`    ${sel} { ${Object.entries(props).map(([k, x]) => `${kebab(k)}: ${x};`).join(" ")} }`);
  out("  }");
}
if (animations.length) out();
for (const [p, tok] of leaves(T.shadow, ["shadow"])) {
  const layers = (Array.isArray(tok.$value) ? tok.$value : [tok.$value]).map((l) =>
    [px(l.offsetX), px(l.offsetY), px(l.blur), l.spread && l.spread !== "0px" ? l.spread : null, shadowColor(l.color, p.join("."))].filter(Boolean).join(" ")
  );
  out(`  --shadow-${p.at(-1)}: ${layers.join(", ")};`);
}
out("}");

// Alias trong token (vd. typography trỏ token khác) chưa dùng; báo nếu có tham chiếu hỏng
for (const [p, tok] of [...sem]) { const m = tok.$value.match?.(/^\{(.+)\}$/); if (m && !lookup(m[1])) errors.push(`${p.join(".")}: tham chiếu hỏng ${m[1]}`); }

// ---- JS cho Motion (motion/react): giây, mảng bezier, spring. Cùng giá trị với biến CSS.
const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const sec = (n) => +(n / 1000).toFixed(3);
const note = (tok) => (tok.$description ? " // " + tok.$description : "");
const springRows = springs.map(([p, tok]) => {
  const v = tok.$value || {};
  if (typeof v.bounce !== "number" || v.bounce < 0 || v.bounce > 1) errors.push(`${p.join(".")}: bounce phải là số 0–1`);
  return `  ${camel(p.at(-1))}: { type: "spring", visualDuration: ${sec(ms(v.visualDuration, p.join(".")))}, bounce: ${v.bounce} },${note(tok)}`;
});
const js = T.motion
  ? [
      "// SINH TỰ ĐỘNG bởi scripts/build-tokens.mjs từ tokens/geoagent.tokens.json (nhóm motion). Không sửa tay: sửa token rồi chạy `npm run tokens`.",
      "// Đơn vị giây như Motion. Trong CSS dùng var(--duration-*) và class ease-*.",
      "",
      "/** Thời lượng (giây) */",
      "export const duration = {",
      ...durations.map(([p, tok]) => `  ${camel(p.at(-1))}: ${sec(ms(tok.$value, p.join(".")))},${note(tok)}`),
      "};",
      "",
      "/** Easing cubic-bezier, dùng làm `ease` của Motion */",
      "export const easing = {",
      ...easings.map(([p, tok]) => `  ${camel(p.at(-1))}: [${bezier(tok.$value, p.join(".")).join(", ")}],${note(tok)}`),
      "};",
      "",
      "/** Spring, dùng thẳng làm `transition` của Motion */",
      "export const spring = {",
      ...springRows,
      "};",
      "",
      "/** Hoạt ảnh lặp (CSS dùng class animate-*); stagger là độ lệch giữa các phần tử, giây */",
      "export const animation = {",
      ...animations.map(([p, tok]) => {
        const v = tok.$value || {}, where = p.join(".");
        const [durTok] = motionRef(v.duration, "duration", where), [easeTok] = motionRef(v.timingFunction, "easing", where);
        const d = sec(ms(durTok ? durTok.$value : v.duration, where + ".duration"));
        const e = bezier(easeTok ? easeTok.$value : v.timingFunction, where + ".timingFunction");
        return `  ${camel(p.at(-1))}: { duration: ${d}, ease: [${e.join(", ")}], stagger: ${v.stagger ? sec(ms(v.stagger, where)) : 0} },${note(tok)}`;
      }),
      "};",
      "",
    ].join("\n")
  : null;

if (errors.length) {
  console.error("Token lỗi:\n- " + errors.join("\n- "));
  process.exit(1);
}
const css = lines.join("\n") + "\n";

// ---- Bảng token cho plugin Figma (figma-plugin/code.js, giữa hai dấu <token-data>):
// plugin tạo màu gốc, màu vai trò và mode Dark từ bảng này, nên Figma luôn khớp file token.
const PLUGIN = path.join(root, "figma-plugin/code.js");
const refName = (v, tier = "global") => {
  const m = typeof v === "string" && v.match(/^\{([a-z]+)\.(.+)\}$/);
  return m && m[1] === tier ? m[2].replace(".", "/") : null;
};
const pluginData = {
  primitives: prim.map(([p, tok]) => {
    const v = tok.$value;
    const row = [p.slice(1).join("/"), typeof v === "string" ? v.toLowerCase() : v.hex.toLowerCase()];
    if (typeof v === "object" && v.alpha != null && v.alpha !== 1) row.push(v.alpha);
    return row;
  }),
  semantic: sem.map(([p, tok]) => ({
    name: p.slice(1).join("/"),
    light: refName(tok.$value),
    dark: refName(tok.$extensions?.geoagent?.dark) || refName(tok.$value),
    css: cssName(tok, "--" + p.at(-1)),
    desc: tok.$description || "",
  })),
  component: comp.map(([p, tok]) => ({ name: p.slice(1).join("/"), alias: refName(tok.$value, "alias"), css: cssName(tok, "--" + p.slice(1).join("-")), desc: tok.$description || "" })),
  // Biến kiểu chữ (bộ GeoAgent / Typography) và Text Style gắn vào chúng
  font: fontLeaves.map(([p, tok]) => ({ name: p.slice(1).join("/"), type: tok.$type === "fontFamily" ? "STRING" : "FLOAT", value: tok.$type === "dimension" ? parseFloat(tok.$value) : tok.$value, css: cssName(tok, "--font-" + p.slice(1).join("-")), desc: tok.$description || "", figmaStyle: tok.$extensions?.geoagent?.figmaStyle })),
  text: leaves(T.typography, ["typography"]).map(([p, tok]) => {
    const v = tok.$value, ref = (x) => { const m = typeof x === "string" && x.match(/^\{font\.(.+)\}$/); return m ? m[1].replace(/\./g, "/") : null; };
    return { figma: tok.$extensions?.geoagent?.figma || p.at(-1), key: typeKey(p), family: ref(v.fontFamily), size: ref(v.fontSize), weight: ref(v.fontWeight), lineHeight: v.lineHeight, letterSpacing: v.letterSpacing || null, desc: tok.$description || "" };
  }),
  // Effect Style: mỗi lớp bóng gắn màu vào biến alias shadow/* (bản tối qua mode Dark / bộ Alias Dark)
  shadows: leaves(T.shadow, ["shadow"]).map(([p, tok]) => ({
    figma: tok.$extensions?.geoagent?.figma || p.at(-1),
    desc: tok.$description || "",
    layers: (Array.isArray(tok.$value) ? tok.$value : [tok.$value]).map((l) => {
      const n = (d) => parseFloat(d) || 0;
      const row = { x: n(l.offsetX), y: n(l.offsetY), blur: n(l.blur), spread: n(l.spread) };
      const alias = refName(l.color, "alias");
      if (alias) row.alias = alias;
      else { const c = typeof l.color === "string" ? { hex: l.color } : l.color; row.hex = c.hex.toLowerCase(); row.a = c.alpha ?? 1; }
      return row;
    }),
  })),
};
const pluginBlock = `// <token-data> SINH TỰ ĐỘNG bởi npm run tokens từ tokens/geoagent.tokens.json. Không sửa tay.\nconst TOKEN_DATA = ${JSON.stringify(pluginData)};\n// </token-data>`;
const pluginSrc = fs.existsSync(PLUGIN) ? fs.readFileSync(PLUGIN, "utf8") : null;
const pluginNext = pluginSrc?.replace(/\/\/ <token-data>[\s\S]*?\/\/ <\/token-data>/, pluginBlock);

if (process.argv.includes("--check")) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
  if (cur !== css) { console.error("src/tokens.css chưa khớp tokens JSON. Chạy: npm run tokens"); process.exit(1); }
  if (js && (fs.existsSync(OUT_JS) ? fs.readFileSync(OUT_JS, "utf8") : "") !== js) { console.error("src/lib/motion-tokens.js chưa khớp tokens JSON. Chạy: npm run tokens"); process.exit(1); }
  if (pluginSrc && pluginSrc !== pluginNext) { console.error("figma-plugin/code.js (bảng token) chưa khớp tokens JSON. Chạy: npm run tokens"); process.exit(1); }
  console.log("src/tokens.css, src/lib/motion-tokens.js và bảng token của plugin Figma khớp tokens JSON.");
} else {
  fs.writeFileSync(OUT, css);
  if (js) fs.writeFileSync(OUT_JS, js);
  if (pluginSrc) {
    if (!pluginSrc.includes("// <token-data>")) console.warn("figma-plugin/code.js chưa có dấu <token-data>: bỏ qua cập nhật plugin.");
    else if (pluginNext !== pluginSrc) { fs.writeFileSync(PLUGIN, pluginNext); console.log("Đã cập nhật bảng token trong figma-plugin/code.js."); }
  }
  console.log(`Đã ghi src/tokens.css: ${prim.length} global, ${semNames.length} alias (${darkPairs.length} có bản tối), ${compNames.length} component, ${leaves(T.typography).length} kiểu chữ, ${leaves(T.shadow).length} đổ bóng, ${durations.length} thời lượng, ${easings.length} easing, ${springs.length} spring, ${animations.length} hoạt ảnh.`);
}
