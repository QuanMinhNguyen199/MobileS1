// GeoAgent DS Builder: dựng nốt design system trên trang "GeoAgent Design System".
// Chạy được nhiều lần: phần do plugin tạo được xóa và dựng lại theo tên cố định, không tạo trùng.
// Cuối mỗi lần chạy, plugin tự kiểm tra (đủ thành phần, chồng lấn, tràn chữ, tương phản, màu chưa gắn biến)
// và mở cửa sổ báo cáo có nút sao chép.
// Cần sẵn: biến "GeoAgent / Color" + "GeoAgent / Size", kiểu chữ, đổ bóng, icon và các component bước đầu.

const log = [];

async function main() {
  const page = figma.root.children.find((p) => p.name === "GeoAgent Design System") || figma.root.children[0];
  await figma.setCurrentPageAsync(page);
  const root = page.findOne((n) => n.type === "FRAME" && n.name === "GeoAgent DS");
  if (!root) throw new Error('Không thấy khung "GeoAgent DS" trên trang.');
  const compSec = root.findChild((n) => n.name === "05 Component");
  if (!compSec) throw new Error('Không thấy mục "05 Component".');

  // ---------- Nền tảng ----------
  const { vars, V } = await loadVars();
  const paint = (name) => {
    if (!V[name]) throw new Error("Thiếu biến " + name);
    return figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: 0, g: 0, b: 0 } }, "color", V[name]);
  };
  const TS = {};
  for (const s of await figma.getLocalTextStylesAsync()) TS[s.name] = s;
  const FX = {};
  for (const s of await figma.getLocalEffectStylesAsync()) FX[s.name] = s;
  const fonts = [["Inter", "Regular"], ["Inter", "Medium"], ["Inter", "Semi Bold"], ["Inter", "Bold"], ["Inter", "Black"], ["Plus Jakarta Sans", "SemiBold"], ["Plus Jakarta Sans", "Bold"]];
  for (const [family, style] of fonts) await figma.loadFontAsync({ family, style });

  const AL = (dir, o = {}) => {
    const f = figma.createFrame();
    f.layoutMode = dir;
    f.primaryAxisSizingMode = "AUTO";
    f.counterAxisSizingMode = "AUTO";
    f.fills = [];
    f.clipsContent = false;
    for (const k of Object.keys(o)) f[k] = o[k];
    return f;
  };
  const pad = (f, x, y) => { f.paddingLeft = f.paddingRight = x; f.paddingTop = f.paddingBottom = y; };
  const T = (chars, size, lh, style = "Regular", color = "text/ink", family = "Inter") => {
    const t = figma.createText();
    t.fontName = { family, style };
    t.characters = chars;
    t.fontSize = size;
    t.lineHeight = { unit: "PIXELS", value: lh };
    t.fills = [paint(color)];
    return t;
  };
  // dynamic-page không cho gán style đồng bộ: chép thuộc tính style ngay để bố cục đúng,
  // rồi gắn liên kết style bằng hàm async ở cuối (linkStyles).
  const styleLinks = [];
  const TX = (chars, styleName, color = "text/ink") => {
    const s = TS[styleName];
    if (!s) throw new Error("Thiếu kiểu chữ " + styleName);
    const t = figma.createText();
    t.fontName = s.fontName; t.fontSize = s.fontSize; t.lineHeight = s.lineHeight; t.letterSpacing = s.letterSpacing;
    t.characters = chars;
    t.fills = [paint(color)];
    styleLinks.push(() => t.setTextStyleIdAsync(s.id));
    return t;
  };
  const shadow = (n, name) => {
    const s = FX[name];
    if (!s) throw new Error("Thiếu đổ bóng " + name);
    n.effects = s.effects;
    styleLinks.push(() => n.setEffectStyleIdAsync(s.id));
  };
  const linkStyles = async () => { for (const f of styleLinks.splice(0)) await f(); };
  const radius = (n, name) => { for (const k of ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"]) n.setBoundVariable(k, V[name]); };
  const radii = (n, tl, tr, br, bl) => {
    n.setBoundVariable("topLeftRadius", V[tl]); n.setBoundVariable("topRightRadius", V[tr]);
    n.setBoundVariable("bottomRightRadius", V[br]); n.setBoundVariable("bottomLeftRadius", V[bl]);
  };
  const fill = (child) => { child.layoutSizingHorizontal = "FILL"; return child; };
  const oneLine = (t) => { t.layoutSizingHorizontal = "FILL"; t.textAutoResize = "HEIGHT"; t.textTruncation = "ENDING"; t.maxLines = 1; return t; };
  const wrapText = (t) => { t.layoutSizingHorizontal = "FILL"; t.textAutoResize = "HEIGHT"; return t; };
  const stroke = (n, color, w = 1, align = "INSIDE") => { n.strokes = [paint(color)]; n.strokeWeight = w; n.strokeAlign = align; };
  const bottomRule = (n, color) => { n.strokes = [paint(color)]; n.strokeTopWeight = 0; n.strokeLeftWeight = 0; n.strokeRightWeight = 0; n.strokeBottomWeight = 1; n.strokeAlign = "INSIDE"; };

  // Icon và component đã có, tìm theo tên. Icon là biến thể "Icon=<tên>" trong bộ ICON_SET
  // (bản cũ: component lẻ "Icon/<tên>", được gom vào bộ ở mục Icon bên dưới).
  const findIcon = (name) => root.findOne((n) => n.type === "COMPONENT" && (n.name === "Icon/" + name ||
    (n.name === "Icon=" + name && n.parent && n.parent.type === "COMPONENT_SET" && n.parent.name === ICON_SET)));
  const iconComp = (name) => {
    const c = findIcon(name);
    if (!c) throw new Error("Thiếu icon " + name);
    return c;
  };
  const icon = (name, size, color) => {
    const i = iconComp(name).createInstance();
    i.resize(size, size);
    if (color) for (const n of i.findAll(() => true)) {
      if ("strokes" in n && n.strokes.length) n.strokes = [paint(color)];
      if ("fills" in n && n.fills.length && n.type !== "INSTANCE") n.fills = [paint(color)];
    }
    return i;
  };
  const set = (name) => {
    const s = root.findOne((n) => n.type === "COMPONENT_SET" && n.name === name);
    if (!s) throw new Error("Thiếu component " + name);
    return s;
  };
  const variant = (setName, variantName) => {
    const c = set(setName).children.find((n) => n.name === variantName);
    if (!c) throw new Error("Thiếu biến thể " + setName + " / " + variantName);
    return c.createInstance();
  };
  const setProp = (inst, prefix, value) => {
    const key = Object.keys(inst.componentProperties).find((k) => k.split("#")[0] === prefix);
    if (key) inst.setProperties({ [key]: value });
  };
  const avatar = (tone, size, initial) => { const a = variant("Avatar", `Tone=${tone}, Size=${size}`); setProp(a, "Initial", initial); return a; };
  // Logo GeoAgent (public/app/logo.svg) dựng bằng vector: ô đỏ bo góc, chữ G vàng ôm bong bóng, hai mắt, ăng-ten.
  // Màu cố định theo file logo (tài sản thương hiệu, không đổi theo giao diện sáng/tối, giống <img> trong app).
  const emblem = (w) => {
    const f = figma.createNodeFromSvg(LOGO_SVG);
    f.name = "Logo GeoAgent"; f.fills = []; f.clipsContent = false;
    f.rescale(w / 512);
    return f;
  };
  // Logo cũ (ảnh quốc huy tên "Emblem") còn trong các mục không do plugin dựng lại: thay bằng logo mới cùng bề rộng
  for (const old of root.findAll((n) => n.name === "Emblem" && "fills" in n && Array.isArray(n.fills) && n.fills.some((p) => p.type === "IMAGE"))) {
    const parent = old.parent, idx = parent.children.indexOf(old);
    const logo = emblem(Math.round(old.width));
    parent.insertChild(idx, logo);
    if (parent.layoutMode === "NONE" || old.layoutPositioning === "ABSOLUTE") {
      if (old.layoutPositioning === "ABSOLUTE") logo.layoutPositioning = "ABSOLUTE";
      logo.x = old.x; logo.y = old.y;
    }
    old.remove();
    log.push("~ Emblem → Logo GeoAgent");
  }

  const block = (title, desc, source) => {
    const name = "Block " + title;
    const b = AL("VERTICAL", { name, itemSpacing: 16 });
    compSec.appendChild(b); fill(b);
    const tr = AL("HORIZONTAL", { name: "Title", itemSpacing: 12, counterAxisAlignItems: "BASELINE" });
    b.appendChild(tr);
    tr.appendChild(T(title, 20, 28, "Semi Bold"));
    tr.appendChild(T(source, 12, 16, "Regular", "text/ink-2"));
    const d = T(desc, 14, 22, "Regular", "text/ink-2"); b.appendChild(d); d.textAutoResize = "HEIGHT"; d.resize(880, d.height);
    const stage = AL("HORIZONTAL", { name: "Stage", itemSpacing: 40, counterAxisSpacing: 40, layoutWrap: "WRAP", counterAxisAlignItems: "CENTER" });
    pad(stage, 40, 40);
    stage.fills = [paint("surface/surface")]; stage.cornerRadius = 16; stroke(stage, "border/rule");
    b.appendChild(stage); fill(stage);
    log.push("+ " + title);
    return stage;
  };
  const makeSet = (stage, name, comps, desc, opts = {}) => {
    for (const c of comps) stage.appendChild(c);
    const s = figma.combineAsVariants(comps, stage);
    s.name = name; s.description = desc;
    s.layoutMode = opts.dir || "HORIZONTAL"; s.layoutWrap = s.layoutMode === "HORIZONTAL" ? "WRAP" : "NO_WRAP";
    s.itemSpacing = opts.gap != null ? opts.gap : 24; if (s.layoutMode === "HORIZONTAL") s.counterAxisSpacing = s.itemSpacing;
    pad(s, 24, 24); s.counterAxisAlignItems = opts.align || "CENTER";
    s.fills = opts.bg ? [paint(opts.bg)] : []; s.cornerRadius = 12;
    s.strokes = [{ type: "SOLID", color: { r: 0.59, g: 0.28, b: 1 } }]; s.dashPattern = [6, 4]; s.strokeWeight = 1;
    if (opts.width) { s.primaryAxisSizingMode = "FIXED"; s.resize(opts.width, s.height); s.counterAxisSizingMode = "AUTO"; }
    else { s.primaryAxisSizingMode = "AUTO"; s.counterAxisSizingMode = "AUTO"; }
    return s;
  };
  const comp = (name, dir = "HORIZONTAL", o = {}) => {
    const c = figma.createComponent();
    c.name = name; c.layoutMode = dir; c.primaryAxisSizingMode = "AUTO"; c.counterAxisSizingMode = "AUTO"; c.fills = []; c.clipsContent = false;
    for (const k of Object.keys(o)) c[k] = o[k];
    return c;
  };
  const fixed = (c, w, h) => { c.resize(w, h); c.primaryAxisSizingMode = "FIXED"; c.counterAxisSizingMode = "FIXED"; };
  const fixedWidth = (c, w) => {
    if (c.layoutMode === "HORIZONTAL") { c.primaryAxisSizingMode = "FIXED"; c.resize(w, c.height); }
    else { c.counterAxisSizingMode = "FIXED"; c.resize(w, c.height); }
  };
  const splitBg = (s, stop) => {
    const red = { r: 0.639, g: 0.078, b: 0.102, a: 1 }, white = { r: 1, g: 1, b: 1, a: 1 };
    s.fills = [{ type: "GRADIENT_LINEAR", gradientTransform: [[0, 1, 0], [-1, 0, 1]], gradientStops: [{ position: 0, color: white }, { position: stop, color: white }, { position: stop, color: red }, { position: 1, color: red }] }];
  };

  // ---------- Dọn node lẻ do lần chạy lỗi để lại ở gốc trang ----------
  // Chỉ xóa: component biến thể chưa ghép bộ (tên dạng "State=…") và ô chữ rỗng.
  for (const n of [...page.children]) {
    if (n === root) continue;
    const strayVariant = n.type === "COMPONENT" && /^[A-Z][A-Za-z ]*=/.test(n.name);
    const emptyText = n.type === "TEXT" && n.characters === "";
    if (strayVariant || emptyText) { n.remove(); log.push("- dọn " + n.type); }
  }
  // Dựng lại toàn bộ phần do plugin này tạo (tên cố định), để mỗi lần chạy ra cùng một kết quả chuẩn.
  // Phần dựng bằng MCP trước đó (biến, kiểu chữ, mục 01–04, sáu component đầu) được giữ nguyên.
  // Gồm cả tên block cũ đã bỏ (Filter Tab, Language Select) để lần chạy này dọn chúng đi.
  const OWN_BLOCKS = ["Conversation Item", "Search Field", "Filter Tab", "Language Select", "Popup Menu", "Filter Bar", "Chat Header", "Message", "Answer Footer", "Data Table", "Composer", "Status Message", "Dialog", "Empty State"];
  for (const t of OWN_BLOCKS) { const old = compSec.findChild((n) => n.name === "Block " + t); if (old) old.remove(); }
  { const pat = root.findChild((n) => n.name === "06 Pattern"); if (pat) pat.remove(); }

  // ---------- Biến màu có độ trong suốt (giá trị lấy đúng từ code) ----------
  await syncAlphaVars(V, vars);

  // ---------- Token: màu gốc, màu vai trò mới, mode Dark (tạo sớm để component gắn vào được ngay) ----------
  await prepareTokens(V, vars);
  // Đổ bóng gắn màu biến shadow/* trước khi component lấy hiệu ứng từ Effect Style (hàm shadow())
  await syncShadows();
  for (const s of await figma.getLocalEffectStylesAsync()) FX[s.name] = s;
  // Kiểu chữ gắn biến font/* (họ font, cỡ, độ đậm) trước khi component lấy thuộc tính từ Text Style (hàm TX())
  await syncTypography();
  for (const s of await figma.getLocalTextStylesAsync()) TS[s.name] = s;

  // ---------- Icon mới trong bộ icon (lọc, chưa đọc, đổi tên, xóa, đăng xuất): tạo component nếu chưa có ----------
  {
    // Bộ icon là một component set (thuộc tính "Icon") để đổi icon bằng variant.
    // Component lẻ "Icon/<tên>" được chuyển vào bộ (không sao chép) nên instance đang dùng vẫn giữ liên kết;
    // ô tài liệu "Tile <tên>" nhận một instance thay chỗ. Bộ nằm trong mục chứa ô icon của khung GeoAgent DS.
    let iset = page.findOne((n) => n.type === "COMPONENT_SET" && (n.name === ICON_SET || ICON_SET_OLD.includes(n.name)));
    const loose = root.findAll((n) => n.type === "COMPONENT" && n.name.indexOf("Icon/") === 0 && n.parent.type !== "COMPONENT_SET");
    const topOf = (n) => { let x = n; while (x && x.parent !== root) x = x.parent; return x; };
    const iconSec = topOf(loose[0] || root.findOne((n) => n.type === "FRAME" && n.name.indexOf("Tile ") === 0) || (iset && iset.parent !== page ? iset : null));
    if (!iconSec) throw new Error("Không thấy mục icon (ô \"Tile …\") trong khung GeoAgent DS");
    if (loose.length) {
      const spots = loose.map((c) => {
        const name = c.name.slice(5), parent = c.parent, tile = parent.parent;
        return { c, name, parent, idx: parent.children.indexOf(c), abs: c.layoutPositioning === "ABSOLUTE", tile: !!tile && tile.name === "Tile " + name };
      });
      if (iset) for (const s of spots) iset.appendChild(s.c);
      else iset = figma.combineAsVariants(loose, iconSec);
      for (const s of spots) {
        s.c.name = "Icon=" + s.name;
        if (!s.tile) continue; // icon thêm sau nằm chung một ô: không đặt instance thừa
        const inst = s.c.createInstance();
        s.parent.insertChild(Math.min(s.idx, s.parent.children.length), inst);
        if (s.abs) inst.layoutPositioning = "ABSOLUTE";
      }
      log.push("~ Bộ icon: gom " + loose.length + " icon thành biến thể");
    }
    if (!iset) throw new Error("Thiếu bộ icon " + ICON_SET);
    // Biến thể nháp đặt tay (vd. "Property 1=menu"): chuyển instance sang biến thể thật rồi xóa
    for (const d of [...iset.children]) {
      if (d.type !== "COMPONENT" || d.name.indexOf("Icon=") === 0) continue;
      const real = iset.children.find((x) => x.name === "Icon=" + d.name.split("=").pop().trim());
      if (real) for (const i of await d.getInstancesAsync()) i.swapComponent(real);
      log.push("- biến thể nháp " + d.name);
      d.remove();
    }
    if (iset.name !== ICON_SET) iset.name = ICON_SET;
    if (iset.parent !== iconSec) iconSec.appendChild(iset);
    iset.description = "Bộ icon GeoAgent (Lucide, nét 1.75px), đổi icon bằng thuộc tính Icon. React: icons.jsx";

    // Icon đã bỏ khỏi bộ icon: xóa component (instance nào còn dùng sẽ thành bản tách rời, Figma tự xử lý)
    for (const name of ICON_REMOVED) {
      const old = findIcon(name);
      if (old) { old.remove(); log.push("- Icon/" + name); }
    }
    for (const [name, svg] of Object.entries(ICON_SVG)) {
      if (findIcon(name)) continue;
      const src = figma.createNodeFromSvg(svg);
      const c = figma.createComponent(); c.name = "Icon=" + name; c.resize(24, 24); c.fills = []; c.clipsContent = false;
      for (const ch of [...src.children]) c.appendChild(ch);
      src.remove();
      for (const n of c.findAll((x) => "strokes" in x && x.strokes.length)) n.strokes = [paint("text/ink")];
      iset.appendChild(c);
      log.push("+ Icon/" + name);
    }
    // Lưới 11 cột, chạy lại mỗi lần để icon mới vào đúng hàng
    iset.layoutMode = "HORIZONTAL"; iset.layoutWrap = "WRAP";
    iset.itemSpacing = 16; iset.counterAxisSpacing = 16; pad(iset, 20, 20);
    iset.primaryAxisSizingMode = "FIXED"; iset.counterAxisSizingMode = "AUTO";
    iset.resize(20 * 2 + 11 * 24 + 10 * 16, iset.height);
    // Dấu hiệu GeoAgent mới: thay hình bên trong Icon/assistant một lần (đánh dấu bằng pluginData), giữ nguyên
    // component để instance đang dùng không bị tách rời. Màu đen mặc định như icon khác; nơi dùng tự tô lại.
    const mark = iconComp("assistant");
    if (mark.getPluginData("geometry") !== ASSISTANT_REV) {
      for (const ch of [...mark.children]) ch.remove();
      const src = figma.createNodeFromSvg(ASSISTANT_SVG);
      for (const ch of [...src.children]) mark.appendChild(ch);
      src.remove();
      for (const n of mark.findAll((x) => "fills" in x && x.fills.length)) n.fills = [paint("text/ink")];
      for (const n of mark.findAll((x) => "strokes" in x && x.strokes.length)) n.strokes = [paint("text/ink")];
      mark.description = "Dấu hiệu GeoAgent (từ logo): chữ G khối ôm bong bóng hội thoại. Dạng khối, đơn sắc. React: <AssistantIcon /> (icons.jsx)";
      mark.setPluginData("geometry", ASSISTANT_REV);
      log.push("~ Icon/assistant: dấu hiệu thương hiệu mới");
    }
  }

  // ---------- Bot Avatar: nền Đỏ Thuế #D9251D, dấu hiệu vàng #FFD21F 76% cỡ avatar, giống nhau ở cả hai giao diện ----------
  // Dựng lại phần bên trong mỗi lần chạy, không tô lại thứ đang có: bản cũ chỉ đổi màu hình tìm thấy bên trong,
  // nên khi hình nền/instance bị mất hoặc lệch (vd. sau khi gom icon vào bộ Icon) avatar thành hình tròn đen không dấu hiệu.
  // Cấu trúc cố định: chính biến thể là hình tròn nền brand-mark; một instance Icon=assistant ("Mark") 76%, ở giữa, màu gold.
  // Giống ui.jsx › BotAvatar. Instance Bot Avatar ở nơi khác không có override bên trong nên không mất gì.
  {
    const mark = iconComp("assistant");
    // Gắn tầng Component như code (bg-bot-avatar-bg, text-bot-avatar-icon); thiếu thì dùng alias.
    // Màu lưu trong paint lấy thẳng từ file token (component → alias → màu gốc), không đọc từ Figma:
    // lúc này alias chưa được trỏ lại (tiers() chạy ở cuối) nên đọc từ Figma sẽ ra màu cũ; và nếu liên kết biến
    // không phân giải được, Figma hiện màu lưu này, nên avatar vẫn đúng #D9251D / #FFD21F thay vì đen.
    const hexOf = (compName, aliasName) => {
      const alias = (TOKEN_DATA.component || []).find((c) => c.name === compName)?.alias || aliasName;
      const prim = SEMANTIC_TO_PRIMITIVE[alias];
      const row = PRIMITIVES.find(([name]) => name === prim);
      if (!row) throw new Error("Không tìm được màu gốc của " + compName + " (" + alias + " → " + prim + ")");
      return rgbOf(row[1]);
    };
    const solid = async (compName, aliasName) => {
      const variable = COMP_VARS[compName] || V[aliasName];
      if (!variable) throw new Error("Thiếu biến " + compName + " / " + aliasName);
      const { r, g, b } = hexOf(compName, aliasName);
      return figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r, g, b } }, "color", variable);
    };
    const bgPaint = await solid("bot-avatar/bg", "brand/brand-mark");
    const markPaint = await solid("bot-avatar/icon", "brand/mark-glyph");
    for (const v of set("Bot Avatar").children) {
      const size = Number((v.name.match(/Size=(\d+)/) || [])[1]) || Math.round(v.width);
      for (const ch of [...v.children]) ch.remove();
      v.layoutMode = "NONE";
      v.resize(size, size);
      for (const k of ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"]) if (v.boundVariables?.[k]) v.setBoundVariable(k, null);
      v.cornerRadius = size / 2;
      v.clipsContent = true;
      v.strokes = [];
      v.effects = [];
      v.fills = [bgPaint];
      const s = Math.round(size * 0.76);
      const inst = mark.createInstance();
      inst.name = "Mark";
      v.appendChild(inst);
      inst.resize(s, s);
      inst.x = Math.round((size - s) / 2);
      inst.y = Math.round((size - s) / 2);
      for (const n of inst.findAll((x) => "fills" in x && x.fills.length && x.type !== "INSTANCE")) n.fills = [markPaint];
      for (const n of inst.findAll((x) => "strokes" in x && x.strokes.length)) n.strokes = [markPaint];
    }
    // Chú thích cũ trên trang ghi icon 68%: sửa theo cỡ thật (76%, như COMPONENT_DESC và ui.jsx)
    for (const t of root.findAll((n) => n.type === "TEXT" && n.characters.includes("68% cỡ avatar"))) {
      for (const seg of t.getStyledTextSegments(["fontName"])) await figma.loadFontAsync(seg.fontName);
      t.characters = t.characters.replace("68% cỡ avatar", "76% cỡ avatar");
    }
    log.push("~ Bot Avatar: dựng lại nền brand-mark + dấu hiệu vàng 76%");
  }

  // ---------- Nối Figma với code: tên class Tailwind trên kiểu chữ, đổ bóng, bo góc ----------
  {
    // Kiểu chữ ô soạn tin (code: text-body-input, 15/1.45) khác bong bóng (1.5)
    if (!TS["Body/Input"]) {
      const s = figma.createTextStyle(); s.name = "Body/Input";
      s.fontName = { family: "Inter", style: "Regular" }; s.fontSize = 15; s.lineHeight = { unit: "PERCENT", value: 145 };
      s.description = "Ô soạn tin"; TS["Body/Input"] = s; log.push("+ kiểu chữ Body/Input");
    }
    // Chữ sidebar trên màn hình cảm ứng (code: pointer-coarse:text-body-sidebar-touch, 15/20) thay Body/Small 13
    if (!TS["Body/Sidebar touch"]) {
      const s = figma.createTextStyle(); s.name = "Body/Sidebar touch";
      s.fontName = { family: "Inter", style: "Regular" }; s.fontSize = 15; s.lineHeight = { unit: "PIXELS", value: 20 };
      TS["Body/Sidebar touch"] = s; log.push("+ kiểu chữ Body/Sidebar touch");
    }
    // Mô tả khớp tokens/geoagent.tokens.json (bỏ ghi chú cũ nhắc class gõ tay đã thay bằng token)
    const DESC = {
      var: { "brand/brand-hover": "Nút chính khi rê chuột", "brand/brand-pressed": "Nút chính khi nhấn", "sidebar/frame-edge": "Viền ô tìm kiếm, vạch kéo sidebar" },
      text: { "Display/Welcome title": "Tiêu đề thẻ đăng nhập", "Heading/Brand": "Tên sản phẩm trên sidebar (kèm font-heading)", "Body/Bubble": "Bong bóng tin của người dùng", "Body/Small": "Xem trước tin, tab lọc, chân thẻ đăng nhập, tên người gửi", "Body/Sidebar touch": "Chữ trong sidebar trên màn hình cảm ứng (thay text-body-small khi pointer-coarse)" },
      effect: { "Shadow/Drawer": "Ngăn kéo danh sách trên điện thoại" },
    };
    for (const [n, d] of Object.entries(DESC.var)) if (V[n]) V[n].description = d;
    for (const [n, d] of Object.entries(DESC.text)) if (TS[n]) TS[n].description = d;
    for (const [n, d] of Object.entries(DESC.effect)) if (FX[n]) FX[n].description = d;
    const withCode = (desc, code) => (desc || "").split(" · Code:")[0] + " · Code: " + code;
    for (const [name, code] of Object.entries(TEXT_CODE)) if (TS[name]) TS[name].description = withCode(TS[name].description, code);
    for (const [name, key] of Object.entries(EFFECT_CODE)) if (FX[name]) FX[name].description = withCode(FX[name].description, "shadow-" + key);
    // Bo góc: radius/sm (6px) đổi tên theo code là radius/bubble-tip; Code syntax trỏ biến CSS của Tailwind
    if (V["radius/sm"] && !V["radius/bubble-tip"]) { V["radius/sm"].name = "radius/bubble-tip"; V["radius/bubble-tip"] = V["radius/sm"]; delete V["radius/sm"]; log.push("~ radius/sm → radius/bubble-tip"); }
    for (const v of vars.filter((x) => x.name.indexOf("radius/") === 0)) {
      const k = v.name.split("/")[1];
      v.setVariableCodeSyntax("WEB", k === "full" ? "9999px" : "var(--radius-" + k + ")");
      v.description = (k === "full" ? "rounded-full" : "rounded-" + k) + (k === "bubble-tip" ? " (góc nhọn phía người gửi: rounded-br-bubble-tip / rounded-tl-bubble-tip)" : "");
    }
  }

  // ---------- Bảng màu (mục 01): chữ không tràn, thêm thẻ cho biến mới ----------
  {
    const colorSec = root.findChild((n) => n.name === "01 Color");
    if (colorSec) {
      const hexOf = (c) => "#" + [c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
      for (const [name, group] of [["avatar/frame-bg", "avatar"], ["sidebar/divider", "sidebar"], ["surface/scrim", "surface"]]) {
        const row = colorSec.findOne((n) => n.name === "Swatches" && n.parent && n.parent.name === "Group " + group);
        if (!row || row.findChild((n) => n.name === name)) continue;
        const model = row.children[0]; if (!model) continue;
        const card = model.clone(); row.appendChild(card); card.name = name;
        const sw = card.findChild((n) => n.name === "Swatch");
        // Ô màu trong suốt cần nền phía sau mới thấy được (đỏ cho màu trên sidebar, trắng cho lớp phủ)
        sw.fills = [paint(group === "surface" ? "surface/surface" : "sidebar/frame"), paint(name)];
        const v = V[name], val = Object.values(v.valuesByMode)[0];
        const tx = card.findAll((n) => n.type === "TEXT");
        if (tx[0]) tx[0].characters = name.split("/")[1];
        if (tx[1]) tx[1].characters = v.codeSyntax.WEB + "  ·  " + hexOf(val) + " " + Math.round(val.a * 100) + "%";
        if (tx[2]) tx[2].characters = v.description;
      }
      for (const meta of colorSec.findAll((n) => n.name === "Meta")) {
        for (const t of meta.children.filter((n) => n.type === "TEXT")) {
          if (t.characters.indexOf("  ·  ") > 0) t.characters = t.characters.replace("  ·  ", "\n");
          t.layoutSizingHorizontal = "FILL"; t.textAutoResize = "HEIGHT";
        }
      }
    }
  }

  // ---------- 0. Sửa bố cục hai bộ đã có ----------
  {
    // Rộng vừa đúng một hàng cho mỗi tông, cộng 4px dư để làm tròn số không đẩy phần tử cuối xuống hàng
    // (nhỏ hơn một phần tử + khoảng cách nên không lọt thêm phần tử). Nền tách tại mép trên hàng Frame.
    const splitAtFrameRow = (s, width) => {
      const frameRow = s.children.filter((n) => n.name.indexOf("Tone=Frame") === 0);
      for (const c of frameRow) s.appendChild(c); // hàng Frame xuống cuối
      s.primaryAxisSizingMode = "FIXED"; s.resize(width + 4, s.height); s.counterAxisSizingMode = "AUTO";
      const lastOther = s.children.filter((n) => n.name.indexOf("Tone=Frame") !== 0);
      const otherBottom = Math.max.apply(null, lastOther.map((n) => n.y + n.height));
      const frameTop = Math.min.apply(null, frameRow.map((n) => n.y));
      splitBg(s, Math.max(0, Math.min(1, (otherBottom + frameTop) / 2 / s.height)));
      return { rows: new Set(s.children.map((n) => Math.round(n.y))).size, frameTop, otherBottom };
    };
    // Avatar tông Frame: nền là biến có sẵn độ trong suốt (Figma bỏ opacity của lớp tô khi gắn biến)
    for (const c of set("Avatar").children.filter((n) => n.name.indexOf("Tone=Frame") === 0)) {
      c.fills = [paint("avatar/frame-bg")];
    }
    // Chữ cái của avatar trong mục đang chọn: màu vai trò riêng (khớp code: var(--on-frame-active))
    for (const c of set("Avatar").children.filter((n) => n.name.indexOf("Tone=Selected") === 0)) {
      for (const t of c.findAll((n) => n.type === "TEXT")) t.fills = [paint("sidebar/on-frame-active")];
    }
    const ibInfo = splitAtFrameRow(set("Icon Button"), 48 + 3 * 36 + 2 * 24);
    const avInfo = splitAtFrameRow(set("Avatar"), 48 + 22 + 28 + 32 + 36 + 40 + 4 * 20);
    if (ibInfo.frameTop < ibInfo.otherBottom || avInfo.frameTop < avInfo.otherBottom) throw new Error("Hàng Frame chưa tách khỏi các hàng khác");
    log.push("~ Icon Button, Avatar: nền tách trắng/đỏ");
  }

  // Nút icon trên nền trắng / đỏ với icon chỉ định (dùng component Icon Button có sẵn)
  const iconButton = (iconName, tone = "Sheet", state = "Default") => {
    const b = variant("Icon Button", `Tone=${tone}, State=${state}`);
    const key = Object.keys(b.componentProperties).find((x) => x.split("#")[0] === "Icon");
    if (key) b.setProperties({ [key]: iconComp(iconName).id });
    return b;
  };
  const tryVariant = (setName, names) => { for (const n of names) { try { return variant(setName, n); } catch (e) { /* thử tên kế tiếp */ } } throw new Error("Thiếu biến thể " + setName + " / " + names.join(" | ")); };
  const pill = (label, kind) => {
    const b = AL("HORIZONTAL", { name: kind === "primary" ? "Button primary" : "Button secondary", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" });
    b.paddingLeft = b.paddingRight = 16; b.counterAxisSizingMode = "FIXED"; b.resize(b.width, 40); radius(b, "radius/full");
    if (kind === "primary") b.fills = [paint("brand/brand")]; else stroke(b, "border/line-strong");
    b.appendChild(T(label, 14, 20, "Medium", kind === "primary" ? "text/on-brand" : "text/ink"));
    return b;
  };
  // Dải mờ dần theo màu nền vùng chat. Figma chưa gắn biến màu vào điểm dừng gradient được, nên tách làm hai lớp:
  // hình chữ nhật đặc gắn biến surface/canvas (đổi theo sáng/tối) và mặt nạ alpha mang gradient độ trong (màu mặt nạ không hiện).
  // stops: [[vị trí từ trên xuống 0–1, độ đặc 0–1], …]
  const fadeMask = (n, stops) => {
    n.fills = [];
    const fade = figma.createFrame(); fade.name = "Fade (chat/bg)"; fade.fills = []; fade.clipsContent = true;
    n.insertChild(0, fade); fade.layoutPositioning = "ABSOLUTE"; fade.x = 0; fade.y = 0; fade.resize(n.width, n.height);
    fade.constraints = { horizontal: "STRETCH", vertical: "STRETCH" };
    const m = figma.createRectangle(); m.name = "Mask (độ trong)"; m.resize(n.width, n.height);
    m.fills = [{ type: "GRADIENT_LINEAR", gradientTransform: [[0, 1, 0], [-1, 0, 1]], gradientStops: stops.map(([position, a]) => ({ position, color: { r: 0, g: 0, b: 0, a } })) }];
    fade.appendChild(m); m.isMask = true; m.maskType = "ALPHA"; m.constraints = { horizontal: "STRETCH", vertical: "STRETCH" };
    const bg = figma.createRectangle(); bg.name = "chat/bg"; bg.resize(n.width, n.height); bg.fills = [paint("surface/canvas")];
    fade.appendChild(bg); bg.constraints = { horizontal: "STRETCH", vertical: "STRETCH" };
  };
  // Header: đặc ở trên, trong suốt ở dưới (from-40% to-chat-header-fade/0)
  const fadeDown = (n) => fadeMask(n, [[0, 1], [0.4, 1], [1, 0]]);
  // Sau ô soạn tin (Composer.jsx): trong suốt ở trên, 85% tại 30%, đặc từ 55% (giữa ô soạn) trở xuống
  const fadeUp = (n) => fadeMask(n, [[0, 0], [0.3, 0.85], [0.55, 1], [1, 1]]);
  // Vùng ô soạn tin nổi ở đáy (sticky bottom-0): tin nhắn chạy xuống phía sau và nhạt dần, như trên web.
  // pt-6, pb 12 + lề an toàn, ô soạn lề 32 (px-8). Đặt sau khi parent đã có kích thước cuối.
  const floatComposer = (parent, safeBottom) => {
    const cw = AL("HORIZONTAL", { name: "Composer area (sticky, fade)" }); cw.paddingLeft = cw.paddingRight = 32; cw.paddingTop = 24; cw.paddingBottom = 12 + safeBottom;
    parent.appendChild(cw); cw.layoutPositioning = "ABSOLUTE"; cw.primaryAxisSizingMode = "FIXED"; cw.counterAxisSizingMode = "AUTO"; cw.resize(parent.width, cw.height);
    const c = variant("Composer", "State=Empty"); cw.appendChild(c); c.layoutSizingHorizontal = "FILL";
    cw.x = 0; cw.y = parent.height - cw.height; cw.constraints = { horizontal: "STRETCH", vertical: "MAX" };
    fadeUp(cw);
    return cw;
  };

  // ---------- 1. Conversation Item ----------
  {
    const stage = block("Conversation Item", "Một phiên chat trong sidebar: một dòng chủ đề (chữ 13), bo tròn, cao 36. Chưa đọc: chữ đậm và chấm vàng. Yêu thích: ngôi sao. Rê chuột / focus: hiện nút ⋮ (tùy chọn phiên). Đang chọn: viên trắng ấm, chữ đỏ. Rộng 248 (sidebar 264, lề 8). Cảm ứng: cao 44, chữ 15 (Body/Sidebar touch), sao 16, nút ⋮ 40 luôn hiện (xem ngăn kéo điện thoại).", "Sidebar.jsx");
    if (stage) {
      stage.fills = [paint("sidebar/frame")];
      const comps = [];
      for (const state of ["Default", "Hover", "Selected"]) for (const unread of ["No", "Yes"]) {
        const sel = state === "Selected", hover = state === "Hover";
        const c = comp(`State=${state}, Unread=${unread}`, "HORIZONTAL", { itemSpacing: 8, counterAxisAlignItems: "CENTER" });
        c.paddingLeft = 12; c.paddingRight = hover ? 4 : 12; c.paddingTop = c.paddingBottom = 0;
        fixed(c, 248, 36); radius(c, "radius/full");
        c.fills = sel ? [paint("sidebar/frame-active")] : hover ? [paint("sidebar/frame-hover")] : [];
        const ink = sel ? "sidebar/on-frame-active" : "sidebar/on-frame";
        const t = unread === "Yes" && !sel ? T("Kiểm tra số dư tài khoản 131", 13, 18, "Semi Bold", ink) : TX("Kiểm tra số dư tài khoản 131", "Body/Small", ink);
        t.name = "Topic"; c.appendChild(t); oneLine(t);
        const star = icon("favorite", 14, ink); star.name = "Favorite"; c.appendChild(star);
        for (const n of star.findAll((x) => "fills" in x && x.type !== "INSTANCE")) n.fills = [paint(ink)];
        const dot = figma.createEllipse(); dot.name = "Unread dot"; dot.resize(8, 8); dot.fills = [paint("brand/gold")]; dot.visible = unread === "Yes" && !sel; c.appendChild(dot);
        if (hover) { const m = iconButton("more", "Frame", "Default"); m.name = "More"; m.resize(32, 32); c.appendChild(m); }
        comps.push(c);
      }
      const s = makeSet(stage, "Conversation Item", comps, "Phiên chat trong Sidebar.jsx (li > button + nút ⋮ PopupMenu).", { dir: "VERTICAL", gap: 12, bg: "sidebar/frame", align: "MIN" });
      const tp = s.addComponentProperty("Topic", "TEXT", "Kiểm tra số dư tài khoản 131");
      const fp = s.addComponentProperty("Favorite", "BOOLEAN", false);
      for (const c of s.children) {
        c.findOne((n) => n.name === "Topic").componentPropertyReferences = { characters: tp };
        c.findOne((n) => n.name === "Favorite").componentPropertyReferences = { visible: fp };
      }
    }
  }

  // ---------- 2. Search Field ----------
  {
    const stage = block("Search Field", "Ô tìm hội thoại trên nền đỏ: cao 36 (cảm ứng 44, chữ 15), bo tròn, nền đỏ tối, viền frame-edge, chữ 13. Nút xóa (28, icon close 16) chỉ hiện khi đã gõ. Focus: viền và vòng on-frame.", "Sidebar.jsx");
    if (stage) {
      stage.fills = [paint("sidebar/frame")];
      const comps = [];
      for (const state of ["Empty", "Filled", "Focus"]) {
        const c = comp(`State=${state}`, "HORIZONTAL", { itemSpacing: 8, counterAxisAlignItems: "CENTER" });
        c.paddingLeft = 16; c.paddingRight = state === "Filled" ? 8 : 16;
        fixed(c, 240, 36); radius(c, "radius/full");
        c.fills = [paint("sidebar/frame-sunken")];
        stroke(c, state === "Focus" ? "sidebar/on-frame" : "sidebar/frame-edge", state === "Focus" ? 2 : 1);
        const t = TX(state === "Filled" ? "thuế" : "Tìm hội thoại", "Body/Small", state === "Filled" ? "sidebar/on-frame" : "sidebar/on-frame-muted"); t.name = "Text";
        c.appendChild(t); oneLine(t);
        if (state === "Filled") {
          const x = AL("HORIZONTAL", { name: "Clear", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" });
          fixed(x, 28, 28); radius(x, "radius/full");
          x.appendChild(icon("close", 16, "sidebar/on-frame-muted")); c.appendChild(x);
        }
        comps.push(c);
      }
      makeSet(stage, "Search Field", comps, "Ô tìm kiếm trong Sidebar.jsx (input type=search). Esc xóa nội dung.", { dir: "VERTICAL", gap: 16, bg: "sidebar/frame", align: "MIN" });
    }
  }

  // ---------- 3. Menu (bộ lọc, tùy chọn phiên, tài khoản) ----------
  {
    const stage = block("Popup Menu", "Menu bật lên từ một nút (popover, phím mũi tên): mở xuống, mép trái thẳng nút, chạm mép màn hình thì lật. Mục cao 36 (cảm ứng 44), icon 16, chữ 14 Medium; dấu tích cho lựa chọn đang áp dụng. Bộ lọc dùng chọn một (menuitemradio) và đóng sau 100ms; lệnh thường đóng ngay.", "PopupMenu.jsx, FilterMenu.jsx, Settings.jsx");
    if (stage) {
      stage.counterAxisAlignItems = "MIN";
      const comps = [];
      for (const state of ["Default", "Hover"]) for (const checked of ["No", "Yes"]) {
        const c = comp(`State=${state}, Checked=${checked}`, "HORIZONTAL", { itemSpacing: 10, counterAxisAlignItems: "CENTER" });
        c.paddingLeft = c.paddingRight = 10; fixed(c, 200, 36); radius(c, "radius/lg");
        c.fills = state === "Hover" ? [paint("surface/raised-hover")] : [];
        const ic = icon("chat", 16, "text/ink-2"); ic.name = "Icon"; c.appendChild(ic);
        const t = T("Tất cả", 14, 20, "Medium"); t.name = "Label"; c.appendChild(t); oneLine(t);
        const ck = icon("check", 16, "text/ink"); ck.name = "Check"; ck.visible = checked === "Yes"; c.appendChild(ck);
        comps.push(c);
      }
      const s = makeSet(stage, "Menu Item", comps, "Một mục menu (PopupMenu.jsx). Checked=Yes: mục đang chọn của nhóm chọn một.", { gap: 16 });
      const lp = s.addComponentProperty("Label", "TEXT", "Tất cả");
      const ip = s.addComponentProperty("Icon", "INSTANCE_SWAP", iconComp("chat").id);
      for (const c of s.children) {
        c.findOne((n) => n.name === "Label").componentPropertyReferences = { characters: lp };
        c.findOne((n) => n.name === "Icon").componentPropertyReferences = { mainComponent: ip };
      }
      const item = (label, iconName, st = "Default", checked = "No") => {
        const i = variant("Menu Item", `State=${st}, Checked=${checked}`);
        setProp(i, "Label", label);
        const key = Object.keys(i.componentProperties).find((x) => x.split("#")[0] === "Icon");
        if (key) i.setProperties({ [key]: iconComp(iconName).id });
        return i;
      };
      const menu = (name, width, rows, desc, extra) => {
        const m = comp(name, "VERTICAL", { itemSpacing: 0 });
        pad(m, 4, 4); m.fills = [paint("surface/raised")]; stroke(m, "border/line"); radius(m, "radius/xl"); shadow(m, "Shadow/Floating button");
        fixedWidth(m, width); // cố định bề rộng trước, rồi các mục mới FILL được
        if (extra) extra(m);
        for (const r of rows) { m.appendChild(r); r.layoutSizingHorizontal = "FILL"; }
        m.description = desc; stage.appendChild(m);
        return m;
      };
      menu("Menu / Filter", 184, [item("Tất cả", "chat", "Default", "Yes"), item("Chưa đọc", "unread", "Hover"), item("Yêu thích", "favorite")],
        "Menu của nút lọc (FilterMenu.jsx): chọn một, nhãn bộ lọc đang áp dụng hiện ở đầu danh sách.");
      menu("Menu / Conversation", 208, [item("Thêm vào Yêu thích", "favorite"), item("Đổi tên", "rename", "Hover"), item("Đánh dấu chưa đọc", "unread"), item("Xóa", "delete")],
        "Tùy chọn một phiên (conversationActions.js), dùng cho nút ⋮ ở danh sách và ở header. Phiên đang mở không có \"Đánh dấu chưa đọc\"; phiên cuối cùng không có \"Xóa\".");
      menu("Menu / Account", 248, [], "Bảng Tài khoản và cài đặt (Settings.jsx): chọn giao diện, Đăng xuất. Lề trong 6, mục lề trái 10; mở lên trên, cách đường kẻ khu người dùng 8.", (m) => {
        pad(m, 6, 6);
        const lg = T("Giao diện", 12, 16, "Medium", "text/ink-2"); const lw = AL("HORIZONTAL", { name: "Legend" }); lw.paddingLeft = 10; lw.paddingTop = 6; lw.paddingBottom = 4; lw.appendChild(lg); m.appendChild(lw);
        for (const [label, on, sub] of [["Theo hệ thống", true, "Máy đang ở chế độ sáng"], ["Sáng", false], ["Tối", false]]) {
          const r = AL("HORIZONTAL", { name: "Option", itemSpacing: 10, counterAxisAlignItems: "CENTER" }); r.paddingLeft = r.paddingRight = 10; r.paddingTop = r.paddingBottom = 6;
          r.counterAxisSizingMode = "AUTO"; m.appendChild(r);
          const dot = figma.createEllipse(); dot.name = "Radio"; dot.resize(16, 16); dot.fills = [paint("surface/raised")]; stroke(dot, on ? "brand/brand" : "border/line-strong", on ? 5 : 1.5); r.appendChild(dot);
          const col = AL("VERTICAL", { name: "Text" }); r.appendChild(col);
          col.appendChild(T(label, 14, 20, "Regular"));
          if (sub) col.appendChild(T(sub, 12, 16, "Regular", "text/ink-2"));
        }
        const hr = figma.createRectangle(); hr.name = "Divider"; hr.resize(200, 1); hr.fills = [paint("border/line")]; m.appendChild(hr);
        m.appendChild(item("Đăng xuất", "sign-out"));
        hr.layoutSizingHorizontal = "FILL";
      });
    }
  }

  // ---------- 4. Filter Bar ----------
  {
    const stage = block("Filter Bar", "Đầu danh sách: tên bộ lọc đang áp dụng (chữ 13 Medium, on-frame-muted) và nút lọc mở Menu / Filter. Tên phiên bên dưới sáng hơn nhãn này (sidebar/item-text).", "Sidebar.jsx, FilterMenu.jsx");
    if (stage) {
      stage.fills = [paint("sidebar/frame")];
      const c = comp("Filter Bar", "HORIZONTAL", { counterAxisAlignItems: "CENTER", primaryAxisAlignItems: "SPACE_BETWEEN" });
      c.paddingLeft = 12; c.paddingRight = 0; fixed(c, 248, 36);
      const t = T("Tất cả", 13, 18, "Medium", "sidebar/on-frame-muted"); t.name = "Label"; c.appendChild(t);
      c.appendChild(iconButton("filter", "Frame"));
      c.description = "Nhãn bộ lọc + nút lọc (aria-haspopup=menu).";
      stage.appendChild(c);
      const lp = c.addComponentProperty("Label", "TEXT", "Tất cả"); t.componentPropertyReferences = { characters: lp };
    }
  }

  // ---------- 5. Chat Header ----------
  {
    const stage = block("Chat Header", "Không có thanh nền: tin nhắn cuộn lên nhạt dần rồi biến mất ở mép trên (dải mờ từ nền vùng chat). Máy tính: nút ⋮ (tùy chọn phiên đang mở). Điện thoại: nút menu, nút cuộc trò chuyện mới và ⋮. Tên phiên chỉ có cho trình đọc màn hình (h1 ẩn).", "ChatPane.jsx");
    if (stage) {
      const comps = [];
      for (const device of ["Desktop", "Mobile"]) {
        const mobile = device === "Mobile";
        const c = comp(`Device=${device}`, "HORIZONTAL", { itemSpacing: 4, counterAxisAlignItems: "CENTER" });
        c.paddingLeft = c.paddingRight = mobile ? 12 : 24;
        fixed(c, mobile ? 375 : 760, 64); fadeDown(c);
        if (mobile) c.appendChild(iconButton("menu"));
        const sp = AL("HORIZONTAL", { name: "Spacer" }); c.appendChild(sp); sp.layoutGrow = 1;
        if (mobile) c.appendChild(iconButton("edit"));
        c.appendChild(iconButton("more"));
        comps.push(c);
      }
      makeSet(stage, "Chat Header", comps, "Header của ChatPane.jsx. Trên iPhone có thêm lề an toàn phía trên (safe-area).", { dir: "VERTICAL", gap: 24, align: "MIN" });
    }
  }

  // ---------- 6. Message ----------
  {
    const stage = block("Message", "Tin của người dùng: bong bóng hồng thương hiệu, góc dưới phải nhọn 6px, chỉ có giờ gửi nằm dưới (không avatar: bên phải luôn là người dùng). Hỏi tiếp: phần trích nằm trên bong bóng, vạch đỏ bên trái, icon ↩, tối đa 2 dòng; bôi đen thì là nguyên văn đoạn chọn, trả lời cả câu trả lời thì là dàn ý (các tiêu đề nối bằng ·). Không có dòng tiêu đề “Trả lời GeoAgent”. Tin của bot: dòng tên + giờ, thẻ trắng viền bubble-edge, góc trên trái nhọn, có tiêu đề, đoạn văn, danh sách chấm đỏ và bảng; bên dưới là Answer Footer.", "ChatPane.jsx, MessageContent.jsx");
    if (stage) {
      stage.counterAxisAlignItems = "MIN";
      const u = comp("Message / User", "VERTICAL", { itemSpacing: 6, counterAxisAlignItems: "MAX" });
      fixedWidth(u, 392);
      // Đoạn trích (blockquote): vạch trái quote/bar, chữ quote/text cỡ nhỏ, tối đa 2 dòng; ẩn khi không trả lời
      const q = AL("HORIZONTAL", { name: "Quote", itemSpacing: 6, counterAxisAlignItems: "MIN" }); q.paddingLeft = 10; q.paddingRight = 12; q.paddingTop = q.paddingBottom = 6;
      q.fills = [paint("surface/surface-2")]; q.topLeftRadius = q.bottomLeftRadius = 0; q.setBoundVariable("topRightRadius", V["radius/lg"]); q.setBoundVariable("bottomRightRadius", V["radius/lg"]);
      q.strokes = [paint("text/link")]; q.strokeLeftWeight = 2; q.strokeTopWeight = q.strokeRightWeight = q.strokeBottomWeight = 0; q.strokeAlign = "INSIDE";
      u.appendChild(q); q.layoutSizingHorizontal = "FILL";
      const qt = TX("Thuế TNDN phải nộp 3,66 tỷ tương ứng với thu nhập tính thuế 18,31 tỷ × 20%.", "Body/Small", "text/ink-2"); qt.name = "Quote text";
      q.appendChild(icon("reply", 14, "text/ink-2")); q.appendChild(qt); wrapText(qt); qt.textTruncation = "ENDING"; qt.maxLines = 2;
      const b = AL("HORIZONTAL", { name: "Bubble" }); b.paddingLeft = b.paddingRight = 16; b.paddingTop = b.paddingBottom = 10;
      b.fills = [paint("brand/brand-soft")]; radii(b, "radius/bubble", "radius/bubble", "radius/bubble-tip", "radius/bubble");
      u.appendChild(b); b.layoutSizingHorizontal = "FILL";
      const ut = TX("Phân tích nghĩa vụ thuế năm 2025 và so sánh với 2024.", "Body/Bubble"); ut.name = "Text";
      b.appendChild(ut); wrapText(ut);
      const meta = AL("HORIZONTAL", { name: "Meta", itemSpacing: 8, counterAxisAlignItems: "CENTER" }); u.appendChild(meta);
      const tm = TX("09:12", "Caption/Default", "text/ink-2"); tm.name = "Time"; meta.appendChild(tm);
      stage.appendChild(u);
      u.description = "Tin của người dùng (tối đa 75% bề rộng cột trên máy tính, 85% trên điện thoại). Reply = có phần trích: nguyên văn đoạn bôi đen, hoặc dàn ý khi trả lời cả câu trả lời. Gửi lỗi: thay dòng giờ bằng Status Message / Send failed.";
      const tp = u.addComponentProperty("Text", "TEXT", ut.characters);
      const tt = u.addComponentProperty("Time", "TEXT", "09:12");
      const rp = u.addComponentProperty("Reply", "BOOLEAN", false);
      const qp = u.addComponentProperty("Quote", "TEXT", qt.characters);
      ut.componentPropertyReferences = { characters: tp }; tm.componentPropertyReferences = { characters: tt };
      q.componentPropertyReferences = { visible: rp }; qt.componentPropertyReferences = { characters: qp };
      // Ví dụ bật Reply: tin trả lời một đoạn trong câu trả lời trước
      const ur = u.createInstance(); ur.name = "Message / User (Reply)";
      ur.setProperties({ [rp]: true, [tp]: "Giải thích kỹ hơn phần này" }); stage.appendChild(ur);
      // Ví dụ trả lời cả câu trả lời: phần trích là dàn ý (toPreview trong answerText.js)
      const ua = u.createInstance(); ua.name = "Message / User (Reply answer)";
      ua.setProperties({ [rp]: true, [qp]: "1. Thuế GTGT · 2. Thuế TNDN · 3. Tổng thuế phải nộp cả năm · 4. So sánh với 2024", [tp]: "Giải thích kỹ phần TNDN" }); stage.appendChild(ua);

      const m = comp("Message / Bot", "VERTICAL", { itemSpacing: 8 });
      const hr = AL("HORIZONTAL", { name: "Sender", itemSpacing: 8, counterAxisAlignItems: "CENTER" }); m.appendChild(hr);
      hr.appendChild(variant("Bot Avatar", "Size=28"));
      const sn = TX("GeoAgent", "Label/Small"); sn.name = "Sender name"; hr.appendChild(sn);
      const bt = TX("09:12", "Caption/Default", "text/ink-2"); bt.name = "Time"; hr.appendChild(bt);
      const card = AL("VERTICAL", { name: "Bubble", itemSpacing: 12 }); card.paddingLeft = card.paddingRight = 20; card.paddingTop = card.paddingBottom = 16;
      card.fills = [paint("surface/surface")]; stroke(card, "border/bubble-edge"); radii(card, "radius/bubble-tip", "radius/bubble", "radius/bubble", "radius/bubble");
      shadow(card, "Shadow/Bot bubble");
      m.appendChild(card); fixedWidth(m, 640); fill(card);
      const h3 = TX("Nhận xét", "Heading/Message heading"); card.appendChild(h3); wrapText(h3);
      const p = TX("Tổng thuế phải nộp giảm 36% so với năm trước, trong khi:", "Body/Message"); card.appendChild(p); wrapText(p);
      const list = AL("VERTICAL", { name: "List", itemSpacing: 4 }); card.appendChild(list); fill(list);
      for (const it of ["Doanh thu tăng 525%", "Lợi nhuận kế toán tăng 11,6%"]) {
        const li = AL("HORIZONTAL", { name: "Item", itemSpacing: 10, counterAxisAlignItems: "MIN" }); list.appendChild(li); fill(li);
        const d = figma.createFrame(); d.name = "Marker"; d.resize(6, 24); d.fills = [];
        const dot = figma.createEllipse(); dot.resize(5, 5); dot.x = 0; dot.y = 10; dot.fills = [paint("brand/brand")]; d.appendChild(dot);
        li.appendChild(d);
        const lt = TX(it, "Body/Message"); li.appendChild(lt); wrapText(lt);
      }
      stage.appendChild(m);
      m.description = "Câu trả lời của bot (MessageContent.jsx): tiêu đề, đoạn văn, danh sách, bảng, link nguồn. Chữ đậm và link [nhãn](https://…) trong đoạn văn.";
      const bp = m.addComponentProperty("Time", "TEXT", "09:12");
      bt.componentPropertyReferences = { characters: bp };

      const ty = comp("Typing Indicator", "HORIZONTAL", { itemSpacing: 12, counterAxisAlignItems: "CENTER" });
      ty.appendChild(variant("Bot Avatar", "Size=28"));
      const dots = AL("HORIZONTAL", { name: "Dots", itemSpacing: 6, counterAxisAlignItems: "CENTER" }); ty.appendChild(dots);
      [1, 0.6, 0.3].forEach((o) => { const e = figma.createEllipse(); e.resize(6, 6); e.fills = [paint("text/ink-2")]; e.opacity = o; dots.appendChild(e); });
      ty.description = "Bot đang trả lời: 3 chấm nhấp nháy lệch nhau 200ms (role=status). Tắt chuyển động khi người dùng chọn giảm chuyển động.";
      stage.appendChild(ty);
    }
  }

  // ---------- 7. Answer Footer ----------
  {
    const stage = block("Answer Footer", "Dưới mỗi câu trả lời. Có bảng hoặc dẫn link: lưu ý kiểm tra (link nguồn đã nằm ngay trong câu trả lời). Luôn có nút Trả lời (hỏi tiếp về cả câu trả lời: ô soạn tin hiện dàn ý các tiêu đề, toàn văn gửi kèm cho AI; cách làm bằng bàn phím cho bôi đen / vuốt để trả lời) và Sao chép (bảng sao chép dạng Tab, dán vào Excel thành ô); có bảng thì thêm Tải bảng (CSV). Nút chỉ có icon 20 trong ô 36 (cảm ứng 44), tên ở tooltip; xong thì icon đổi thành dấu tích 2 giây.", "AnswerFooter.jsx");
    if (stage) {
      const c = comp("Answer Footer", "VERTICAL", { itemSpacing: 6 });
      c.paddingLeft = 4; fixedWidth(c, 640);
      const note = AL("HORIZONTAL", { name: "Note", itemSpacing: 6, counterAxisAlignItems: "MIN" }); c.appendChild(note); fill(note);
      note.appendChild(icon("info", 14, "text/ink-2"));
      const nt = T("GeoAgent có thể sai. Kiểm tra lại với văn bản gốc trước khi kê khai.", 12, 16, "Regular", "text/ink-2"); note.appendChild(nt); wrapText(nt);
      const act = AL("HORIZONTAL", { name: "Actions", itemSpacing: 2 }); c.appendChild(act);
      act.appendChild(iconButton("reply")); act.appendChild(iconButton("copy")); act.appendChild(iconButton("download"));
      c.description = "AnswerFooter.jsx: <AnswerFooter blocks={m.blocks} title={…} onReply={replyTo} />. Câu trả lời không có bảng chỉ còn Trả lời và Sao chép.";
      stage.appendChild(c);
    }
  }

  // ---------- 8. Data Table ----------
  {
    const stage = block("Data Table", "Bảng trong câu trả lời: chỉ đường kẻ ngang, cột đầu căn trái, cột số căn phải với chữ số đều nhau. Bảng rộng thì cuộn ngang trong khung, không làm vỡ trang.", "MessageContent.jsx › DataTable");
    if (stage) {
      const c = comp("Data Table", "VERTICAL");
      const rows = [["Loại thuế", "2024", "2025", "Biến động"], ["GTGT phải nộp", "0", "0", "—"], ["TNDN phải nộp", "5,70 tỷ", "3,66 tỷ", "-36%"], ["Tổng thuế", "5,70 tỷ", "3,66 tỷ", "-36%"]];
      const widths = [160, 96, 96, 104];
      rows.forEach((r, i) => {
        const row = AL("HORIZONTAL", { name: i === 0 ? "Head" : "Row " + i }); c.appendChild(row);
        bottomRule(row, i === 0 ? "border/line" : "border/rule");
        r.forEach((cell, j) => {
          const cf = AL("HORIZONTAL", { name: "Cell", primaryAxisAlignItems: j === 0 ? "MIN" : "MAX" });
          cf.paddingLeft = j === 0 ? 0 : 12; cf.paddingRight = j === r.length - 1 ? 0 : (j === 0 ? 24 : 12);
          cf.paddingTop = i === 0 ? 2 : 8; cf.paddingBottom = i === 0 ? 6 : 8;
          row.appendChild(cf); cf.primaryAxisSizingMode = "FIXED"; cf.resize(widths[j], cf.height);
          cf.appendChild(i === 0 ? TX(cell, "Caption/Table head", "text/ink-2") : TX(cell, "Body/Default"));
        });
      });
      c.description = "Bảng dữ liệu (role=region, focus được để cuộn ngang bằng bàn phím).";
      stage.appendChild(c);
    }
  }

  // ---------- 9. Composer ----------
  {
    const stage = block("Composer", "Ô soạn tin dính đáy khung chat: bo 28, viền line-strong, bóng Composer, cao tối thiểu 56. Trái: nút + mở menu đính kèm (Máy ảnh, Thư viện ảnh, Tệp đính kèm). Phải: micro; khi đã gõ, nút gửi đỏ xuất hiện và micro dịch sang trái. Hỏi tiếp (Reply, Reply answer): thẻ trong khung, phía trên ô nhập, không có dòng tiêu đề (nền surface-2, vạch đỏ 3px, icon ↩, tối đa 2 dòng, nút ✕ hoặc Esc để bỏ). Bôi đen: nguyên văn đoạn chọn; cả câu trả lời: dàn ý các tiêu đề. Mất mạng: dòng báo phía trên ô, vẫn gõ được; tin gửi lúc đó hiện Chưa gửi được + Thử lại. Enter gửi, Shift+Enter xuống dòng.", "Composer.jsx");
    if (stage) {
      const comps = [];
      for (const state of ["Empty", "Typing", "Reply", "Reply answer", "Offline"]) {
        const c = comp(`State=${state}`, "VERTICAL", { itemSpacing: 8 });
        fixedWidth(c, 640);
        if (state === "Offline") {
          const n = AL("HORIZONTAL", { name: "Notice", itemSpacing: 8, counterAxisAlignItems: "CENTER" }); n.paddingLeft = 8; c.appendChild(n);
          n.appendChild(icon("warning", 16, "text/danger"));
          const nt = TX("Mất kết nối mạng. Tin nhắn chưa gửi được cho đến khi có mạng lại.", "Body/Small", "text/ink-2"); n.appendChild(nt); fill(n); wrapText(nt);
        }
        // Khung ngoài (viền, bóng) xếp dọc: đoạn trích (khi trả lời) rồi hàng nhập, như Composer.jsx
        const box = AL("VERTICAL", { name: "Box", itemSpacing: 4 });
        box.paddingLeft = box.paddingRight = 8; box.paddingTop = box.paddingBottom = 8;
        radius(box, "radius/composer"); box.fills = [paint("surface/surface")]; shadow(box, "Shadow/Composer"); stroke(box, "border/line-strong", 1);
        c.appendChild(box); box.layoutSizingHorizontal = "FILL";
        if (state === "Reply" || state === "Reply answer") {
          // Thẻ hỏi tiếp (Composer.jsx): bo rounded-bubble, nền quote, vạch 3px tròn đầu, icon ↩ 14 thẳng dòng đầu,
          // nội dung tối đa 2 dòng, nút ✕ 32 (cảm ứng 40). Không có dòng tiêu đề.
          const q = AL("HORIZONTAL", { name: "Quote", itemSpacing: 12, counterAxisAlignItems: "CENTER" });
          q.paddingLeft = 12; q.paddingRight = 6; q.paddingTop = q.paddingBottom = 8;
          q.fills = [paint("surface/surface-2")]; radius(q, "radius/bubble");
          box.appendChild(q); q.layoutSizingHorizontal = "FILL";
          const bar = figma.createRectangle(); bar.name = "Bar"; bar.resize(3, 20); bar.cornerRadius = 2; bar.fills = [paint("text/link")];
          q.appendChild(bar); bar.layoutAlign = "STRETCH";
          const body = AL("HORIZONTAL", { name: "Content", itemSpacing: 6, counterAxisAlignItems: "MIN" }); q.appendChild(body); body.layoutGrow = 1; body.layoutSizingHorizontal = "FILL";
          // Icon 14 trong ô cao 18 (= dòng chữ Body/Small) để thẳng dòng đầu, như mt-0.5 trong code
          const riBox = AL("HORIZONTAL", { name: "Icon", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" }); fixed(riBox, 14, 18);
          riBox.appendChild(icon("reply", 14, "text/ink-2")); body.appendChild(riBox);
          const qt = TX(state === "Reply" ? "Thuế TNDN phải nộp 3,66 tỷ tương ứng với thu nhập tính thuế 18,31 tỷ × 20%." : "1. Thuế GTGT · 2. Thuế TNDN · 3. Tổng thuế phải nộp cả năm · 4. So sánh với 2024", "Body/Small", "text/ink-2"); qt.name = "Quote text";
          body.appendChild(qt); wrapText(qt); qt.textTruncation = "ENDING"; qt.maxLines = 2;
          const x = AL("HORIZONTAL", { name: "Bỏ trích dẫn (Esc)", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" });
          fixed(x, 32, 32); radius(x, "radius/full"); x.appendChild(icon("close", 16, "text/ink-2")); q.appendChild(x);
        }
        const rowIn = AL("HORIZONTAL", { name: "Input row", itemSpacing: 4, counterAxisAlignItems: "MAX" });
        box.appendChild(rowIn); rowIn.layoutSizingHorizontal = "FILL";
        const clip = variant("Round Button", "Type=Ghost, State=Default");
        { const k = Object.keys(clip.componentProperties).find((x) => x.split("#")[0] === "Icon"); if (k) clip.setProperties({ [k]: iconComp("plus").id }); }
        rowIn.appendChild(clip);
        const field = AL("HORIZONTAL", { name: "Field", counterAxisAlignItems: "CENTER" }); field.paddingLeft = field.paddingRight = 4; field.paddingTop = field.paddingBottom = 8;
        rowIn.appendChild(field); field.layoutGrow = 1; field.layoutSizingHorizontal = "FILL"; field.layoutSizingVertical = "HUG";
        const typed = state === "Typing" || state === "Reply" || state === "Reply answer";
        const t = TX(state === "Typing" ? "Hạn nộp hồ sơ quyết toán thuế TNDN là khi nào?" : state === "Reply" ? "Giải thích kỹ hơn phần này" : state === "Reply answer" ? "Giải thích kỹ phần TNDN" : "Hỏi GeoAgent", "Body/Input", typed ? "text/ink" : "text/ink-2"); t.name = "Text";
        field.appendChild(t); wrapText(t);
        const mic = variant("Round Button", "Type=Ghost, State=Default");
        { const k = Object.keys(mic.componentProperties).find((x) => x.split("#")[0] === "Icon"); if (k) mic.setProperties({ [k]: iconComp("microphone").id }); }
        rowIn.appendChild(mic);
        if (typed) rowIn.appendChild(variant("Round Button", "Type=Send, State=Default"));
        comps.push(c);
      }
      makeSet(stage, "Composer", comps, "Composer.jsx. Ô nhập tự giãn tối đa 8 dòng. State=Reply: hỏi tiếp về đoạn bôi đen (nguyên văn). State=Reply answer: hỏi tiếp về cả câu trả lời (dàn ý các tiêu đề; không có tiêu đề thì đoạn văn đầu).", { dir: "VERTICAL", gap: 24, align: "MIN" });
    }
  }

  // ---------- 10. Status Message ----------
  {
    const stage = block("Status Message", "Thông báo lỗi ngay tại chỗ, icon cảnh báo + chữ text/danger (đỏ trên nền sáng, đỏ nhạt trên nền tối, đều đạt 4.5:1). Send failed: dưới tin của người dùng, có nút Thử lại (tắt khi chưa có mạng). Login error: trên nút Đăng nhập (role=alert).", "ChatPane.jsx, Welcome.jsx");
    if (stage) {
      const comps = [];
      for (const type of ["Send failed", "Login error"]) {
        const c = comp(`Type=${type}`, "HORIZONTAL", { itemSpacing: 8, counterAxisAlignItems: "CENTER" });
        if (type === "Send failed") {
          c.appendChild(icon("warning", 14, "text/danger"));
          c.appendChild(T("Chưa gửi được: mất kết nối mạng.", 12, 16, "Regular", "text/danger"));
          const r = AL("HORIZONTAL", { name: "Retry", itemSpacing: 4, counterAxisAlignItems: "CENTER" }); r.paddingLeft = r.paddingRight = 8; r.counterAxisSizingMode = "FIXED"; r.resize(r.width, 32); c.appendChild(r);
          r.appendChild(icon("retry", 14, "text/danger")); r.appendChild(T("Thử lại", 12, 16, "Medium", "text/danger"));
        } else {
          c.counterAxisAlignItems = "MIN"; fixedWidth(c, 340);
          c.appendChild(icon("warning", 16, "text/danger"));
          const t = T("Không kết nối được máy chủ. Kiểm tra mạng rồi đăng nhập lại.", 14, 20, "Regular", "text/danger"); c.appendChild(t); wrapText(t);
        }
        comps.push(c);
      }
      makeSet(stage, "Status Message", comps, "Thông báo lỗi (gửi tin, đăng nhập). Dòng mất mạng nằm trong Composer / Offline.", { dir: "VERTICAL", gap: 16, align: "MIN" });
    }
  }

  // ---------- 11. Dialog ----------
  {
    const stage = block("Dialog", "Hộp thoại modal gốc (dialog showModal): khóa trang, giữ focus, Esc hoặc bấm ra ngoài để hủy, đóng xong trả focus về nút đã mở. Xóa: focus mặc định ở Hủy. Đổi tên (từ header): ô nhập chọn sẵn tên cũ, Enter để lưu.", "ConversationDialogs.jsx");
    if (stage) {
      const comps = [];
      for (const type of ["Delete", "Rename"]) {
        const c = comp(`Type=${type}`, "VERTICAL", { itemSpacing: 0 });
        pad(c, 20, 20); fixedWidth(c, 384); c.fills = [paint("surface/surface")]; stroke(c, "border/line"); radius(c, "radius/2xl"); shadow(c, "Shadow/Login card");
        const h = TX(type === "Delete" ? "Xóa phiên chat?" : "Đổi tên phiên chat", "Heading/Chat title"); c.appendChild(h); wrapText(h);
        const gap = (px) => { const g = figma.createFrame(); g.name = "Gap"; g.resize(1, px); g.fills = []; return g; };
        if (type === "Delete") {
          c.appendChild(gap(8));
          const d = TX("“Kiểm tra số dư tài khoản 131” và toàn bộ tin nhắn trong phiên sẽ bị xóa. Không thể hoàn tác.", "Body/Default", "text/ink-2"); c.appendChild(d); wrapText(d);
        } else {
          c.appendChild(gap(16));
          const inp = AL("HORIZONTAL", { name: "Input", counterAxisAlignItems: "CENTER" }); inp.paddingLeft = inp.paddingRight = 12;
          inp.counterAxisSizingMode = "FIXED"; inp.resize(inp.width, 44); radius(inp, "radius/xl"); stroke(inp, "state/focus", 2);
          c.appendChild(inp); inp.layoutSizingHorizontal = "FILL";
          const v = TX("Phân tích nghĩa vụ thuế 2025 so với 2024", "Body/Default"); inp.appendChild(v); oneLine(v);
        }
        c.appendChild(gap(20));
        const row = AL("HORIZONTAL", { name: "Actions", itemSpacing: 8, primaryAxisAlignItems: "MAX" }); c.appendChild(row); row.layoutSizingHorizontal = "FILL";
        row.appendChild(pill("Hủy", "secondary")); row.appendChild(pill(type === "Delete" ? "Xóa" : "Lưu", "primary"));
        comps.push(c);
      }
      makeSet(stage, "Dialog", comps, "Hộp thoại xóa / đổi tên phiên chat (DeleteDialog, RenameDialog).", { gap: 32, align: "MIN" });
    }
  }

  // ---------- 12. Empty State ----------
  {
    const stage = block("Empty State", "Phiên mới (bấm Cuộc trò chuyện mới): lời mời và 3 câu hỏi gợi ý về thuế/kế toán, bấm là gửi luôn. Câu hỏi đầu tiên thành tên phiên trong danh sách.", "ChatPane.jsx");
    if (stage) {
      const c = comp("Empty State", "VERTICAL", { itemSpacing: 20 });
      fixedWidth(c, 576);
      const head = AL("HORIZONTAL", { name: "Heading", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); c.appendChild(head);
      head.appendChild(tryVariant("Bot Avatar", ["Size=36", "Size=28"]));
      head.appendChild(TX("Bạn cần GeoAgent hỗ trợ việc gì?", "Display/Welcome title"));
      for (const q of ["So sánh nghĩa vụ thuế TNDN năm 2025 với 2024", "Hạn nộp hồ sơ quyết toán thuế TNDN là khi nào?", "Giải thích cách tính thuế GTGT phải nộp theo phương pháp khấu trừ"]) {
        const s = AL("HORIZONTAL", { name: "Suggestion", counterAxisAlignItems: "CENTER" }); s.paddingLeft = s.paddingRight = 16; s.paddingTop = s.paddingBottom = 12;
        s.fills = [paint("surface/surface")]; stroke(s, "border/bubble-edge"); radius(s, "radius/2xl");
        c.appendChild(s); s.layoutSizingHorizontal = "FILL";
        const t = TX(q, "Body/Default"); s.appendChild(t); wrapText(t);
      }
      c.description = "Trạng thái rỗng của ChatPane (SUGGESTIONS).";
      stage.appendChild(c);
    }
  }

  // ---------- 13. Mẫu ghép ----------
  let patSec = root.findChild((n) => n.name === "06 Pattern");
  if (!patSec) {
    patSec = AL("VERTICAL", { name: "06 Pattern", itemSpacing: 48 }); patSec.paddingLeft = patSec.paddingRight = 96;
    root.appendChild(patSec); fill(patSec);
    const head = AL("VERTICAL", { name: "Section header", itemSpacing: 8 }); patSec.appendChild(head); fill(head);
    head.appendChild(T("06  Mẫu ghép", 32, 40, "Bold", "text/ink", "Plus Jakarta Sans"));
    const hd = T("Các component ghép thành màn hình thật: thẻ đăng nhập, sidebar và màn chat trên máy tính. Dùng làm điểm bắt đầu khi thiết kế màn mới.", 15, 24, "Regular", "text/ink-2");
    head.appendChild(hd); hd.textAutoResize = "HEIGHT"; hd.resize(880, hd.height);
    const rl = figma.createRectangle(); rl.resize(100, 1); rl.fills = [paint("border/line")]; head.appendChild(rl); rl.layoutSizingHorizontal = "FILL";

    const row = AL("HORIZONTAL", { name: "Screens", itemSpacing: 48, counterAxisAlignItems: "MIN", layoutWrap: "WRAP", counterAxisSpacing: 48 }); patSec.appendChild(row); fill(row);
    const label = (frame, text) => { const w = AL("VERTICAL", { name: text, itemSpacing: 12 }); w.appendChild(T(text, 16, 24, "Semi Bold")); w.appendChild(frame); row.appendChild(w); };

    // Thẻ đăng nhập trên nền đỏ
    const login = figma.createFrame(); login.name = "Login"; login.fills = [paint("sidebar/frame")];
    login.layoutMode = "VERTICAL"; login.primaryAxisSizingMode = "FIXED"; login.counterAxisSizingMode = "FIXED"; login.resize(560, 640);
    login.primaryAxisAlignItems = "CENTER"; login.counterAxisAlignItems = "CENTER"; login.cornerRadius = 16; login.clipsContent = true;
    const cardL = AL("VERTICAL", { name: "Welcome Card", itemSpacing: 0, counterAxisAlignItems: "CENTER" });
    cardL.paddingLeft = cardL.paddingRight = 40; cardL.paddingTop = 36; cardL.paddingBottom = 24;
    cardL.fills = [paint("surface/surface")]; radius(cardL, "radius/2xl"); shadow(cardL, "Shadow/Login card");
    login.appendChild(cardL); cardL.counterAxisSizingMode = "FIXED"; cardL.resize(420, cardL.height);
    cardL.appendChild(emblem(72));
    const gap = (h) => { const s = figma.createFrame(); s.name = "Gap"; s.resize(1, h); s.fills = []; return s; };
    cardL.appendChild(gap(20));
    const wt = TX("Chào mừng tới GeoAgent", "Display/Welcome title"); wt.textAlignHorizontal = "CENTER"; cardL.appendChild(wt);
    cardL.appendChild(gap(8));
    const ws = TX("Trợ lý AI cho nghiệp vụ thuế và kế toán.", "Body/Default", "text/ink-2"); ws.textAlignHorizontal = "CENTER"; cardL.appendChild(ws); wrapText(ws);
    cardL.appendChild(gap(28));
    const btn = variant("Button / Primary", "State=Default"); cardL.appendChild(btn); btn.layoutSizingHorizontal = "FILL";
    cardL.appendChild(gap(20));
    const foot = AL("HORIZONTAL", { name: "Footer", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" }); foot.paddingTop = 16;
    foot.strokes = [paint("border/rule")]; foot.strokeTopWeight = 1; foot.strokeBottomWeight = 0; foot.strokeLeftWeight = 0; foot.strokeRightWeight = 0;
    cardL.appendChild(foot); fill(foot);
    const run = AL("HORIZONTAL", { name: "Powered by", itemSpacing: 6, counterAxisAlignItems: "CENTER" }); foot.appendChild(run);
    run.appendChild(TX("Vận hành trên", "Body/Small", "text/ink-2"));
    const gotix = figma.createNodeFromSvg('<svg xmlns="http://www.w3.org/2000/svg" width="56" height="24" viewBox="0 0 793 340"><path fill="#1d1416" d="M10,9 L34,9 L34,2 L2,2 L2,338 L34,338 L34,331 L10,331 Z"/><path fill="#1d1416" d="M783,331 L759,331 L759,338 L791,338 L791,2 L759,2 L759,9 L783,9 Z"/></svg>');
    gotix.name = "gotix"; gotix.fills = [];
    for (const v of gotix.findAll((x) => x.type === "VECTOR")) v.fills = [paint("text/ink")];
    const gw = T("gotix", 15.5, 24, "Black"); gw.letterSpacing = { unit: "PIXELS", value: -0.4 }; gotix.appendChild(gw);
    gw.x = Math.round((56 - gw.width) / 2); gw.y = 0;
    run.appendChild(gotix);
    label(login, "Đăng nhập");

    // Sidebar
    const side = AL("VERTICAL", { name: "Sidebar", itemSpacing: 0 }); side.fills = [paint("sidebar/frame")]; side.cornerRadius = 16; side.clipsContent = true;
    side.primaryAxisSizingMode = "FIXED"; side.counterAxisSizingMode = "FIXED"; side.resize(264, 760);
    const brand = AL("HORIZONTAL", { name: "Brand", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); brand.paddingLeft = brand.paddingRight = 16;
    side.appendChild(brand); fill(brand); brand.counterAxisSizingMode = "FIXED"; brand.resize(264, 64);
    brand.appendChild(emblem(32));
    const bcol = AL("VERTICAL", { name: "Name" }); brand.appendChild(bcol);
    bcol.appendChild(TX("GeoAgent", "Heading/Brand", "sidebar/on-frame"));
    bcol.appendChild(TX("Trợ lý AI thông minh", "Caption/Default", "sidebar/on-frame-muted"));
    const nb = AL("HORIZONTAL", { name: "New chat", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); nb.paddingLeft = 20; nb.paddingRight = 16;
    side.appendChild(nb); nb.counterAxisSizingMode = "FIXED"; nb.resize(nb.width, 36);
    nb.appendChild(icon("edit", 18, "sidebar/on-frame"));
    nb.appendChild(T("Cuộc trò chuyện mới", 13, 18, "Medium", "sidebar/on-frame"));
    const sw = AL("HORIZONTAL", { name: "Search" }); sw.paddingLeft = sw.paddingRight = 12; sw.paddingTop = 8; side.appendChild(sw); fill(sw);
    const sf = variant("Search Field", "State=Empty"); sw.appendChild(sf); sf.layoutSizingHorizontal = "FILL";
    const fw = AL("HORIZONTAL", { name: "Filter" }); fw.paddingLeft = 8; fw.paddingRight = 8; fw.paddingTop = 12; side.appendChild(fw); fill(fw);
    const fbar = compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Filter Bar").createInstance(); fw.appendChild(fbar); fbar.layoutSizingHorizontal = "FILL";
    const list = AL("VERTICAL", { name: "List", itemSpacing: 2 }); list.paddingLeft = list.paddingRight = 8; list.paddingTop = list.paddingBottom = 8;
    side.appendChild(list); fill(list); list.layoutGrow = 1;
    const convs = [["Phân tích nghĩa vụ thuế 2025 so với 2024", "Selected", "No", true], ["Kiểm tra số dư tài khoản 131", "Default", "Yes", false], ["Kiểm thử bản cập nhật mới", "Default", "No", true], ["Hạn nộp hồ sơ quyết toán thuế TNDN", "Hover", "No", false]];
    for (const [topic, st, un, fav] of convs) { const it = variant("Conversation Item", `State=${st}, Unread=${un}`); setProp(it, "Topic", topic); setProp(it, "Favorite", fav); list.appendChild(it); it.layoutSizingHorizontal = "FILL"; }
    const me = AL("HORIZONTAL", { name: "User (mở Menu / Account)", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); me.paddingLeft = me.paddingRight = 16; me.paddingTop = me.paddingBottom = 12;
    me.strokes = [paint("sidebar/divider")]; me.strokeTopWeight = 1; me.strokeBottomWeight = 0; me.strokeLeftWeight = 0; me.strokeRightWeight = 0;
    side.appendChild(me); fill(me);
    me.appendChild(avatar("Frame", 28, "N"));
    me.appendChild(T("Nguyễn Minh Quân", 13, 18, "Medium", "sidebar/on-frame"));
    label(side, "Sidebar");

    // Màn chat máy tính
    const app = AL("HORIZONTAL", { name: "Desktop chat", itemSpacing: 0 }); app.cornerRadius = 16; app.clipsContent = true;
    app.primaryAxisSizingMode = "FIXED"; app.counterAxisSizingMode = "FIXED"; app.resize(1280, 800);
    app.fills = [paint("surface/canvas")]; stroke(app, "border/rule");
    const s2 = side.clone(); s2.cornerRadius = 0; app.appendChild(s2); s2.layoutSizingVertical = "FILL";
    const pane = AL("VERTICAL", { name: "Chat pane", itemSpacing: 0 }); app.appendChild(pane); pane.layoutSizingHorizontal = "FILL"; pane.layoutSizingVertical = "FILL";
    const hdr = variant("Chat Header", "Device=Desktop"); pane.appendChild(hdr); hdr.layoutSizingHorizontal = "FILL";
    const msgs = AL("VERTICAL", { name: "Messages", itemSpacing: 32 }); msgs.paddingLeft = msgs.paddingRight = 72; msgs.paddingTop = 24; msgs.paddingBottom = 16;
    pane.appendChild(msgs); msgs.layoutSizingHorizontal = "FILL"; msgs.layoutSizingVertical = "FILL";
    const um = (compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Message / User")).createInstance();
    msgs.appendChild(um); um.layoutAlign = "MAX";
    const bm = (compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Message / Bot")).createInstance();
    msgs.appendChild(bm); bm.layoutSizingHorizontal = "FILL";
    const af = compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Answer Footer").createInstance(); msgs.appendChild(af); af.layoutSizingHorizontal = "FILL";
    const ti = (compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Typing Indicator")).createInstance(); msgs.appendChild(ti);
    const cw = AL("HORIZONTAL", { name: "Composer area" }); cw.paddingLeft = cw.paddingRight = 72; cw.paddingTop = 8; cw.paddingBottom = 20;
    pane.appendChild(cw); cw.layoutSizingHorizontal = "FILL";
    // Đang trả lời câu trả lời phía trên: đoạn trích trong ô soạn tin (bôi đen → Hỏi GeoAgent, hoặc nút Trả lời)
    const cp = variant("Composer", "State=Reply"); cw.appendChild(cp); cp.layoutSizingHorizontal = "FILL";
    const appWrap = AL("VERTICAL", { name: "Màn chat (máy tính)", itemSpacing: 12 }); appWrap.appendChild(T("Màn chat (máy tính)", 16, 24, "Semi Bold")); appWrap.appendChild(app);
    patSec.appendChild(appWrap);
    log.push("+ Mẫu ghép: Đăng nhập, Sidebar, Màn chat");

    // ===== Điện thoại (375 × 812, iPhone có tai thỏ): theo code mobile của app
    if (!FX["Shadow/Drawer"]) {
      const e = figma.createEffectStyle(); e.name = "Shadow/Drawer"; e.description = "Ngăn kéo danh sách trên điện thoại (8px 0 32px, 18%)";
      e.effects = [{ type: "DROP_SHADOW", color: { r: 29 / 255, g: 20 / 255, b: 22 / 255, a: 0.18 }, offset: { x: 8, y: 0 }, radius: 32, spread: 0, visible: true, blendMode: "NORMAL" }];
      FX["Shadow/Drawer"] = e;
    }
    const W = 375, H = 812, SAFE_TOP = 47, SAFE_BOTTOM = 34;
    const phone = (name, bg) => {
      const f = figma.createFrame(); f.name = name;
      f.layoutMode = "VERTICAL"; f.primaryAxisSizingMode = "FIXED"; f.counterAxisSizingMode = "FIXED"; f.resize(W, H);
      f.fills = [paint(bg)]; f.cornerRadius = 40; f.clipsContent = true; stroke(f, "border/line");
      return f;
    };
    // Thanh trạng thái iOS nằm trong vùng lề an toàn trên (code: pt-[var(--safe-top)])
    const statusBar = (onDark) => {
      const s = AL("HORIZONTAL", { name: "Status bar (safe area)", primaryAxisAlignItems: "SPACE_BETWEEN", counterAxisAlignItems: "CENTER" });
      s.paddingLeft = 36; s.paddingRight = 28; s.counterAxisSizingMode = "FIXED"; s.resize(W, SAFE_TOP); s.primaryAxisSizingMode = "FIXED";
      const ink = onDark ? "sidebar/on-frame" : "text/ink";
      s.appendChild(T("9:41", 16, 20, "Semi Bold", ink));
      const bat = figma.createFrame(); bat.name = "Battery"; bat.resize(25, 12); bat.cornerRadius = 4; bat.fills = []; stroke(bat, ink, 1);
      const lvl = figma.createRectangle(); lvl.resize(19, 8); lvl.x = 3; lvl.y = 2; lvl.cornerRadius = 2; lvl.fills = [paint(ink)]; bat.appendChild(lvl);
      s.appendChild(bat);
      return s;
    };
    const homeBar = (onDark) => {
      const h = AL("HORIZONTAL", { name: "Home indicator (safe area)", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "MAX" });
      h.paddingBottom = 8; h.counterAxisSizingMode = "FIXED"; h.resize(W, SAFE_BOTTOM); h.primaryAxisSizingMode = "FIXED";
      const pill = figma.createRectangle(); pill.name = "Pill"; pill.resize(134, 5); pill.cornerRadius = 3; pill.fills = [paint(onDark ? "sidebar/on-frame" : "text/ink")];
      h.appendChild(pill);
      return h;
    };

    const mRow = AL("HORIZONTAL", { name: "Mobile screens", itemSpacing: 48, counterAxisAlignItems: "MIN", layoutWrap: "WRAP", counterAxisSpacing: 48 });
    const mWrap = AL("VERTICAL", { name: "Điện thoại", itemSpacing: 12 }); patSec.appendChild(mWrap); fill(mWrap);
    mWrap.appendChild(T("Điện thoại (375 × 812)", 20, 28, "Semi Bold"));
    const mNote = T("Dưới 768 px: sidebar thành ngăn kéo mở từ nút menu; header chỉ có nút menu, cuộc trò chuyện mới và ⋮ nổi trên dải mờ. Lề an toàn trên 47 px và dưới 34 px (iPhone có tai thỏ). Bấm liên kết trong câu trả lời: trang web mở trong app, khung chat thành tấm nổi ở dưới (kéo đổi chiều cao, thu gọn thành mép tấm ở đáy). Trên iPhone thật chữ hiển thị bằng SF Pro (code dùng -apple-system); bản vẽ dùng Inter.", 14, 22, "Regular", "text/ink-2");
    mWrap.appendChild(mNote); mNote.textAutoResize = "HEIGHT"; mNote.resize(880, mNote.height);
    mWrap.appendChild(mRow); fill(mRow);
    const mLabel = (frame, text) => { const w = AL("VERTICAL", { name: text, itemSpacing: 12 }); w.appendChild(T(text, 16, 24, "Semi Bold")); w.appendChild(frame); mRow.appendChild(w); };

    // 1. Đăng nhập: thẻ rộng 100% − 32px, lề trong 24px (px-6)
    const mLogin = phone("Mobile / Login", "sidebar/frame");
    mLogin.appendChild(statusBar(true));
    const mBody = AL("VERTICAL", { name: "Body", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" });
    mLogin.appendChild(mBody); mBody.layoutSizingHorizontal = "FILL"; mBody.layoutSizingVertical = "FILL";
    const mCard = cardL.clone(); mBody.appendChild(mCard);
    mCard.paddingLeft = mCard.paddingRight = 24; mCard.resize(W - 32, mCard.height);
    mLogin.appendChild(homeBar(true));
    mLabel(mLogin, "Đăng nhập (điện thoại)");

    // 2. Màn chat: header điện thoại, tin nhắn lề 16 (px-4), bóng bot lề 16/14, ô soạn lề 32 (px-8)
    const buildMobileChat = (name) => {
      const f = phone(name, "surface/canvas");
      const top = statusBar(false); top.fills = [paint("surface/surface")]; f.appendChild(top);
      const h = variant("Chat Header", "Device=Mobile"); f.appendChild(h); h.layoutSizingHorizontal = "FILL";
      const ms = AL("VERTICAL", { name: "Messages", itemSpacing: 32 }); ms.paddingLeft = ms.paddingRight = 16; ms.paddingTop = 16; ms.paddingBottom = 0;
      f.appendChild(ms); ms.layoutSizingHorizontal = "FILL"; ms.layoutSizingVertical = "FILL"; ms.clipsContent = true;
      const u = compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Message / User").createInstance();
      ms.appendChild(u); u.layoutAlign = "MAX";
      u.resize(Math.round((W - 32) * 0.85), u.height); // tối đa 85% cột (max-w-[85%])
      const b = compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Message / Bot").createInstance();
      ms.appendChild(b); b.layoutSizingHorizontal = "FILL";
      const af2 = compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Answer Footer").createInstance(); ms.appendChild(af2); af2.layoutSizingHorizontal = "FILL";
      const bub = b.findOne((n) => n.name === "Bubble"); if (bub) { bub.paddingLeft = bub.paddingRight = 16; bub.paddingTop = bub.paddingBottom = 14; }
      // Tin nhắn chạy tới đáy màn; ô soạn tin và thanh home nổi phía trên
      floatComposer(f, SAFE_BOTTOM);
      const hb = homeBar(false); f.appendChild(hb); hb.layoutPositioning = "ABSOLUTE"; hb.x = 0; hb.y = H - SAFE_BOTTOM;
      return f;
    };
    const mChat = buildMobileChat("Mobile / Chat");
    mLabel(mChat, "Màn chat (điện thoại)");

    // 3. Ngăn kéo: rộng 86% (tối đa 340), lớp phủ 40%, bóng 8px 0 32px, có nút đóng
    const mDrawer = buildMobileChat("Mobile / Drawer open");
    const scrim = figma.createRectangle(); scrim.name = "Scrim"; scrim.fills = [paint("surface/scrim")];
    mDrawer.appendChild(scrim); scrim.layoutPositioning = "ABSOLUTE"; scrim.x = 0; scrim.y = 0; scrim.resize(W, H);
    // Ngăn kéo dựng riêng theo cỡ cảm ứng của Sidebar.jsx (pointer-coarse:): chữ 15/20 (Body/Sidebar touch),
    // icon 20, hàng và ô tìm kiếm cao 44, nút lọc/⋮ 40. Không có rê chuột: nút ⋮ luôn hiện trên mọi phiên.
    const DW = Math.min(340, Math.round(W * 0.86));
    const dr = AL("VERTICAL", { name: "Drawer", itemSpacing: 0 }); dr.fills = [paint("sidebar/frame")]; dr.clipsContent = true;
    mDrawer.appendChild(dr); dr.layoutPositioning = "ABSOLUTE"; dr.x = 0; dr.y = 0; fixed(dr, DW, H);
    dr.paddingTop = SAFE_TOP; dr.paddingBottom = SAFE_BOTTOM; shadow(dr, "Shadow/Drawer");
    const touchBtn = (name, iconName, color) => {
      const b = AL("HORIZONTAL", { name, primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" });
      fixed(b, 40, 40); radius(b, "radius/full"); b.appendChild(icon(iconName, 20, color)); return b;
    };
    const touchText = (chars, color, weight) => {
      const t = weight ? T(chars, 15, 20, weight, color) : TX(chars, "Body/Sidebar touch", color);
      return t;
    };
    // Thương hiệu + nút đóng
    const dBrand = AL("HORIZONTAL", { name: "Brand", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); dBrand.paddingLeft = 16; dBrand.paddingRight = 12;
    dr.appendChild(dBrand); fill(dBrand); dBrand.counterAxisSizingMode = "FIXED"; dBrand.resize(DW, 64);
    dBrand.appendChild(emblem(32));
    const dName = AL("VERTICAL", { name: "Name" }); dBrand.appendChild(dName); fill(dName);
    dName.appendChild(TX("GeoAgent", "Heading/Brand", "sidebar/on-frame"));
    dName.appendChild(TX("Trợ lý AI thông minh", "Caption/Default", "sidebar/on-frame-muted"));
    dBrand.appendChild(touchBtn("Close (Đóng danh sách hội thoại)", "close", "sidebar/on-frame-muted"));
    // Cuộc trò chuyện mới: h-11, icon 20, chữ 15 Medium
    const dNewWrap = AL("HORIZONTAL", { name: "New chat" }); dNewWrap.paddingLeft = dNewWrap.paddingRight = 8; dr.appendChild(dNewWrap); fill(dNewWrap);
    const dNew = AL("HORIZONTAL", { name: "Button", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); dNew.paddingLeft = 12; dNew.paddingRight = 16;
    dNewWrap.appendChild(dNew); dNew.counterAxisSizingMode = "FIXED"; dNew.resize(dNew.width, 44);
    dNew.appendChild(icon("edit", 20, "sidebar/on-frame"));
    dNew.appendChild(touchText("Cuộc trò chuyện mới", "sidebar/on-frame", "Medium"));
    // Ô tìm kiếm: h-11, chữ 15
    const dSearchWrap = AL("HORIZONTAL", { name: "Search" }); dSearchWrap.paddingLeft = dSearchWrap.paddingRight = 12; dSearchWrap.paddingTop = 8; dr.appendChild(dSearchWrap); fill(dSearchWrap);
    const dSearch = AL("HORIZONTAL", { name: "Search Field (cảm ứng)", counterAxisAlignItems: "CENTER" }); dSearch.paddingLeft = dSearch.paddingRight = 16;
    dSearchWrap.appendChild(dSearch); fill(dSearch); dSearch.counterAxisSizingMode = "FIXED"; dSearch.resize(dSearch.width, 44); fill(dSearch);
    dSearch.fills = [paint("sidebar/frame-sunken")]; stroke(dSearch, "sidebar/frame-edge"); radius(dSearch, "radius/full");
    const dPh = touchText("Tìm hội thoại", "sidebar/on-frame-muted"); dSearch.appendChild(dPh); oneLine(dPh);
    // Nhãn bộ lọc + nút lọc 40
    const dFilter = AL("HORIZONTAL", { name: "Filter", counterAxisAlignItems: "CENTER", primaryAxisAlignItems: "SPACE_BETWEEN" }); dFilter.paddingLeft = 20; dFilter.paddingRight = 8; dFilter.paddingTop = 12;
    dr.appendChild(dFilter); fill(dFilter);
    dFilter.appendChild(touchText("Tất cả", "sidebar/on-frame-muted", "Medium"));
    dFilter.appendChild(touchBtn("Filter (Lọc)", "filter", "sidebar/on-frame-muted"));
    // Danh sách: hàng min-h-11, chữ 15, sao 16, chấm 8, nút ⋮ 40 luôn hiện
    const dList = AL("VERTICAL", { name: "List", itemSpacing: 2 }); dList.paddingLeft = dList.paddingRight = 8; dList.paddingTop = dList.paddingBottom = 8;
    dr.appendChild(dList); fill(dList); dList.layoutGrow = 1;
    const dConvs = [["Phân tích nghĩa vụ thuế 2025 so với 2024", true, false, true], ["Kiểm tra số dư tài khoản 131", false, true, false], ["Kiểm thử bản cập nhật mới", false, false, true], ["Hạn nộp hồ sơ quyết toán thuế TNDN", false, false, false]];
    for (const [topic, sel, unread, fav] of dConvs) {
      const r = AL("HORIZONTAL", { name: "Conversation Item (cảm ứng)" + (sel ? " · Selected" : unread ? " · Unread" : ""), itemSpacing: 8, counterAxisAlignItems: "CENTER" });
      r.paddingLeft = 12; r.paddingRight = 4; dList.appendChild(r); fill(r); r.counterAxisSizingMode = "FIXED"; r.resize(r.width, 44); fill(r); radius(r, "radius/full");
      r.fills = sel ? [paint("sidebar/frame-active")] : [];
      const ink = sel ? "sidebar/on-frame-active" : "sidebar/on-frame";
      const t = unread ? touchText(topic, ink, "Semi Bold") : touchText(topic, ink); t.name = "Topic"; r.appendChild(t); oneLine(t);
      if (fav) { const star = icon("favorite", 16, ink); star.name = "Favorite"; r.appendChild(star); for (const n of star.findAll((x) => "fills" in x && x.type !== "INSTANCE")) n.fills = [paint(ink)]; }
      if (unread) { const dot = figma.createEllipse(); dot.name = "Unread dot"; dot.resize(8, 8); dot.fills = [paint("brand/gold")]; r.appendChild(dot); }
      r.appendChild(touchBtn("More (Tùy chọn)", "more", sel ? "sidebar/on-frame-active-muted" : "sidebar/on-frame-muted"));
    }
    // Người dùng: avatar 28, tên 15 Medium
    const dMe = AL("HORIZONTAL", { name: "User (mở Menu / Account)", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); dMe.paddingLeft = dMe.paddingRight = 16; dMe.paddingTop = dMe.paddingBottom = 14;
    dMe.strokes = [paint("sidebar/divider")]; dMe.strokeTopWeight = 1; dMe.strokeBottomWeight = 0; dMe.strokeLeftWeight = 0; dMe.strokeRightWeight = 0;
    dr.appendChild(dMe); fill(dMe);
    dMe.appendChild(avatar("Frame", 28, "N"));
    dMe.appendChild(touchText("Nguyễn Minh Quân", "sidebar/on-frame", "Medium"));
    mLabel(mDrawer, "Danh sách mở (ngăn kéo)");

    // 4–5. Mở liên kết trong câu trả lời (MobileWebPane.jsx + ChatPane.jsx, CSS .chat-workspace[data-web-active]):
    // header chat ẩn, trang web chiếm cả màn; thanh trên cao 48 (tên miền, mở tab mới, đóng).
    // Khung chat là tấm nổi đè lên phần dưới trang (không co iframe), cao 56% (kéo được tới 68%, kéo xuống dưới 14% thì thu gọn).
    // Thu gọn: mép tấm (avatar + "Mở lại cuộc trò chuyện") ở đáy, bấm để mở lại khung chat.
    const buildMobileWeb = (name, chatOpen) => {
      const f = phone(name, "surface/surface");
      const top = statusBar(false); top.fills = [paint("surface/surface")]; f.appendChild(top);
      const bar = AL("HORIZONTAL", { name: "Web bar", itemSpacing: 4, counterAxisAlignItems: "CENTER" }); bar.paddingLeft = 16; bar.paddingRight = 8;
      f.appendChild(bar); fill(bar); bar.counterAxisSizingMode = "FIXED"; bar.resize(W, 48); fill(bar); bottomRule(bar, "border/rule");
      const host = T("vi.wikipedia.org", 13, 18, "Medium", "text/ink"); host.name = "Host"; bar.appendChild(host); oneLine(host);
      for (const [nm, ic] of [["Open (Mở website trong tab mới)", "external-link"], ["Close (Đóng khung web)", "close"]]) {
        const b = AL("HORIZONTAL", { name: nm, primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" }); fixed(b, 44, 44); radius(b, "radius/lg");
        b.appendChild(icon(ic, 20, "text/ink-2")); bar.appendChild(b);
      }
      // Trang nhúng (iframe của bên thứ ba): chỉ phác khối nội dung, không vẽ lại giao diện trang thật
      const page = AL("VERTICAL", { name: "Embedded page (iframe)", itemSpacing: 12 }); page.paddingLeft = page.paddingRight = 20; page.paddingTop = 24;
      page.fills = [paint("surface/surface")]; page.clipsContent = true;
      // Trang của bên thứ ba hiển thị theo giao diện sáng của chính nó (iframe color-scheme: light), kể cả khi app ở giao diện tối
      if (DARK_STATUS.collection) page.setExplicitVariableModeForCollection(DARK_STATUS.collection, DARK_STATUS.collection.modes[0].modeId);
      f.appendChild(page); fill(page); page.layoutSizingVertical = "FILL";
      const pt = T("Thuế giá trị gia tăng", 26, 32, "Semi Bold", "text/ink"); page.appendChild(pt); wrapText(pt);
      for (const w of [1, 0.92, 0.97, 0.6, 0, 1, 0.88, 0.95, 0.7, 0, 1, 0.9, 0.8]) {
        const ln = figma.createRectangle(); ln.name = w ? "Text line" : "Gap"; ln.resize(Math.round((W - 40) * (w || 1)), w ? 10 : 4); ln.cornerRadius = 5;
        ln.fills = w ? [paint("border/line")] : []; page.appendChild(ln);
      }
      if (chatOpen) {
        const SH = Math.round(H * 0.56);
        const sheet = AL("VERTICAL", { name: "Chat sheet (56%)", itemSpacing: 0 }); sheet.fills = [paint("surface/canvas")]; sheet.clipsContent = true;
        f.appendChild(sheet); sheet.layoutPositioning = "ABSOLUTE"; sheet.x = 0; sheet.y = H - SH; fixed(sheet, W, SH);
        sheet.setBoundVariable("topLeftRadius", V["radius/bubble"]); sheet.setBoundVariable("topRightRadius", V["radius/bubble"]);
        sheet.strokes = [paint("border/line-strong")]; sheet.strokeAlign = "INSIDE"; sheet.strokeTopWeight = 1; sheet.strokeLeftWeight = 1; sheet.strokeRightWeight = 1; sheet.strokeBottomWeight = 0;
        // Đầu tấm: tay kéo (kéo lên/xuống, phím mũi tên) + nút thu gọn
        const head = AL("HORIZONTAL", { name: "Sheet heading", counterAxisAlignItems: "CENTER" }); head.paddingLeft = 44;
        sheet.appendChild(head); fill(head); head.counterAxisSizingMode = "FIXED"; head.resize(W, 48); fill(head);
        const handle = AL("HORIZONTAL", { name: "Handle (kéo đổi chiều cao)", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" });
        head.appendChild(handle); handle.layoutGrow = 1; handle.counterAxisSizingMode = "FIXED"; handle.resize(handle.width, 44); handle.layoutGrow = 1;
        const grip = figma.createRectangle(); grip.name = "Grip"; grip.resize(32, 4); grip.cornerRadius = 2; grip.fills = [paint("text/ink-2")]; handle.appendChild(grip);
        const cb = AL("HORIZONTAL", { name: "Collapse (Thu gọn khung trò chuyện)", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" }); fixed(cb, 44, 44); radius(cb, "radius/lg");
        cb.appendChild(icon("chevron-down", 20, "text/ink-2")); head.appendChild(cb);
        // Thân: tin nhắn cuộn, ô soạn tin dính đáy (nền đặc từ giữa ô soạn trở xuống, chữ không lọt ra dưới ô)
        const ms = AL("VERTICAL", { name: "Messages", itemSpacing: 32 }); ms.paddingLeft = ms.paddingRight = 16; ms.paddingTop = 16;
        sheet.appendChild(ms); fill(ms); ms.layoutSizingVertical = "FILL"; ms.clipsContent = true;
        const u = compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Message / User").createInstance();
        ms.appendChild(u); u.layoutAlign = "MAX"; u.resize(Math.round((W - 32) * 0.85), u.height);
        const b = compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Message / Bot").createInstance();
        ms.appendChild(b); b.layoutSizingHorizontal = "FILL";
        const bub = b.findOne((n) => n.name === "Bubble"); if (bub) { bub.paddingLeft = bub.paddingRight = 16; bub.paddingTop = bub.paddingBottom = 14; }
        floatComposer(sheet, SAFE_BOTTOM);
      } else {
        // Thu gọn: mép tấm cùng chất liệu với khung chat lúc mở (nền chat, bo góc trên, viền, vạch kéo),
        // avatar + "Mở lại cuộc trò chuyện" + mũi tên lên; cao 64 + lề an toàn dưới, nổi đè lên đáy trang web
        const PH = 64 + SAFE_BOTTOM;
        const peek = AL("VERTICAL", { name: "Chat peek (bấm để mở khung chat)", itemSpacing: 8, counterAxisAlignItems: "CENTER" });
        peek.paddingLeft = peek.paddingRight = 16; peek.paddingTop = 8; peek.paddingBottom = 12 + SAFE_BOTTOM; peek.fills = [paint("surface/canvas")];
        f.appendChild(peek); peek.layoutPositioning = "ABSOLUTE"; peek.x = 0; peek.y = H - PH; fixed(peek, W, PH);
        peek.setBoundVariable("topLeftRadius", V["radius/bubble"]); peek.setBoundVariable("topRightRadius", V["radius/bubble"]);
        peek.strokes = [paint("border/line-strong")]; peek.strokeAlign = "INSIDE"; peek.strokeTopWeight = 1; peek.strokeLeftWeight = 1; peek.strokeRightWeight = 1; peek.strokeBottomWeight = 0;
        shadow(peek, "Shadow/Composer");
        const pg = figma.createRectangle(); pg.name = "Grip"; pg.resize(32, 4); pg.cornerRadius = 2; pg.fills = [paint("text/ink-2")]; peek.appendChild(pg);
        const pr = AL("HORIZONTAL", { name: "Row", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); peek.appendChild(pr); fill(pr);
        pr.appendChild(variant("Bot Avatar", "Size=28"));
        const pl = T("Mở lại cuộc trò chuyện", 13, 18, "Medium", "text/ink"); pl.name = "Label"; pr.appendChild(pl); oneLine(pl);
        pr.appendChild(icon("chevron-up", 20, "text/ink-2"));
      }
      // Thanh home của iPhone nằm đè lên đáy (khung chat đã chừa lề an toàn dưới)
      const hb = homeBar(false); f.appendChild(hb); hb.layoutPositioning = "ABSOLUTE"; hb.x = 0; hb.y = H - SAFE_BOTTOM;
      return f;
    };
    const mWeb = buildMobileWeb("Mobile / Web open", true);
    mLabel(mWeb, "Mở trang web (khung chat mở)");
    const mWebBar = buildMobileWeb("Mobile / Web (chat thu gọn)", false);
    mLabel(mWebBar, "Mở trang web (chat thu gọn)");
    log.push("+ Điện thoại: Đăng nhập, Màn chat, Ngăn kéo, Trang web");

    // Giao diện tối: bản sao các màn điện thoại, đặt mode Dark cho bộ GeoAgent / Semantic
    if (DARK_STATUS.modeId) {
      const darkRow = AL("HORIZONTAL", { name: "Mobile screens (dark)", itemSpacing: 48, counterAxisAlignItems: "MIN", layoutWrap: "WRAP", counterAxisSpacing: 48 });
      mWrap.appendChild(T("Giao diện tối", 16, 24, "Semi Bold")); mWrap.appendChild(darkRow); fill(darkRow);
      for (const [src, label] of [[mLogin, "Đăng nhập (tối)"], [mChat, "Màn chat (tối)"], [mDrawer, "Ngăn kéo (tối)"], [mWeb, "Trang web (tối)"]]) {
        const f = src.clone(); f.name = src.name + " (dark)";
        try { f.setExplicitVariableModeForCollection(DARK_STATUS.collection, DARK_STATUS.modeId); }
        catch (e) { DARK_STATUS.error = "Không đặt được mode Dark cho khung: " + (e.message || e); }
        const w = AL("VERTICAL", { name: label, itemSpacing: 12 }); w.appendChild(T(label, 16, 24, "Semi Bold")); w.appendChild(f); darkRow.appendChild(w);
      }
      log.push("+ Điện thoại (tối)");
    }
  }

  // Cách dùng trong code (React + Tailwind) ghi vào mô tả từng component: dev mở Inspect là thấy
  for (const [name, doc] of Object.entries(REACT_DOC)) {
    for (const n of root.findAll((x) => (x.type === "COMPONENT_SET" || (x.type === "COMPONENT" && x.parent.type !== "COMPONENT_SET")) && x.name === name)) n.description = doc;
  }

  await tiers(root, V, vars, paint, T);
  await linkStyles();
  await buildDarkCopy(page, root);
  figma.viewport.scrollAndZoomIntoView([root]);
  return { report: await qa(page, root, await figma.variables.getLocalVariablesAsync()), tokens: await exportTokens() };
}

// Icon thêm vào bộ icon sau lần dựng đầu (lấy từ public/geoagent-icons/*.svg). Plugin tạo component nếu file Figma chưa có.
// Icon đã bỏ khỏi bộ icon (src/icons/icon-data.js): plugin xóa component tương ứng trong Figma
const ICON_REMOVED = ["phone"];
// Bộ icon dạng variant (thuộc tính "Icon"). Tên cũ đặt tay trong Figma được đổi về tên này.
const ICON_SET = "Icon";
const ICON_SET_OLD = ["Icon table"];
const ICON_SVG = {
  // Icon dùng ở ô soạn tin (nút +) và màn mở trang web (06 Pattern); bỏ qua nếu bộ icon đã có
  "plus": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h14\"></path><path d=\"M12 5v14\"></path></svg>",
  "chevron-up": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m18 15-6-6-6 6\"></path></svg>",
  "chevron-down": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m6 9 6 6 6-6\"></path></svg>",
  "external-link": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 3h6v6\"></path><path d=\"M10 14 21 3\"></path><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"></path></svg>",
  "filter": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 5h20\"></path><path d=\"M6 12h12\"></path><path d=\"M9 19h6\"></path></svg>",
  "unread": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12.7 3H4a2 2 0 0 0-2 2v16.286a.71.71 0 0 0 1.212.502l2.202-2.202A2 2 0 0 1 6.828 19H20a2 2 0 0 0 2-2v-4.7\"></path><circle cx=\"19\" cy=\"6\" r=\"3\"></circle></svg>",
  "rename": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"></path><path d=\"m15 5 4 4\"></path></svg>",
  "delete": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 11v6\"></path><path d=\"M14 11v6\"></path><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\"></path><path d=\"M3 6h18\"></path><path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\"></path></svg>",
  "sign-out": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m16 17 5-5-5-5\"></path><path d=\"M21 12H9\"></path><path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"></path></svg>",
  "reply": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 18v-2a4 4 0 0 0-4-4H4\"></path><path d=\"m9 17-5-5 5-5\"></path></svg>\n",
  "temporary-chat": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 3h2\"></path><path d=\"M16 19h-2\"></path><path d=\"M2 12v-2\"></path><path d=\"M2 16v5.286a.71.71 0 0 0 1.212.502l1.149-1.149\"></path><path d=\"M20 19a2 2 0 0 0 2-2v-1\"></path><path d=\"M22 10v2\"></path><path d=\"M22 6V5a2 2 0 0 0-2-2\"></path><path d=\"M4 3a2 2 0 0 0-2 2v1\"></path><path d=\"M8 19h2\"></path><path d=\"M8 3h2\"></path></svg>",
  "camera": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z\"></path><circle cx=\"12\" cy=\"13\" r=\"3\"></circle></svg>",
  "image": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" ry=\"2\"></rect><circle cx=\"9\" cy=\"9\" r=\"2\"></circle><path d=\"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21\"></path></svg>",
};
// Dấu hiệu GeoAgent (Icon/assistant) theo logo: chữ G khối ôm bong bóng hội thoại, hai mắt, ăng-ten.
// Lấy từ public/geoagent-icons/assistant.svg (currentColor → đen). Plugin thay hình bên trong component có sẵn,
// nên mọi instance (Bot Avatar, Typing Indicator…) đổi theo mà không phải đặt lại.
const ASSISTANT_SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"#000000\" stroke=\"none\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" d=\"M292 112A164 164 0 1 0 418.8 252H362V308A40 40 0 0 1 322 348H252L186 392 198 340A40 40 0 0 1 170 302V234A40 40 0 0 1 214 194H292Z\"/><rect fill=\"#000000\" stroke=\"none\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" x=\"207\" y=\"256\" width=\"36\" height=\"36\" rx=\"8\"/><rect fill=\"#000000\" stroke=\"none\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" x=\"267\" y=\"256\" width=\"36\" height=\"36\" rx=\"8\"/><path fill=\"none\" stroke=\"#000000\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" d=\"M294 116 336 76\" stroke-width=\"16\" stroke-linecap=\"round\"/><circle fill=\"#000000\" stroke=\"none\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" cx=\"340\" cy=\"72\" r=\"18\"/></svg>\n";
const ASSISTANT_REV = "brand-1";
// Logo đầy đủ (public/app/logo.svg), viết lại không dùng mask để Figma nhập đúng: hình chữ G là một đường khép kín
// (vòng tròn trừ khe phải trên và bong bóng), cùng hình với dấu hiệu Icon/assistant.
const LOGO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">'
  + '<rect width="512" height="512" rx="112" fill="#da251e"/>'
  + '<path fill="#fed11f" d="M292 112A164 164 0 1 0 418.8 252H362V308A40 40 0 0 1 322 348H252L186 392 198 340A40 40 0 0 1 170 302V234A40 40 0 0 1 214 194H292Z"/>'
  + '<path d="M294 116 336 76" fill="none" stroke="#fed11f" stroke-width="16" stroke-linecap="round"/>'
  + '<circle cx="340" cy="72" r="18" fill="#fff8f2"/>'
  + '<rect x="207" y="256" width="36" height="36" rx="8" fill="#fed11f"/>'
  + '<rect x="267" y="256" width="36" height="36" rx="8" fill="#fed11f"/>'
  + '</svg>';

// ---------- Figma ↔ code ----------
// Kiểu chữ Figma → token và class. Tên "Nhóm/Vai trò" quyết định tất cả: "Body/Message" → typography.body.message →
// class text-body-message; vai trò "Default" bỏ khỏi class ("Body/Default" → text-body). Chỉ style trong danh sách này
// được xuất thành token typography.
const TEXT_STYLES = [
  "Display/Welcome title",
  "Heading/Brand", "Heading/Chat title", "Heading/Message heading",
  "Body/Message", "Body/Bubble", "Body/Input", "Body/Lead", "Body/Default", "Body/Small", "Body/Sidebar touch",
  "Label/Button", "Label/List title", "Label/List title unread", "Label/Small",
  "Caption/Default", "Caption/Table head",
  "Settings/Label", "Settings/Label desktop", "Settings/Value desktop",
  "Settings/Secondary", "Settings/Secondary desktop", "Settings/Group", "Settings/Group desktop",
];
const textPath = (name) => name.split("/").map((x) => x.trim().toLowerCase().replace(/\s+/g, "-"));
const textKey = (name) => textPath(name).filter((x, i, a) => !(i === a.length - 1 && i > 0 && x === "default")).join("-");
const TEXT_KEY = Object.fromEntries(TEXT_STYLES.map((n) => [n, textKey(n)]));
const TEXT_CODE = Object.assign(
  Object.fromEntries(Object.entries(TEXT_KEY).map(([k, v]) => [k, (k === "Heading/Brand" ? "font-heading " : "") + "text-" + v])),
  // Chưa đọc: code giữ độ đậm 650 (font-unread), Figma chỉ có Semi Bold 600
  { "Label/List title unread": "text-label-list-title font-unread" }
);
const EFFECT_CODE = { "Shadow/Composer": "composer", "Shadow/Bot bubble": "bubble", "Shadow/Floating button": "float", "Shadow/Login card": "card", "Shadow/Drawer": "drawer" };
const RADIUS_ORDER = ["lg", "xl", "2xl", "bubble", "bubble-tip", "composer"];
const RADIUS_DESC = { lg: "rounded-lg: nút icon, chọn ngôn ngữ", xl: "rounded-xl: nút chính", "2xl": "rounded-2xl: thẻ đăng nhập, mục sidebar", bubble: "Bong bóng tin", "bubble-tip": "Góc nhọn của bong bóng (phía người gửi)", composer: "Ô soạn tin" };

const REACT_DOC = {
  "Icon Button": "React: <IconButton label=\"Mở danh sách hội thoại\" tone=\"sheet\"><MenuIcon /></IconButton> (src/components/ui/IconButton.jsx).\nTone=Sheet → tone=\"sheet\" (mặc định, trên nền trắng) · Tone=Frame → tone=\"frame\" (trên sidebar đỏ).\nState chỉ là trạng thái CSS (hover, focus-visible), không phải prop. Icon: đổi bằng component icon tương ứng trong icons.jsx.",
  "Button / Primary": "Markup trong Welcome.jsx: <button data-login-button className=\"flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-button-primary-bg text-label-button text-button-primary-label hover:bg-button-primary-bg-hover active:bg-button-primary-bg-pressed\"><SignInIcon size={18} />Đăng nhập</button>",
  "Round Button": "Composer.jsx. Type=Send: size-10 rounded-full bg-composer-send-bg text-composer-send-icon hover:bg-composer-send-bg-hover. Type=Ghost: nút đính kèm và micro (size-10 rounded-full text-composer-icon hover:bg-composer-icon-bg-hover hover:text-composer-icon-hover).",
  "Scroll Button": "ChatPane.jsx › <ScrollButton label=\"Lên đầu hội thoại\" onClick={fn} disabled={atTop}><ChevronUp /></ScrollButton>. size-9 rounded-full border-scroll-button-border bg-scroll-button-bg shadow-float; ẩn khi disabled. Chỉ trên máy tính.",
  "Avatar": "React: <Avatar name=\"Nguyễn Minh Quân\" size={28} tone=\"frame\" /> (ui.jsx).\nTone=Red/Amber/Teal/Violet: KHÔNG truyền tone, code tự chọn theo chữ cái đầu tên.\nTone=Frame → tone=\"frame\" (trên sidebar đỏ) · Tone=Selected → tone=\"selected\" · Size → size={…}.",
  "Bot Avatar": "React: <BotAvatar size={28} /> (ui.jsx). Nền bg-bot-avatar-bg, icon AssistantIcon màu text-bot-avatar-icon, cỡ icon = 76% avatar (dấu hiệu thương hiệu dạng khối).",
  "Conversation Item": "Sidebar.jsx (li.group/item > button[data-id] + PopupMenu ⋮). text-body-small; Default: text-sidebar-item-text hover:bg-sidebar-item-bg-hover; Selected (aria-current): bg-sidebar-item-bg-selected text-sidebar-item-text-selected; Unread: font-unread + chấm bg-sidebar-unread-dot; Favorite: <FavoriteIcon size={14} fill=\"currentColor\" />. Nút ⋮ hiện khi hover/focus-within (cảm ứng luôn hiện). Cảm ứng (pointer-coarse:): pointer-coarse:min-h-11 pointer-coarse:text-body-sidebar-touch (15/20), sao 16, nút ⋮ size-10 icon 20, pr-12; xem ngăn kéo ở 06 Pattern.",
  "Search Field": "Sidebar.jsx (label > input type=search). h-9 pointer-coarse:h-11 rounded-full border-search-border bg-search-bg px-4 text-body-small pointer-coarse:text-body-sidebar-touch; focus-within:border-search-border-focus focus-within:ring-1. Nút xóa chỉ hiện khi có chữ; Esc xóa.",
  "Menu Item": "PopupMenu.jsx: items=[{ key, label, Icon, onSelect, role?, checked? }]. Mục min-h-9 pointer-coarse:min-h-11 rounded-lg px-2.5 text-body font-medium focus:bg-menu-item-bg-hover; icon size-4 text-menu-text-muted; Checked → role=\"menuitemradio\" aria-checked + CheckIcon.",
  "Menu / Filter": "<FilterMenu options={FILTER_OPTIONS} value={filter} onChange={setFilter} /> (FilterMenu.jsx, dựng trên PopupMenu). Popover .popup-menu: min-w-44 rounded-xl border-menu-border bg-menu-bg p-1 shadow-float.",
  "Menu / Conversation": "<PopupMenu label=\"Tùy chọn cho phiên …\" icon={<MoreIcon />} items={conversationActions(c, { selected, canDelete, onUpdate, onRename, onDelete })} />, dùng ở Sidebar.jsx (từng phiên) và ChatPane.jsx (header).",
  "Menu / Account": "Settings.jsx: nút avatar + tên mở bảng; fieldset Giao diện (radio accent-menu-accent) và nút Đăng xuất (onLogout → Root.jsx về màn đăng nhập).",
  "Filter Bar": "Sidebar.jsx: <p aria-live=\"polite\" className=\"text-label-small pointer-coarse:text-body-sidebar-touch text-sidebar-text-muted\">{nhãn}</p> + <FilterMenu … /> (nút size-9 icon 18; cảm ứng size-10 icon 20).",
  "Chat Header": "ChatPane.jsx (header absolute, pointer-events-none). Dải mờ: bg-linear-to-b from-chat-header-fade from-40% to-chat-header-fade/0. Nút: IconButton menu (điện thoại), IconButton Cuộc trò chuyện mới (điện thoại), PopupMenu ⋮ (actions của phiên đang mở). h1#chat-title là sr-only.",
  "Composer": "React: <Composer onSend={(text, quote) => …} quote={{ text, key }} onClearQuote={fn} placeholder=\"Hỏi GeoAgent\" offline={!online} /> (Composer.jsx). Khung min-h-14 rounded-composer border-composer-border bg-composer-bg pl-4 shadow-composer; ô nhập text-body-input tự giãn tối đa 8 dòng; nút gửi hiện khi có chữ. Reply: thẻ rounded-bubble bg-quote-bg py-2 pr-1.5 pl-3, vạch w-[3px] rounded-full bg-quote-bar, #composer-quote = ReplyIcon 14 + chữ text-body-small text-quote-text line-clamp-2 (quote.label ?? quote.text; label = toPreview(m.blocks) khi trả lời cả câu trả lời), nút ✕ size-8 (cảm ứng size-10) text-quote-icon (Esc cũng bỏ); không có dòng tiêu đề; ô nhập aria-describedby trỏ vào đoạn trích. Offline: dòng role=status text-chat-notice-text + icon text-chat-notice-icon.",
  "Message / User": "ChatPane.jsx. Bóng: rounded-bubble rounded-br-bubble-tip bg-message-user-bg px-4 py-2.5 text-body-bubble; tối đa 75% (máy tính), 85% (điện thoại). Dưới bóng: chỉ giờ text-message-user-meta (không avatar). m.quote: <blockquote> phía trên bóng, border-l-2 border-quote-bar bg-quote-bg + ReplyIcon 14, text-body-small text-quote-text line-clamp-2, hiện m.quote.label ?? m.quote.text (dàn ý hoặc đoạn bôi đen); m.status === \"failed\" thì thay bằng Status Message / Send failed.",
  "Message / Bot": "ChatPane.jsx + <MessageContent blocks={[{ type: \"h\" | \"p\" | \"ul\" | \"table\" | \"hr\", … }]} onOpenLink={…} />. Thẻ: rounded-bubble rounded-tl-bubble-tip border-message-bot-border bg-message-bot-bg shadow-bubble; dưới thẻ là <AnswerFooter />.",
  "Answer Footer": "AnswerFooter.jsx: <AnswerFooter blocks={m.blocks} title={topic} onReply={replyTo} />. Nút: Trả lời (ReplyIcon; onReply(toQuote(blocks)) gửi toàn văn, ô soạn tin hiện toPreview(blocks)), Sao chép, Tải bảng (khi có bảng). Chữ text-answer-meta; nút icon size-9 (cảm ứng size-11), icon size-5, aria-label + title.",
  "Status Message": "Send failed: ChatPane.jsx (text-message-user-error, nút Thử lại gọi onRetry). Login error: Welcome.jsx prop error (role=alert, text-login-card-error).",
  "Dialog": "ConversationDialogs.jsx: <DeleteDialog target={{ id, topic }} onConfirm={…} onDone={…} /> · <RenameDialog target={…} onSave={…} onDone={…} />. <dialog closedby=\"any\"> showModal; w-[min(24rem,calc(100vw-2rem))] rounded-2xl border-menu-border bg-menu-bg p-5 shadow-card.",
  "Empty State": "ChatPane.jsx khi conversation.messages.length === 0: h2 text-display-welcome-title + 3 nút gợi ý (SUGGESTIONS) gọi onSend(câu hỏi).",
  "Typing Indicator": "ChatPane.jsx (prop typing). 3 chấm size-1.5 bg-chat-typing-dot animate-blink lệch 200ms; role=status; motion-reduce:animate-none.",
  "Data Table": "MessageContent block: { type: \"table\", head: [\"Loại thuế\", …], rows: [[…]] }. Đầu cột text-caption-table-head text-table-head-text border-b border-table-head-border; hàng text-body border-b border-table-row-border; cột số căn phải tabular-nums."
};

// Xuất token theo đúng cấu trúc tokens/geoagent.tokens.json (chuẩn W3C DTCG) để chạy npm run tokens
async function exportTokens() {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const all = await figma.variables.getLocalVariablesAsync();
  const byId = {}; for (const v of all) byId[v.id] = v;
  const prim = findCol(cols, "global"), sem = findCol(cols, "alias"), compCol = findCol(cols, "component"), size = cols.find((c) => c.name === "GeoAgent / Size");
  const hex = (c) => "#" + [c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
  const r4 = (x) => Math.round(x * 10000) / 10000, r3 = (x) => Math.round(x * 1000) / 1000;
  const color = (c) => (c.a == null || c.a >= 0.9995 ? hex(c) : { colorSpace: "srgb", components: [r4(Math.round(c.r * 255) / 255), r4(Math.round(c.g * 255) / 255), r4(Math.round(c.b * 255) / 255)], alpha: r3(c.a), hex: hex(c) });
  const set = (obj, path, val) => { const k = path.split("/"); let o = obj; for (const p of k.slice(0, -1)) o = o[p] = o[p] || {}; o[k[k.length - 1]] = val; };
  const css = (v) => { const m = (v.codeSyntax.WEB || "").match(/var\((--[^)]+)\)/); return m ? m[1] : null; };
  const T = { $description: "GeoAgent design tokens (chuẩn W3C DTCG), 3 tầng: global (mã màu) → alias (vai trò, có bản sáng/tối ở $extensions.geoagent.dark) → component (bộ phận của component, trỏ về alias). Sửa file này hoặc xuất lại từ plugin Figma, rồi chạy `npm run tokens`.", global: {}, alias: {}, component: {}, radius: {}, font: {}, typography: {}, fontWeight: {}, shadow: {} };
  for (const id of prim ? prim.variableIds : []) {
    const v = byId[id];
    set(T.global, v.name, { $type: "color", $value: color(Object.values(v.valuesByMode)[0]), $extensions: { geoagent: { css: css(v) || "--" + v.name.replace("/", "-"), figma: v.name } } });
  }
  for (const id of sem ? sem.variableIds : []) {
    const v = byId[id];
    if (v.resolvedType !== "COLOR") continue;
    const val = Object.values(v.valuesByMode)[0];
    const target = val && val.type === "VARIABLE_ALIAS" ? byId[val.id] : null;
    const tok = { $type: "color", $value: target ? "{global." + target.name.replace("/", ".") + "}" : color(val) };
    if (v.description) tok.$description = v.description;
    tok.$extensions = { geoagent: { css: css(v), figma: v.name } };
    // Bản tối: lấy từ mode Dark nếu có; gói Figma không cho thêm mode thì lấy từ bảng token của plugin
    const darkMode = sem.modes.find((m) => m.name === "Dark");
    const dv = darkMode ? v.valuesByMode[darkMode.modeId] : null;
    const darkName = dv && dv.type === "VARIABLE_ALIAS" && byId[dv.id] ? byId[dv.id].name : SEMANTIC_DARK[v.name];
    if (darkName) tok.$extensions.geoagent.dark = "{global." + darkName.replace("/", ".") + "}";
    set(T.alias, v.name, tok);
  }
  // Tầng 3 · Component: mỗi biến trỏ về một alias
  for (const id of compCol ? compCol.variableIds : []) {
    const v = byId[id];
    if (v.resolvedType !== "COLOR") continue;
    const val = Object.values(v.valuesByMode)[0];
    const target = val && val.type === "VARIABLE_ALIAS" ? byId[val.id] : null;
    if (!target) continue;
    const tok = { $type: "color", $value: "{alias." + target.name.replace("/", ".") + "}" };
    const desc = (v.description || "").split(" · trỏ về ")[0];
    if (desc) tok.$description = desc;
    tok.$extensions = { geoagent: { css: css(v) || "--" + v.name.replace("/", "-"), figma: v.name } };
    set(T.component, v.name, tok);
  }
  const radii = {};
  for (const id of size ? size.variableIds : []) { const v = byId[id]; if (v.name.indexOf("radius/") === 0) radii[v.name.split("/")[1]] = Object.values(v.valuesByMode)[0]; }
  for (const k of RADIUS_ORDER) if (radii[k] != null) T.radius[k] = { $type: "dimension", $value: radii[k] + "px", $description: RADIUS_DESC[k], $extensions: { geoagent: { tailwind: "rounded-" + k, figma: "radius/" + k } } };
  // Kiểu chữ tầng gốc: bộ GeoAgent / Typography (biến font/*)
  const typoCol = cols.find((c) => c.name === TYPO_COL) || size;
  const fontTok = {}, fontMeta = Object.fromEntries((TOKEN_DATA.font || []).map((f) => ["font/" + f.name, f]));
  for (const id of typoCol ? typoCol.variableIds : []) {
    const v = byId[id];
    if (v.name.indexOf("font/") !== 0) continue;
    const raw = Object.values(v.valuesByMode)[0], kind = v.name.split("/")[1], meta = fontMeta[v.name] || {};
    const tok = { $type: kind === "family" ? "fontFamily" : kind === "weight" ? "fontWeight" : "dimension", $value: kind === "size" ? raw + "px" : raw };
    const desc = (v.description || "").replace(/\.?\s*Tầng gốc: .*$/, ""); // câu chú thích plugin tự thêm
    if (desc) tok.$description = desc;
    tok.$extensions = { geoagent: Object.assign({ css: css(v) || "--" + v.name.split("/").join("-"), figma: v.name }, kind === "family" && meta.stack ? { stack: meta.stack } : {}, meta.figmaStyle ? { figmaStyle: meta.figmaStyle } : {}) };
    set(fontTok, v.name.slice(5), tok);
  }
  if (Object.keys(fontTok).length) Object.assign(T.font, { $description: "Tầng gốc của kiểu chữ: họ font, cỡ chữ, độ đậm. Kiểu chữ (typography) trỏ về đây; line-height và letter-spacing nằm riêng trong từng kiểu chữ." }, fontTok); else delete T.font;
  // Text Style gắn biến vai trò ("Body/Message/size") → đi tiếp tới biến font/* mà nó trỏ về
  const fontRef = (s, field, raw) => { const b = s.boundVariables && s.boundVariables[field]; let v = b && byId[b.id];
    for (let hop = 0; v && v.name.indexOf("font/") !== 0 && hop < 3; hop++) { const val = Object.values(v.valuesByMode)[0]; v = val && val.type === "VARIABLE_ALIAS" ? byId[val.id] : null; } return v && v.name.indexOf("font/") === 0 ? "{" + v.name.split("/").join(".") + "}" : raw; };
  const WEIGHT = { Regular: 400, Medium: 500, "Semi Bold": 600, SemiBold: 600, Bold: 700 };
  const styles = await figma.getLocalTextStylesAsync();
  for (const [figmaName, key] of Object.entries(TEXT_KEY)) {
    const s = styles.find((x) => x.name === figmaName); if (!s) continue;
    const lh = s.lineHeight.unit === "PIXELS" ? s.lineHeight.value + "px" : s.lineHeight.unit === "PERCENT" ? r4(s.lineHeight.value / 100) : "normal";
    const weight = WEIGHT[s.fontName.style] || 400;
    const value = { fontFamily: fontRef(s, "fontFamily", s.fontName.family), fontWeight: fontRef(s, "fontWeight", weight), fontSize: fontRef(s, "fontSize", s.fontSize + "px"), lineHeight: lh };
    if (s.letterSpacing && s.letterSpacing.value) value.letterSpacing = (s.letterSpacing.unit === "PERCENT" ? r4(s.letterSpacing.value / 100) + "em" : s.letterSpacing.value + "px");
    const [grp, role] = textPath(figmaName);
    T.typography[grp] = T.typography[grp] || {};
    T.typography[grp][role] = { $type: "typography", $value: value, $description: (s.description || "").split(" · Code:")[0], $extensions: { geoagent: { tailwind: TEXT_CODE[figmaName], figma: figmaName, weightInTailwind: weight !== 400 } } };
  }
  T.fontWeight.unread = { $type: "fontWeight", $value: 650, $description: "Tên hội thoại chưa đọc (Inter biến thiên; Figma dùng Semi Bold 600 vì không có 650)", $extensions: { geoagent: { tailwind: "font-unread", figma: "Label/List title unread" } } };
  const effects = await figma.getLocalEffectStylesAsync();
  for (const [figmaName, key] of Object.entries(EFFECT_CODE)) {
    const s = effects.find((x) => x.name === figmaName); if (!s) continue;
    T.shadow[key] = {
      $type: "shadow",
      $value: s.effects.filter((e) => e.type === "DROP_SHADOW").map((e) => ({ color: e.boundVariables?.color?.id && byId[e.boundVariables.color.id] ? "{alias." + byId[e.boundVariables.color.id].name.replace("/", ".") + "}" : color(e.color), offsetX: e.offset.x + "px", offsetY: e.offset.y + "px", blur: e.radius + "px", spread: (e.spread || 0) + "px" })),
      $description: (s.description || "").split(" · Code:")[0],
      $extensions: { geoagent: { tailwind: "shadow-" + key, figma: figmaName } },
    };
  }
  return JSON.stringify(T, null, 2) + "\n";
}

// ---------- Token hai tầng: Primitive (mã màu) ← Semantic (vai trò, alias) ----------
// Đổi màu cho dự án khác: chỉ sửa giá trị trong "GeoAgent / Global". Alias và Component tự theo.
// Mã màu lấy đúng từ src/index.css và code component; không màu nào trên màn hình bị đổi.
// <token-data> SINH TỰ ĐỘNG bởi npm run tokens từ tokens/geoagent.tokens.json. Không sửa tay.
const TOKEN_DATA = {"primitives":[["base/white","#ffffff"],["red/50","#f8e3e1"],["red/100","#f8e2da"],["red/150","#f6dcd6"],["red/200","#f5d6d0"],["red/250","#f2cfc6"],["red/400","#e39a90"],["red/600","#ae2f33"],["red/650","#d9251d"],["red/700","#a3141a"],["red/750","#8a1c22"],["red/800","#8a1218"],["red/850","#85101a"],["red/900","#741015"],["ember/200","#f2bcb7"],["ember/920","#4a2224"],["coral/300","#ff8a80"],["coral/350","#ff8478"],["coral/400","#ff6a5c"],["coral/500","#f2574a"],["coral/900","#4a2420"],["rose/700","#7a4b47"],["warm/25","#fff7f0"],["warm/50","#fcf8f7"],["warm/100","#f6f1ee"],["warm/150","#f5f1ee"],["warm/200","#f0e9e6"],["warm/250","#eee6e2"],["warm/300","#e7dfdb"],["warm/350","#e7ddd8"],["warm/400","#d9cdc8"],["warm/500","#9a8f8c"],["warm/550","#958884"],["warm/700","#6b5f5c"],["warm/950","#1d1416"],["dusk/50","#fbf3ec"],["dusk/300","#c9b8af"],["dusk/500","#8c756c"],["dusk/700","#4a3530"],["dusk/750","#44302b"],["dusk/800","#3d2925"],["dusk/850","#35221e"],["dusk/900","#2a1a17"],["dusk/950","#1c1210"],["gold/100","#f6ecd6"],["gold/200","#f0d595"],["gold/300","#ffd21f"],["gold/400","#e9b84a"],["gold/800","#6e4a08"],["gold/900","#45361b"],["gold/950","#3d1205"],["blue/400","#6aa9ff"],["blue/600","#1a5fd6"],["teal/50","#e3eef0"],["teal/200","#aadbe3"],["teal/800","#1f5560"],["teal/900","#1d3a40"],["violet/50","#ece6f3"],["violet/200","#d2c4ec"],["violet/800","#4e3a6e"],["violet/900","#362b49"],["alpha/warm-25-a15","#fff7f0",0.15],["alpha/warm-25-a16","#fff7f0",0.16],["alpha/warm-950-a40","#1d1416",0.4],["alpha/warm-950-a35","#1d1416",0.35],["alpha/warm-25-a35","#fff7f0",0.35],["alpha/warm-25-a50","#fff7f0",0.5],["alpha/black-a55","#000000",0.55],["alpha/warm-950-a05","#1d1416",0.05],["alpha/warm-950-a08","#1d1416",0.08],["alpha/warm-950-a18","#1d1416",0.18],["alpha/red-990-a35","#280406",0.35],["alpha/black-a28","#000000",0.28],["alpha/black-a36","#000000",0.36]],"semantic":[{"name":"brand/brand","light":"red/700","dark":"coral/400","css":"--brand","desc":"Màu thương hiệu: nút chính, nút gửi, chấm danh sách"},{"name":"brand/brand-hover","light":"red/800","dark":"coral/350","css":"--brand-hover","desc":"Nút chính khi rê chuột"},{"name":"brand/brand-pressed","light":"red/900","dark":"coral/500","css":"--brand-pressed","desc":"Nút chính khi nhấn"},{"name":"brand/brand-soft","light":"red/200","dark":"coral/900","css":"--brand-soft","desc":"Bong bóng tin của người dùng"},{"name":"brand/brand-mark","light":"red/650","dark":"red/650","css":"--brand-mark","desc":"Nền dấu hiệu thương hiệu (avatar GeoAgent): Đỏ Thuế, giống nhau ở cả hai giao diện"},{"name":"brand/mark-glyph","light":"gold/300","dark":"gold/300","css":"--brand-mark-glyph","desc":"Dấu hiệu vàng trên nền brand-mark (avatar GeoAgent): giống nhau ở cả hai giao diện"},{"name":"brand/gold","light":"gold/400","dark":"gold/300","css":"--gold","desc":"Vàng nhấn: tab đang chọn, chấm chưa đọc, icon trợ lý"},{"name":"brand/gold-ink","light":"gold/950","dark":"gold/950","css":"--gold-ink","desc":"Chữ trên nền vàng"},{"name":"sidebar/frame","light":"red/700","dark":"dusk/900","css":"--frame","desc":"Nền sidebar và màn đăng nhập"},{"name":"sidebar/frame-hover","light":"red/600","dark":"dusk/850","css":"--frame-hover","desc":"Mục sidebar khi rê chuột"},{"name":"sidebar/frame-active","light":"warm/25","dark":"coral/900","css":"--frame-active","desc":"Mục sidebar đang chọn (viên trắng ấm)"},{"name":"sidebar/frame-sunken","light":"red/850","dark":"dusk/950","css":"--frame-sunken","desc":"Ô tìm kiếm trên nền đỏ"},{"name":"sidebar/frame-edge","light":"red/400","dark":"dusk/500","css":"--frame-edge","desc":"Viền ô tìm kiếm, vạch kéo sidebar"},{"name":"sidebar/on-frame","light":"warm/25","dark":"dusk/50","css":"--on-frame","desc":"Chữ chính trên nền đỏ"},{"name":"sidebar/on-frame-muted","light":"red/250","dark":"dusk/300","css":"--on-frame-muted","desc":"Chữ phụ trên nền đỏ"},{"name":"sidebar/on-frame-muted-strong","light":"red/100","dark":"dusk/50","css":"--on-frame-muted-strong","desc":"Chữ phụ khi rê chuột"},{"name":"sidebar/on-frame-active-muted","light":"rose/700","dark":"dusk/300","css":"--on-frame-active-muted","desc":"Chữ phụ trong mục đang chọn"},{"name":"sidebar/divider","light":"alpha/warm-25-a15","dark":"alpha/warm-25-a15","css":"--divider","desc":"Đường kẻ trên nền đỏ"},{"name":"sidebar/on-frame-active","light":"red/700","dark":"coral/400","css":"--on-frame-active","desc":"Chữ trên viên sáng của mục đang chọn (tên, chữ cái avatar)"},{"name":"sidebar/scrollbar","light":"alpha/warm-25-a50","dark":"alpha/warm-25-a50","css":"--scrollbar-frame","desc":"Thanh cuộn trên sidebar đỏ"},{"name":"surface/surface","light":"base/white","dark":"dusk/900","css":"--surface","desc":"Nền trắng: header, thẻ, ô soạn tin, bóng bot"},{"name":"surface/surface-2","light":"warm/150","dark":"dusk/850","css":"--surface-2","desc":"Nền nút trung tính khi rê chuột"},{"name":"surface/raised","light":"base/white","dark":"dusk/800","css":"--surface-raised","desc":"Nền nổi trên thẻ (nút nổi cạnh đoạn đang chọn): trắng khi sáng, sáng hơn thẻ khi tối"},{"name":"surface/raised-hover","light":"warm/150","dark":"dusk/700","css":"--surface-raised-hover","desc":"Mục trên nền nổi (menu) khi rê chuột: sáng hơn nền nổi ở giao diện tối"},{"name":"surface/canvas","light":"warm/50","dark":"dusk/950","css":"--canvas","desc":"Nền vùng hội thoại"},{"name":"surface/panel","light":"warm/100","dark":"dusk/850","css":"--panel","desc":"Nút tròn trong ô soạn tin khi rê chuột"},{"name":"surface/panel-hover","light":"warm/250","dark":"dusk/800","css":"--panel-hover","desc":"Panel khi rê chuột"},{"name":"surface/panel-active","light":"warm/350","dark":"dusk/700","css":"--panel-active","desc":"Panel khi nhấn"},{"name":"surface/scrim","light":"alpha/warm-950-a40","dark":"alpha/black-a55","css":"--scrim","desc":"Lớp phủ sau ngăn kéo trên điện thoại"},{"name":"surface/scrollbar","light":"alpha/warm-950-a35","dark":"alpha/warm-25-a35","css":"--scrollbar","desc":"Thanh cuộn trên nền sáng/tối"},{"name":"text/ink","light":"warm/950","dark":"dusk/50","css":"--ink","desc":"Chữ chính"},{"name":"text/ink-2","light":"warm/700","dark":"dusk/300","css":"--ink-2","desc":"Chữ phụ, icon trung tính, giờ gửi"},{"name":"text/link","light":"red/700","dark":"coral/400","css":"--link","desc":"Chữ link trong tin nhắn (luôn kèm gạch chân)"},{"name":"text/on-brand","light":"base/white","dark":"dusk/950","css":"--on-brand","desc":"Chữ và icon trên nền thương hiệu (nút chính, nút gửi)"},{"name":"text/danger","light":"red/700","dark":"coral/300","css":"--danger","desc":"Chữ báo lỗi (gửi thất bại, đăng nhập thất bại, mất mạng)"},{"name":"border/line","light":"warm/300","dark":"dusk/750","css":"--line","desc":"Viền nhạt: nút cuộn, đầu bảng"},{"name":"border/rule","light":"warm/200","dark":"dusk/850","css":"--rule","desc":"Đường kẻ: header, hàng bảng, phân cách"},{"name":"border/line-strong","light":"warm/550","dark":"dusk/500","css":"--line-strong","desc":"Viền điều khiển (ô soạn tin), 3,42:1 trên trắng"},{"name":"border/bubble-edge","light":"warm/400","dark":"dusk/750","css":"--bubble-edge","desc":"Viền bóng tin của bot"},{"name":"state/focus","light":"blue/600","dark":"blue/400","css":"--focus","desc":"Viền focus bàn phím"},{"name":"state/offline","light":"warm/500","dark":"dusk/500","css":"--status-offline","desc":"Chấm trạng thái trên avatar"},{"name":"avatar/red-bg","light":"red/50","dark":"ember/920","css":"--avatar-red-bg","desc":"Avatar sắc 1 (nền)"},{"name":"avatar/red-fg","light":"red/750","dark":"ember/200","css":"--avatar-red-fg","desc":"Avatar sắc 1 (chữ)"},{"name":"avatar/amber-bg","light":"gold/100","dark":"gold/900","css":"--avatar-amber-bg","desc":"Avatar sắc 2 (nền)"},{"name":"avatar/amber-fg","light":"gold/800","dark":"gold/200","css":"--avatar-amber-fg","desc":"Avatar sắc 2 (chữ)"},{"name":"avatar/teal-bg","light":"teal/50","dark":"teal/900","css":"--avatar-teal-bg","desc":"Avatar sắc 3 (nền)"},{"name":"avatar/teal-fg","light":"teal/800","dark":"teal/200","css":"--avatar-teal-fg","desc":"Avatar sắc 3 (chữ)"},{"name":"avatar/violet-bg","light":"violet/50","dark":"violet/900","css":"--avatar-violet-bg","desc":"Avatar sắc 4 (nền)"},{"name":"avatar/violet-fg","light":"violet/800","dark":"violet/200","css":"--avatar-violet-fg","desc":"Avatar sắc 4 (chữ)"},{"name":"avatar/selected-bg","light":"red/150","dark":"dusk/950","css":"--avatar-selected-bg","desc":"Avatar trong mục sidebar đang chọn"},{"name":"avatar/frame-bg","light":"alpha/warm-25-a16","dark":"alpha/warm-25-a16","css":"--avatar-frame-bg","desc":"Avatar trên sidebar đỏ: trắng ấm 16%"},{"name":"shadow/soft","light":"alpha/warm-950-a05","dark":"alpha/black-a28","css":"--shadow-color-soft","desc":"Màu bóng nhẹ (bóng tin bot). Giao diện tối dùng đen đậm hơn để bóng còn thấy được trên nền tối"},{"name":"shadow/medium","light":"alpha/warm-950-a08","dark":"alpha/black-a36","css":"--shadow-color-medium","desc":"Màu bóng vừa (ô soạn tin, nút nổi, menu)"},{"name":"shadow/strong","light":"alpha/warm-950-a18","dark":"alpha/black-a55","css":"--shadow-color-strong","desc":"Màu bóng đậm (ngăn kéo trên điện thoại)"},{"name":"shadow/card","light":"alpha/red-990-a35","dark":"alpha/black-a55","css":"--shadow-color-card","desc":"Màu bóng thẻ đăng nhập trên nền đỏ"}],"component":[{"name":"focus/ring","alias":"state/focus","css":"--focus-ring","desc":"Viền focus bàn phím trên nền sáng"},{"name":"app/bg","alias":"surface/surface","css":"--app-bg","desc":"Nền ứng dụng"},{"name":"app/text","alias":"text/ink","css":"--app-text","desc":"Chữ mặc định của ứng dụng"},{"name":"sidebar/bg","alias":"sidebar/frame","css":"--sidebar-bg","desc":"Nền sidebar"},{"name":"sidebar/text","alias":"sidebar/on-frame","css":"--sidebar-text","desc":"Chữ chính trên sidebar"},{"name":"sidebar/text-muted","alias":"sidebar/on-frame-muted","css":"--sidebar-text-muted","desc":"Chữ phụ trên sidebar"},{"name":"sidebar/icon","alias":"sidebar/on-frame-muted","css":"--sidebar-icon","desc":"Icon trên sidebar"},{"name":"sidebar/item-bg-hover","alias":"sidebar/frame-hover","css":"--sidebar-item-bg-hover","desc":"Nền mục khi rê chuột"},{"name":"sidebar/item-bg-selected","alias":"sidebar/frame-active","css":"--sidebar-item-bg-selected","desc":"Nền mục đang chọn"},{"name":"sidebar/item-text","alias":"sidebar/on-frame","css":"--sidebar-item-text","desc":"Chữ tên phiên chat (đã đọc); sáng hơn nhãn bộ lọc"},{"name":"sidebar/item-text-selected","alias":"sidebar/on-frame-active","css":"--sidebar-item-text-selected","desc":"Chữ mục đang chọn"},{"name":"sidebar/divider","alias":"sidebar/divider","css":"--sidebar-divider","desc":"Đường kẻ trên sidebar"},{"name":"sidebar/focus-ring","alias":"sidebar/on-frame","css":"--sidebar-focus-ring","desc":"Viền focus trên sidebar"},{"name":"sidebar/unread-dot","alias":"brand/gold","css":"--sidebar-unread-dot","desc":"Chấm chưa đọc"},{"name":"sidebar/item-action-icon","alias":"sidebar/on-frame-muted","css":"--sidebar-item-action-icon","desc":"Icon nút tùy chọn (⋮) của phiên chat"},{"name":"sidebar/item-action-icon-selected","alias":"sidebar/on-frame-active-muted","css":"--sidebar-item-action-icon-selected","desc":"Icon nút tùy chọn trên phiên đang chọn"},{"name":"sidebar/item-action-bg-hover-selected","alias":"avatar/selected-bg","css":"--sidebar-item-action-bg-hover-selected","desc":"Nền nút tùy chọn khi rê chuột, trên phiên đang chọn"},{"name":"search/bg","alias":"sidebar/frame-sunken","css":"--search-bg","desc":"Nền ô tìm kiếm"},{"name":"search/border","alias":"sidebar/frame-edge","css":"--search-border","desc":"Viền ô tìm kiếm"},{"name":"search/border-focus","alias":"sidebar/on-frame","css":"--search-border-focus","desc":"Viền khi đang gõ"},{"name":"search/text","alias":"sidebar/on-frame","css":"--search-text","desc":"Chữ đang gõ"},{"name":"search/placeholder","alias":"sidebar/on-frame-muted","css":"--search-placeholder","desc":"Chữ gợi ý"},{"name":"chat/bg","alias":"surface/canvas","css":"--chat-bg","desc":"Nền vùng hội thoại và header kính mờ"},{"name":"chat/typing-dot","alias":"text/ink-2","css":"--chat-typing-dot","desc":"Chấm “đang trả lời”"},{"name":"chat/header-fade","alias":"surface/canvas","css":"--chat-header-fade","desc":"Dải mờ dần phía trên: tin nhắn cuộn lên nhạt dần rồi biến mất"},{"name":"chat/notice-text","alias":"text/ink-2","css":"--chat-notice-text","desc":"Dòng báo mất kết nối phía trên ô soạn tin"},{"name":"chat/notice-icon","alias":"text/danger","css":"--chat-notice-icon","desc":"Icon cảnh báo của dòng báo mất kết nối"},{"name":"chat/welcome-title","alias":"text/ink","css":"--chat-welcome-title","desc":"Lời chào ở màn chat mới (chưa có tin nhắn)"},{"name":"chat/welcome-text","alias":"text/ink-2","css":"--chat-welcome-text","desc":"Dòng phụ dưới lời chào ở màn chat mới"},{"name":"tooltip/bg","alias":"text/ink","css":"--tooltip-bg","desc":"Nền bong bóng gợi ý khi rê chuột/focus vào nút icon (đảo màu so với nền)"},{"name":"tooltip/text","alias":"surface/canvas","css":"--tooltip-text","desc":"Chữ trong bong bóng gợi ý"},{"name":"message-user/bg","alias":"brand/brand-soft","css":"--message-user-bg","desc":"Bong bóng tin người dùng"},{"name":"message-user/meta","alias":"text/ink-2","css":"--message-user-meta","desc":"Giờ gửi"},{"name":"message-user/error","alias":"text/danger","css":"--message-user-error","desc":"Tin chưa gửi được"},{"name":"message-bot/bg","alias":"surface/surface","css":"--message-bot-bg","desc":"Thẻ tin của bot"},{"name":"message-bot/border","alias":"border/bubble-edge","css":"--message-bot-border","desc":"Viền thẻ tin bot"},{"name":"message-bot/sender","alias":"text/ink","css":"--message-bot-sender","desc":"Tên người gửi"},{"name":"message-bot/meta","alias":"text/ink-2","css":"--message-bot-meta","desc":"Giờ gửi"},{"name":"content/text","alias":"text/ink","css":"--content-text","desc":"Chữ câu trả lời"},{"name":"content/strong","alias":"text/ink","css":"--content-strong","desc":"Chữ đậm"},{"name":"content/link","alias":"text/link","css":"--content-link","desc":"Link (luôn gạch chân)"},{"name":"content/bullet","alias":"brand/brand","css":"--content-bullet","desc":"Chấm đầu dòng"},{"name":"content/divider","alias":"border/rule","css":"--content-divider","desc":"Đường phân cách giữa các mục"},{"name":"date-separator/text","alias":"text/ink-2","css":"--date-separator-text","desc":"Chữ dòng phân cách ngày trong khung chat (Hôm nay, Hôm qua…)"},{"name":"table/head-text","alias":"text/ink-2","css":"--table-head-text","desc":"Đầu cột"},{"name":"table/head-border","alias":"border/line","css":"--table-head-border","desc":"Kẻ dưới đầu cột"},{"name":"table/row-border","alias":"border/rule","css":"--table-row-border","desc":"Kẻ giữa các hàng"},{"name":"table/cell-text","alias":"text/ink","css":"--table-cell-text","desc":"Ô dữ liệu"},{"name":"composer/bg","alias":"surface/surface","css":"--composer-bg","desc":"Nền ô soạn tin"},{"name":"composer/border","alias":"border/line-strong","css":"--composer-border","desc":"Viền ô soạn tin"},{"name":"composer/placeholder","alias":"text/ink-2","css":"--composer-placeholder","desc":"Chữ gợi ý"},{"name":"composer/icon","alias":"text/ink-2","css":"--composer-icon","desc":"Icon đính kèm, micro"},{"name":"composer/icon-hover","alias":"text/ink","css":"--composer-icon-hover","desc":"Icon khi rê chuột"},{"name":"composer/icon-bg-hover","alias":"surface/panel","css":"--composer-icon-bg-hover","desc":"Nền nút tròn khi rê chuột"},{"name":"composer/fade","alias":"surface/canvas","css":"--composer-fade","desc":"Dải mờ phía sau ô soạn tin"},{"name":"composer/send-bg","alias":"brand/brand","css":"--composer-send-bg","desc":"Nút gửi"},{"name":"composer/send-bg-hover","alias":"brand/brand-hover","css":"--composer-send-bg-hover","desc":"Nút gửi khi rê chuột"},{"name":"composer/send-icon","alias":"text/on-brand","css":"--composer-send-icon","desc":"Icon nút gửi"},{"name":"button-primary/bg","alias":"brand/brand","css":"--button-primary-bg","desc":"Nút chính"},{"name":"button-primary/bg-hover","alias":"brand/brand-hover","css":"--button-primary-bg-hover","desc":"Khi rê chuột"},{"name":"button-primary/bg-pressed","alias":"brand/brand-pressed","css":"--button-primary-bg-pressed","desc":"Khi nhấn"},{"name":"button-primary/label","alias":"text/on-brand","css":"--button-primary-label","desc":"Chữ và icon"},{"name":"button-secondary/border","alias":"border/line-strong","css":"--button-secondary-border","desc":"Viền nút phụ"},{"name":"button-secondary/text","alias":"text/ink","css":"--button-secondary-text","desc":"Chữ nút phụ"},{"name":"button-secondary/bg-hover","alias":"surface/surface-2","css":"--button-secondary-bg-hover","desc":"Nền khi rê chuột"},{"name":"icon-button/icon","alias":"text/ink-2","css":"--icon-button-icon","desc":"Icon"},{"name":"icon-button/icon-hover","alias":"text/ink","css":"--icon-button-icon-hover","desc":"Icon khi rê chuột"},{"name":"icon-button/bg-hover","alias":"surface/surface-2","css":"--icon-button-bg-hover","desc":"Nền khi rê chuột"},{"name":"scroll-button/bg","alias":"surface/surface","css":"--scroll-button-bg","desc":"Nền nút cuộn"},{"name":"scroll-button/border","alias":"border/line","css":"--scroll-button-border","desc":"Viền"},{"name":"scroll-button/icon","alias":"text/ink-2","css":"--scroll-button-icon","desc":"Icon"},{"name":"scroll-button/icon-hover","alias":"text/ink","css":"--scroll-button-icon-hover","desc":"Icon khi rê chuột"},{"name":"menu/bg","alias":"surface/raised","css":"--menu-bg","desc":"Nền menu nổi (Cài đặt, menu ⋮, menu lọc, hộp thoại): nổi hơn nền phía dưới, kể cả sidebar ở giao diện tối"},{"name":"menu/border","alias":"border/line","css":"--menu-border","desc":"Viền"},{"name":"menu/text","alias":"text/ink","css":"--menu-text","desc":"Chữ"},{"name":"menu/text-muted","alias":"text/ink-2","css":"--menu-text-muted","desc":"Chữ phụ, tiêu đề nhóm"},{"name":"menu/item-bg-hover","alias":"surface/raised-hover","css":"--menu-item-bg-hover","desc":"Mục khi rê chuột"},{"name":"menu/accent","alias":"brand/brand","css":"--menu-accent","desc":"Ô chọn (radio)"},{"name":"login-card/bg","alias":"surface/surface","css":"--login-card-bg","desc":"Thẻ đăng nhập"},{"name":"login-card/text","alias":"text/ink","css":"--login-card-text","desc":"Chữ"},{"name":"login-card/text-muted","alias":"text/ink-2","css":"--login-card-text-muted","desc":"Chữ phụ"},{"name":"login-card/divider","alias":"border/rule","css":"--login-card-divider","desc":"Đường kẻ chân thẻ"},{"name":"login-card/error","alias":"text/danger","css":"--login-card-error","desc":"Thông báo đăng nhập thất bại"},{"name":"avatar/status","alias":"state/offline","css":"--avatar-status","desc":"Chấm trạng thái"},{"name":"avatar/status-ring","alias":"surface/surface","css":"--avatar-status-ring","desc":"Viền quanh chấm trạng thái"},{"name":"bot-avatar/bg","alias":"brand/brand-mark","css":"--bot-avatar-bg","desc":"Nền avatar trợ lý"},{"name":"bot-avatar/icon","alias":"brand/mark-glyph","css":"--bot-avatar-icon","desc":"Icon trợ lý (vàng, như nhau ở hai giao diện)"},{"name":"web-pane/bg","alias":"surface/surface","css":"--web-pane-bg","desc":"Khung web (máy tính)"},{"name":"web-pane/frame-bg","alias":"surface/surface-2","css":"--web-pane-frame-bg","desc":"Nền vùng trang nhúng"},{"name":"web-pane/border","alias":"border/rule","css":"--web-pane-border","desc":"Đường kẻ ngăn"},{"name":"web-pane/text","alias":"text/ink","css":"--web-pane-text","desc":"Chữ"},{"name":"web-pane/text-muted","alias":"text/ink-2","css":"--web-pane-text-muted","desc":"Chữ phụ"},{"name":"web-pane/card-bg","alias":"surface/surface","css":"--web-pane-card-bg","desc":"Thẻ tóm tắt"},{"name":"web-pane/card-border","alias":"border/line","css":"--web-pane-card-border","desc":"Viền thẻ tóm tắt"},{"name":"overlay/scrim","alias":"surface/scrim","css":"--overlay-scrim","desc":"Lớp phủ sau ngăn kéo"},{"name":"answer/meta","alias":"text/ink-2","css":"--answer-meta","desc":"Chân câu trả lời: lưu ý kiểm tra"},{"name":"answer/error","alias":"text/danger","css":"--answer-error","desc":"Chân câu trả lời: báo thao tác không thành công (sao chép lỗi)"},{"name":"reply-action/bg","alias":"surface/raised","css":"--reply-action-bg","desc":"Nút Hỏi GeoAgent cạnh đoạn đang chọn"},{"name":"reply-action/bg-hover","alias":"surface/panel-active","css":"--reply-action-bg-hover","desc":"Nền khi rê chuột"},{"name":"reply-action/border","alias":"border/line-strong","css":"--reply-action-border","desc":"Viền (đủ 3:1 để tách khỏi chữ phía sau ở cả hai giao diện)"},{"name":"reply-action/text","alias":"text/ink","css":"--reply-action-text","desc":"Chữ"},{"name":"reply-action/icon","alias":"text/ink-2","css":"--reply-action-icon","desc":"Icon"},{"name":"quote/bar","alias":"text/link","css":"--quote-bar","desc":"Vạch trái của đoạn trích (đỏ, sáng hơn ở giao diện tối để đạt 3:1)"},{"name":"quote/bg","alias":"surface/surface-2","css":"--quote-bg","desc":"Nền đoạn trích trong ô soạn tin"},{"name":"quote/text","alias":"text/ink-2","css":"--quote-text","desc":"Chữ đoạn trích"},{"name":"quote/icon","alias":"text/ink-2","css":"--quote-icon","desc":"Icon trả lời / nút bỏ trích dẫn"},{"name":"quote/close-bg-hover","alias":"surface/panel-hover","css":"--quote-close-bg-hover","desc":"Nền nút bỏ trích dẫn khi rê chuột"},{"name":"attachment/bg","alias":"surface/surface-2","css":"--attachment-bg","desc":"Nền thẻ tệp/ảnh đính kèm (ô soạn tin và tin đã gửi)"},{"name":"attachment/border","alias":"border/line","css":"--attachment-border","desc":"Viền thẻ tệp/ảnh đính kèm"},{"name":"attachment/text","alias":"text/ink","css":"--attachment-text","desc":"Tên tệp đính kèm"},{"name":"attachment/meta","alias":"text/ink-2","css":"--attachment-meta","desc":"Loại/dung lượng tệp và icon tệp"},{"name":"attachment/remove-bg-hover","alias":"surface/panel-hover","css":"--attachment-remove-bg-hover","desc":"Nền nút bỏ tệp khi rê chuột"},{"name":"reply-swipe/bg","alias":"brand/brand-soft","css":"--reply-swipe-bg","desc":"Vòng tròn icon hiện ra khi vuốt tin để trả lời (hồng nhạt như bong bóng người dùng)"},{"name":"reply-swipe/icon","alias":"text/ink-2","css":"--reply-swipe-icon","desc":"Icon trả lời khi vuốt"},{"name":"settings/bg","alias":"surface/canvas","css":"--settings-bg","desc":"Nền màn Cài đặt: điện thoại là nền của cả màn (các nhóm thẻ nổi lên), máy tính là cột mục bên trái"},{"name":"settings/pane-bg","alias":"surface/surface","css":"--settings-pane-bg","desc":"Nền vùng nội dung bên phải của hộp Cài đặt (máy tính)"},{"name":"settings/group-bg","alias":"surface/surface","css":"--settings-group-bg","desc":"Nền thẻ nhóm mục và thẻ tài khoản (điện thoại)"},{"name":"settings/divider","alias":"border/rule","css":"--settings-divider","desc":"Đường kẻ giữa các mục, dưới tiêu đề"},{"name":"settings/text","alias":"text/ink","css":"--settings-text","desc":"Chữ mục, tiêu đề"},{"name":"settings/text-muted","alias":"text/ink-2","css":"--settings-text-muted","desc":"Mô tả mục, giá trị hiện tại, phiên bản"},{"name":"settings/icon","alias":"text/ink-2","css":"--settings-icon","desc":"Icon đầu mục, mũi tên vào mục con"},{"name":"settings/row-bg-hover","alias":"surface/surface-2","css":"--settings-row-bg-hover","desc":"Mục bấm được trong thẻ nhóm khi rê chuột / nhấn"},{"name":"settings/nav-bg-hover","alias":"surface/panel","css":"--settings-nav-bg-hover","desc":"Mục ở cột mục (máy tính) khi rê chuột"},{"name":"settings/nav-bg-selected","alias":"surface/panel-hover","css":"--settings-nav-bg-selected","desc":"Mục đang xem ở cột mục (máy tính)"},{"name":"settings/close-bg","alias":"surface/surface","css":"--settings-close-bg","desc":"Nút đóng / quay lại tròn trên nền Cài đặt (điện thoại)"},{"name":"settings/danger","alias":"text/danger","css":"--settings-danger","desc":"Chữ và icon thao tác nguy hiểm: đăng xuất, xóa tài khoản, xóa tất cả hội thoại"},{"name":"settings/choice-border","alias":"border/line","css":"--settings-choice-border","desc":"Viền thẻ chọn chủ đề (Giao diện)"},{"name":"settings/choice-border-selected","alias":"brand/brand","css":"--settings-choice-border-selected","desc":"Viền thẻ chủ đề đang chọn"},{"name":"settings/input-border","alias":"border/line-strong","css":"--settings-input-border","desc":"Viền ô nhập trong Cài đặt"},{"name":"settings/input-bg","alias":"surface/surface","css":"--settings-input-bg","desc":"Nền ô nhập (Hướng dẫn riêng)"},{"name":"settings/segment-border","alias":"border/line","css":"--settings-segment-border","desc":"Viền nút chọn liền (Độ dài câu trả lời)"},{"name":"settings/segment-bg-selected","alias":"surface/panel-hover","css":"--settings-segment-bg-selected","desc":"Nền lựa chọn đang chọn trong nút chọn liền"},{"name":"switch/track","alias":"border/line-strong","css":"--switch-track","desc":"Rãnh công tắc khi tắt (3,42:1 trên nền trắng)"},{"name":"switch/track-on","alias":"brand/brand","css":"--switch-track-on","desc":"Rãnh công tắc khi bật"},{"name":"switch/thumb","alias":"text/on-brand","css":"--switch-thumb","desc":"Núm công tắc"}],"font":[{"name":"family/body","type":"STRING","value":"Inter","css":"--font-family-body","desc":"Font nội dung"},{"name":"family/heading","type":"STRING","value":"Plus Jakarta Sans","css":"--font-family-heading","desc":"Font tiêu đề, tên sản phẩm"},{"name":"size/12","type":"FLOAT","value":12,"css":"--font-size-12","desc":""},{"name":"size/13","type":"FLOAT","value":13,"css":"--font-size-13","desc":""},{"name":"size/14","type":"FLOAT","value":14,"css":"--font-size-14","desc":""},{"name":"size/15","type":"FLOAT","value":15,"css":"--font-size-15","desc":""},{"name":"size/16","type":"FLOAT","value":16,"css":"--font-size-16","desc":""},{"name":"size/22","type":"FLOAT","value":22,"css":"--font-size-22","desc":""},{"name":"weight/regular","type":"FLOAT","value":400,"css":"--font-weight-regular","desc":"Chữ thường","figmaStyle":"Regular"},{"name":"weight/medium","type":"FLOAT","value":500,"css":"--font-weight-medium","desc":"Nhãn: mục menu, nút phụ, tên người gửi, tooltip","figmaStyle":"Medium"},{"name":"weight/semibold","type":"FLOAT","value":600,"css":"--font-weight-semibold","desc":"Tiêu đề, nút","figmaStyle":"Semi Bold"},{"name":"weight/bold","type":"FLOAT","value":700,"css":"--font-weight-bold","desc":"Chữ nhấn mạnh trong câu trả lời (**đậm**)","figmaStyle":"Bold"}],"text":[{"figma":"Display/Welcome title","key":"display-welcome-title","family":"family/body","size":"size/22","weight":"weight/semibold","lineHeight":1.25,"letterSpacing":null,"desc":"Tiêu đề thẻ đăng nhập"},{"figma":"Heading/Brand","key":"heading-brand","family":"family/heading","size":"size/16","weight":"weight/semibold","lineHeight":"20px","letterSpacing":"-0.01em","desc":"Tên sản phẩm trên sidebar (kèm font-heading)"},{"figma":"Heading/Chat title","key":"heading-chat-title","family":"family/body","size":"size/16","weight":"weight/semibold","lineHeight":1.25,"letterSpacing":null,"desc":"Tên hội thoại trên header"},{"figma":"Heading/Message heading","key":"heading-message-heading","family":"family/body","size":"size/15","weight":"weight/semibold","lineHeight":1.375,"letterSpacing":null,"desc":"Tiêu đề trong câu trả lời"},{"figma":"Body/Message","key":"body-message","family":"family/body","size":"size/15","weight":"weight/regular","lineHeight":1.6,"letterSpacing":null,"desc":"Nội dung câu trả lời của bot"},{"figma":"Body/Bubble","key":"body-bubble","family":"family/body","size":"size/15","weight":"weight/regular","lineHeight":1.5,"letterSpacing":null,"desc":"Bong bóng tin của người dùng"},{"figma":"Body/Input","key":"body-input","family":"family/body","size":"size/15","weight":"weight/regular","lineHeight":1.45,"letterSpacing":null,"desc":"Ô soạn tin"},{"figma":"Body/Lead","key":"body-lead","family":"family/body","size":"size/16","weight":"weight/regular","lineHeight":1.5,"letterSpacing":null,"desc":"Lời chào dưới tiêu đề khi chưa có tin"},{"figma":"Body/Default","key":"body","family":"family/body","size":"size/14","weight":"weight/regular","lineHeight":1.43,"letterSpacing":null,"desc":"Chữ giao diện mặc định: nút phụ, menu, hộp thoại, bảng, mô tả thẻ đăng nhập"},{"figma":"Body/Small","key":"body-small","family":"family/body","size":"size/13","weight":"weight/regular","lineHeight":"18px","letterSpacing":null,"desc":"Xem trước tin, tab lọc, chân thẻ đăng nhập, tên người gửi"},{"figma":"Body/Sidebar touch","key":"body-sidebar-touch","family":"family/body","size":"size/15","weight":"weight/regular","lineHeight":"20px","letterSpacing":null,"desc":"Chữ trong sidebar trên màn hình cảm ứng (thay text-body-small khi pointer-coarse)"},{"figma":"Label/Button","key":"label-button","family":"family/body","size":"size/15","weight":"weight/semibold","lineHeight":"20px","letterSpacing":null,"desc":"Chữ nút chính"},{"figma":"Label/List title","key":"label-list-title","family":"family/body","size":"size/13","weight":"weight/regular","lineHeight":"18px","letterSpacing":null,"desc":"Tên hội thoại trong danh sách sidebar (đang chọn thêm font-medium; cảm ứng: text-body-sidebar-touch)"},{"figma":"Label/List title unread","key":"label-list-title-unread","family":"family/body","size":"size/13","weight":"weight/semibold","lineHeight":"18px","letterSpacing":null,"desc":"Tên hội thoại chưa đọc. Code dùng text-label-list-title font-unread (650); Figma dùng Semi Bold 600 vì không có 650"},{"figma":"Label/Small","key":"label-small","family":"family/body","size":"size/13","weight":"weight/medium","lineHeight":"18px","letterSpacing":null,"desc":"Nhãn nhỏ: tên người gửi, mục sidebar, tên tệp đính kèm, tiêu đề trang web"},{"figma":"Caption/Default","key":"caption","family":"family/body","size":"size/12","weight":"weight/regular","lineHeight":"16px","letterSpacing":null,"desc":"Giờ gửi, chú thích, mô tả phụ, tooltip, chân trang web"},{"figma":"Caption/Table head","key":"caption-table-head","family":"family/body","size":"size/12","weight":"weight/medium","lineHeight":"16px","letterSpacing":null,"desc":"Tiêu đề cột bảng trong câu trả lời"},{"figma":"Settings/Label","key":"settings-label","family":"family/body","size":"size/16","weight":"weight/regular","lineHeight":1.5,"letterSpacing":null,"desc":"Cài đặt, điện thoại · tầng 1: tên dòng, giá trị đang chọn, ô nhập (16 như app native)"},{"figma":"Settings/Label desktop","key":"settings-label-desktop","family":"family/body","size":"size/14","weight":"weight/medium","lineHeight":1.43,"letterSpacing":null,"desc":"Cài đặt, từ 768px · tầng 1: tên dòng (đậm vừa)"},{"figma":"Settings/Value desktop","key":"settings-value-desktop","family":"family/body","size":"size/14","weight":"weight/regular","lineHeight":1.43,"letterSpacing":null,"desc":"Cài đặt, từ 768px · giá trị đang chọn bên phải dòng: cùng cỡ tên dòng, không đậm; chữ trong ô nhập. Điện thoại dùng Settings/Label"},{"figma":"Settings/Secondary","key":"settings-secondary","family":"family/body","size":"size/14","weight":"weight/regular","lineHeight":1.43,"letterSpacing":null,"desc":"Cài đặt, điện thoại · tầng 2: mô tả, mã tài khoản, phiên bản, bộ đếm ký tự"},{"figma":"Settings/Secondary desktop","key":"settings-secondary-desktop","family":"family/body","size":"size/13","weight":"weight/regular","lineHeight":"18px","letterSpacing":null,"desc":"Cài đặt, từ 768px · tầng 2"},{"figma":"Settings/Group","key":"settings-group","family":"family/body","size":"size/14","weight":"weight/medium","lineHeight":1.43,"letterSpacing":null,"desc":"Cài đặt, điện thoại · tên nhóm mục, nhạt màu"},{"figma":"Settings/Group desktop","key":"settings-group-desktop","family":"family/body","size":"size/13","weight":"weight/medium","lineHeight":"18px","letterSpacing":null,"desc":"Cài đặt, từ 768px · tên nhóm mục"}],"shadows":[{"figma":"Shadow/Composer","desc":"Ô soạn tin","layers":[{"x":0,"y":4,"blur":16,"spread":0,"alias":"shadow/medium"}]},{"figma":"Shadow/Bot bubble","desc":"Bóng tin của bot","layers":[{"x":0,"y":1,"blur":2,"spread":0,"alias":"shadow/soft"},{"x":0,"y":6,"blur":16,"spread":0,"alias":"shadow/soft"}]},{"figma":"Shadow/Floating button","desc":"Nút cuộn lên/xuống","layers":[{"x":0,"y":2,"blur":8,"spread":0,"alias":"shadow/medium"}]},{"figma":"Shadow/Login card","desc":"Thẻ đăng nhập trên nền đỏ","layers":[{"x":0,"y":24,"blur":60,"spread":0,"alias":"shadow/card"}]},{"figma":"Shadow/Drawer","desc":"Ngăn kéo danh sách trên điện thoại","layers":[{"x":8,"y":0,"blur":32,"spread":0,"alias":"shadow/strong"}]}]};
// </token-data>
// Bảng token sinh từ tokens/geoagent.tokens.json (npm run tokens). Bản tối: SEMANTIC_DARK.
const PRIMITIVES = TOKEN_DATA.primitives; // [tên, hex, alpha?]
const SEMANTIC_TO_PRIMITIVE = Object.fromEntries(TOKEN_DATA.semantic.map((s) => [s.name, s.light]));
const SEMANTIC_DARK = Object.fromEntries(TOKEN_DATA.semantic.map((s) => [s.name, s.dark]));
const SEMANTIC_INFO = Object.fromEntries(TOKEN_DATA.semantic.map((s) => [s.name, s]));
const rgbOf = (hex, a) => { const h = hex.replace("#", ""); return { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255, a: a == null ? 1 : a }; };
const hexStr = (c) => "#" + [c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
// Giá trị cuối cùng của một biến màu, đi theo chuỗi alias
async function resolveColor(v) {
  let val = Object.values(v.valuesByMode)[0], guard = 0;
  while (val && val.type === "VARIABLE_ALIAS" && guard++ < 10) {
    const next = await figma.variables.getVariableByIdAsync(val.id);
    val = next ? Object.values(next.valuesByMode)[0] : null;
  }
  return val;
}

// Trạng thái mode Dark, dùng cho mẫu ghép, tự kiểm tra và xuất file
const DARK_STATUS = { collection: null, modeId: null, error: null };

// 3 tầng biến màu. Tìm bộ biến theo tên mới hoặc tên cũ, rồi đổi sang tên mới (giữ nguyên ID nên không đứt liên kết).
const COL = {
  global: { name: "GeoAgent / Global", old: ["GeoAgent / Primitives"] },
  alias: { name: "GeoAgent / Alias", old: ["GeoAgent / Semantic", "GeoAgent / Color"] },
  component: { name: "GeoAgent / Component", old: [] },
};
const findCol = (cols, tier, rename = false) => {
  const c = cols.find((x) => x.name === COL[tier].name || COL[tier].old.indexOf(x.name) >= 0);
  if (c && rename && c.name !== COL[tier].name) c.name = COL[tier].name;
  return c || null;
};

// Tra biến theo tên chỉ trong Global / Alias / Size. Bộ Component có tên trùng alias (vd. sidebar/divider,
// avatar/status) và được xử lý riêng (COMP_VARS trong prepareTokens); để lẫn vào V thì ghi nhầm mode của bộ khác.
// Hai bộ bản tối (GeoAgent / Alias Dark, Component Dark) cũng trùng tên với Alias/Component: loại luôn khỏi V,
// không thì biến tối đè biến sáng cùng tên và setValueForMode ghi mode của bộ Alias vào biến bộ khác (lỗi "mode … not defined").
async function loadVars() {
  const vars = await figma.variables.getLocalVariablesAsync();
  const allCols = await figma.variables.getLocalVariableCollectionsAsync();
  const compCol = findCol(allCols, "component");
  const skipCols = new Set(allCols.filter((c) => c === compCol || Object.values(DARK_COL).includes(c.name)).map((c) => c.id));
  const V = {};
  for (const v of vars) if (!skipCols.has(v.variableCollectionId)) V[v.name] = v;
  return { vars, V };
}

async function syncAlphaVars(V, vars) {
  const colorCol = findCol(await figma.variables.getLocalVariableCollectionsAsync(), "alias", true);
  if (!colorCol) throw new Error('Thiếu bộ biến "GeoAgent / Alias" (tên cũ "GeoAgent / Semantic", "GeoAgent / Color")');
  const mode = colorCol.modes[0].modeId;
  const ALPHA = [
    ["avatar/frame-bg", { r: 1, g: 247 / 255, b: 240 / 255, a: 0.16 }, ["FRAME_FILL", "SHAPE_FILL"], "var(--avatar-frame-bg)", "Avatar trên sidebar đỏ: trắng ấm 16%"],
    ["sidebar/divider", { r: 1, g: 247 / 255, b: 240 / 255, a: 0.15 }, ["STROKE_COLOR"], "var(--divider)", "Đường kẻ trên nền đỏ"],
    ["surface/scrim", { r: 29 / 255, g: 20 / 255, b: 22 / 255, a: 0.4 }, ["FRAME_FILL", "SHAPE_FILL"], "var(--scrim)", "Lớp phủ sau ngăn kéo trên điện thoại"],
  ];
  for (const [name, value, scopes, code, desc] of ALPHA) {
    let v = V[name];
    if (!v) { v = figma.variables.createVariable(name, colorCol, "COLOR"); V[name] = v; vars.push(v); log.push("+ biến " + name); }
    v.setValueForMode(mode, value); v.scopes = scopes; v.description = desc; v.setVariableCodeSyntax("WEB", code);
  }
}

// ---------- Lệnh "Cập nhật variables": chỉ đồng bộ biến theo file token, không dựng lại trang/component ----------
// Global (mã màu), Alias (Light + mode Dark nếu có), Component, hai bộ bản tối, màu bóng, biến font/* và Text Style.
// Khung "GeoAgent DS · Dark" không dựng lại: biến tối cùng tên được cập nhật tại chỗ nên khung tự đổi màu.
async function syncVariables() {
  const { vars, V } = await loadVars();
  await syncAlphaVars(V, vars);
  await prepareTokens(V, vars);
  await tiers(null, V, vars);
  await syncDarkVars();
  await syncShadows();
  await syncTypography();
  const lines = ["Cập nhật variables xong (không dựng lại trang, component)."];
  if (DARK_STATUS.error) lines.push(/Limited to 1 modes/.test(DARK_STATUS.error)
    ? "· Gói Figma chỉ cho 1 mode mỗi bộ biến: bản tối nằm ở hai bộ “" + DARK_COL.alias + "” và “" + DARK_COL.component + "” (đã cập nhật)."
    : "! Không thêm được mode Dark cho bộ Alias: " + DARK_STATUS.error + ". Bản tối vẫn có trong hai bộ “" + DARK_COL.alias + "” và “" + DARK_COL.component + "”.");
  return { report: lines.concat(log).join("\n"), tokens: await exportTokens() };
}

async function prepareTokens(V, vars) {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const sem = findCol(cols, "alias", true);
  if (sem.modes[0].name !== "Light") sem.renameMode(sem.modes[0].modeId, "Light");
  let prim = findCol(cols, "global", true);
  if (!prim) { prim = figma.variables.createVariableCollection(COL.global.name); prim.renameMode(prim.modes[0].modeId, "Value"); log.push("+ bộ Global"); }
  const pm = prim.modes[0].modeId;
  const P = {};
  for (const v of vars) if (v.variableCollectionId === prim.id) P[v.name] = v;
  for (const [name, hex, a] of PRIMITIVES) {
    let v = P[name];
    if (!v) { v = figma.variables.createVariable(name, prim, "COLOR"); P[name] = v; vars.push(v); }
    v.setValueForMode(pm, rgbOf(hex, a));
    v.scopes = []; // ẩn khỏi bộ chọn màu: component chỉ gắn vào tầng Semantic
    v.description = "Tầng 1 (primitive): chỉ sửa ở đây khi đổi màu cho dự án khác." + (/^(night|ember)\//.test(name) ? " Dùng cho giao diện tối." : "");
    v.setVariableCodeSyntax("WEB", "var(--" + name.replace("/", "-") + ")");
  }
  // Primitive đã bỏ khỏi file token (vd. night/*, ember/* sau khi đổi bảng màu tối): xóa khỏi Figma.
  // Không node nào gắn thẳng vào primitive (tự kiểm tra có mục này), và alias được trỏ lại ngay sau đó trong tiers().
  {
    const keepPrim = new Set(PRIMITIVES.map(([name]) => name));
    const stalePrim = Object.keys(P).filter((n) => !keepPrim.has(n));
    // Bỏ khỏi danh sách trước khi xóa: đọc tên của biến đã xóa sẽ lỗi
    const staleIds = new Set(stalePrim.map((n) => P[n].id));
    for (let i = vars.length - 1; i >= 0; i--) if (staleIds.has(vars[i].id)) vars.splice(i, 1);
    for (const n of stalePrim) { if (V[n] === P[n]) delete V[n]; P[n].remove(); delete P[n]; }
    if (stalePrim.length) log.push("- " + stalePrim.length + " màu gốc cũ (" + stalePrim.join(", ") + ")");
  }
  // Mode Dark. Gói Figma giới hạn số mode mỗi bộ biến: không thêm được thì bản tối chỉ có trong code và file xuất.
  let dark = sem.modes.find((m) => m.name === "Dark");
  if (!dark) {
    try { sem.addMode("Dark"); dark = sem.modes.find((m) => m.name === "Dark"); log.push("+ mode Dark"); }
    catch (e) { DARK_STATUS.error = e && e.message ? e.message : String(e); }
  }
  DARK_STATUS.collection = sem;
  DARK_STATUS.modeId = dark ? dark.modeId : null;
  // Màu vai trò mới trong file token (vd. sidebar/on-frame-active, thanh cuộn): tạo và trỏ thẳng về màu gốc
  const sm = sem.modes[0].modeId;
  for (const info of TOKEN_DATA.semantic) {
    if (V[info.name]) continue;
    const v = figma.variables.createVariable(info.name, sem, "COLOR");
    v.scopes = info.name.indexOf("shadow/") === 0 ? ["EFFECT_COLOR"] : /on-frame-active$|(^text\/)|-fg$|ink/.test(info.name) ? ["TEXT_FILL"] : ["FRAME_FILL", "SHAPE_FILL"];
    v.description = info.desc;
    v.setVariableCodeSyntax("WEB", "var(" + info.css + ")");
    v.setValueForMode(sm, { type: "VARIABLE_ALIAS", id: P[info.light].id });
    V[info.name] = v; vars.push(v);
    log.push("+ biến " + info.name);
  }
  // Tầng 3 · Component: bộ biến riêng, mỗi biến trỏ về một alias (sáng/tối theo mode của bộ Alias).
  // Tên có thể trùng alias (vd. sidebar/divider) nên giữ trong COMP_VARS, không ghi vào V.
  let comp = findCol(cols, "component", true);
  if (!comp) { comp = figma.variables.createVariableCollection(COL.component.name); comp.renameMode(comp.modes[0].modeId, "Value"); log.push("+ bộ Component"); }
  const cm = comp.modes[0].modeId;
  for (const v of vars) if (v.variableCollectionId === comp.id) COMP_VARS[v.name] = v;
  let made = 0;
  for (const info of TOKEN_DATA.component || []) {
    const target = V[info.alias];
    if (!target) continue;
    let v = COMP_VARS[info.name];
    if (!v) { v = figma.variables.createVariable(info.name, comp, "COLOR"); COMP_VARS[info.name] = v; vars.push(v); made++; }
    const part = info.name.split("/")[1];
    v.scopes = /(^|-)bg(-|$)|tile$|scrim|fade|dot|indicator/.test(part) ? ["FRAME_FILL", "SHAPE_FILL"]
      : /(border|divider|ring)/.test(part) ? ["STROKE_COLOR"]
      : ["TEXT_FILL", "SHAPE_FILL"];
    v.description = info.desc + " · trỏ về " + info.alias;
    v.setVariableCodeSyntax("WEB", "var(" + info.css + ")");
    v.setValueForMode(cm, { type: "VARIABLE_ALIAS", id: target.id });
  }
  if (made) log.push("+ " + made + " biến Component");
  // Biến Component đã bỏ khỏi file token (vd. tab/*, composer/icon*, select/bg-hover, chat/header-border): xóa khỏi Figma
  const keep = new Set((TOKEN_DATA.component || []).map((c) => c.name));
  const stale = Object.keys(COMP_VARS).filter((n) => !keep.has(n));
  for (const n of stale) { COMP_VARS[n].remove(); delete COMP_VARS[n]; }
  if (stale.length) log.push("- " + stale.length + " biến Component cũ (" + stale.join(", ") + ")");
}
const COMP_VARS = {};

// ---------- Đổ bóng: Effect Style gắn màu vào biến alias shadow/* ----------
// Figma không có biến "shadow" trọn gói: offset/blur nằm trong Effect Style, riêng màu gắn biến (scope EFFECT_COLOR)
// để có bản sáng/tối như code (--shadow-color-*). Tự tạo màu gốc, biến alias và Effect Style còn thiếu, nên chạy
// được riêng (lệnh "Đồng bộ màu bóng") mà không cần dựng lại cả design system.
const SHADOW_ALIASES = TOKEN_DATA.semantic.filter((s) => s.name.indexOf("shadow/") === 0);
async function syncShadows() {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const all = await figma.variables.getLocalVariablesAsync();
  const inCol = (c) => (c ? Object.fromEntries(all.filter((v) => v.variableCollectionId === c.id).map((v) => [v.name, v])) : {});
  const prim = findCol(cols, "global"), sem = findCol(cols, "alias");
  if (!prim || !sem) throw new Error('Thiếu bộ biến "GeoAgent / Global" hoặc "GeoAgent / Alias": chạy "Dựng design system" trước');
  const P = inCol(prim), A = inCol(sem);
  const pm = prim.modes[0].modeId, lm = sem.modes[0].modeId;
  const darkMode = sem.modes.find((m) => m.name === "Dark");
  const ensurePrim = (name) => {
    if (P[name]) return P[name];
    const row = PRIMITIVES.find((r) => r[0] === name);
    if (!row) throw new Error("Token thiếu màu gốc " + name);
    const v = figma.variables.createVariable(name, prim, "COLOR");
    v.setValueForMode(pm, rgbOf(row[1], row[2])); v.scopes = [];
    v.description = "Tầng 1 (primitive): chỉ sửa ở đây khi đổi màu cho dự án khác.";
    v.setVariableCodeSyntax("WEB", "var(--" + name.replace("/", "-") + ")");
    log.push("+ màu gốc " + name);
    return (P[name] = v);
  };
  // Biến alias shadow/*: bản sáng ở mode đầu, bản tối ở mode Dark (nếu gói Figma cho) và ở bộ Alias Dark (nếu có)
  const darkCol = cols.find((c) => c.name === DARK_COL.alias);
  const AD = inCol(darkCol);
  for (const info of SHADOW_ALIASES) {
    let v = A[info.name];
    if (!v) { v = figma.variables.createVariable(info.name, sem, "COLOR"); A[info.name] = v; log.push("+ biến " + info.name); }
    v.scopes = ["EFFECT_COLOR"]; v.description = info.desc;
    v.setVariableCodeSyntax("WEB", "var(" + info.css + ")");
    v.setValueForMode(lm, { type: "VARIABLE_ALIAS", id: ensurePrim(info.light).id });
    if (darkMode) v.setValueForMode(darkMode.modeId, { type: "VARIABLE_ALIAS", id: ensurePrim(info.dark).id });
    if (darkCol) {
      let d = AD[info.name];
      if (!d) { d = figma.variables.createVariable(info.name, darkCol, "COLOR"); AD[info.name] = d; }
      d.setValueForMode(darkCol.modes[0].modeId, { type: "VARIABLE_ALIAS", id: ensurePrim(info.dark).id });
      d.scopes = ["EFFECT_COLOR"];
      d.description = info.desc + " · bản tối → " + info.dark + ". Dùng cho khung " + DARK_FRAME + ".";
      d.setVariableCodeSyntax("WEB", "var(" + info.css + ")");
    }
  }
  // Effect Style: dựng lại lớp bóng theo token, màu gắn biến. Giữ style cũ (cùng tên) để node đang dùng không đứt liên kết.
  const FX = {};
  for (const s of await figma.getLocalEffectStylesAsync()) FX[s.name] = s;
  const colorOf = (name) => { const r = PRIMITIVES.find((x) => x[0] === name); return r ? rgbOf(r[1], r[2]) : { r: 0, g: 0, b: 0, a: 0.1 }; };
  let n = 0;
  for (const sh of TOKEN_DATA.shadows || []) {
    let s = FX[sh.figma];
    if (!s) { s = figma.createEffectStyle(); s.name = sh.figma; log.push("+ đổ bóng " + sh.figma); }
    s.effects = sh.layers.map((l) => {
      const info = l.alias && SEMANTIC_INFO[l.alias];
      const base = { type: "DROP_SHADOW", color: info ? colorOf(info.light) : rgbOf(l.hex, l.a), offset: { x: l.x, y: l.y }, radius: l.blur, spread: l.spread, visible: true, blendMode: "NORMAL", showShadowBehindNode: false };
      return info && A[l.alias] ? figma.variables.setBoundVariableForEffect(base, "color", A[l.alias]) : base;
    });
    const code = EFFECT_CODE[sh.figma];
    s.description = sh.desc + (code ? " · Code: shadow-" + code : "");
    n++;
  }
  log.push("~ " + n + " đổ bóng gắn màu vào biến shadow/*");
  // Khung bản tối đã dựng: đổi màu bóng sang biến bản tối (node dùng Effect Style vừa cập nhật vẫn trỏ biến sáng)
  const dsPage = figma.root.children.find((p) => p.name === "GeoAgent Design System");
  if (dsPage) await dsPage.loadAsync();
  const darkFrame = dsPage && dsPage.findChild((x) => x.name === DARK_FRAME);
  if (darkFrame && darkCol) {
    const swap = {};
    for (const info of SHADOW_ALIASES) if (A[info.name] && AD[info.name]) swap[A[info.name].id] = { v: AD[info.name], c: colorOf(info.dark) };
    let k = 0;
    for (const x of [darkFrame, ...darkFrame.findAll((y) => "effects" in y && y.effects.length > 0)]) if (darkenEffects(x, swap)) k++;
    log.push("~ " + DARK_FRAME + ": " + k + " node đổ bóng → màu bóng tối");
  }
  return n;
}
// ---------- Kiểu chữ: Text Style gắn họ font, cỡ chữ, độ đậm vào biến font/* ----------
// Bộ biến "GeoAgent / Typography" (1 mode) giữ tầng gốc như --font-family-*, --font-size-*, --font-weight-* trong code.
// Line-height và letter-spacing để trong Text Style: biến line-height của Figma tính bằng px, còn code dùng tỉ lệ (1.6…).
// Giá trị Text Style lấy từ file token (nguồn), rồi gắn biến; style khác dùng cùng họ font chỉ gắn họ font.
const TYPO_COL = "GeoAgent / Typography";

// Figma xếp biến theo thứ tự tạo và không có API sắp xếp: biến thêm sau (font/size/12, font/weight/medium…) nằm cuối nhóm.
// Khi thứ tự lệch file token: tạo lại các biến font/* theo đúng thứ tự, chuyển mọi liên kết sang biến mới, rồi xóa biến cũ.
//  - Text Style: chuyển liên kết của style; lớp chữ dùng style tự theo (Figma báo cả liên kết qua style trên node,
//    nên phải xét từng đoạn chữ: đoạn có textStyleId là liên kết qua style, không phải gắn thẳng).
//  - Đoạn chữ không có style mà gắn thẳng vào biến font: chuyển bằng setRangeBoundVariable.
// Có lỗi ở bước nào thì giữ biến cũ (tên "_cũ/…") và báo, để không lớp nào rơi liên kết. F được cập nhật tại chỗ.
async function orderFontVars(col, F) {
  const want = (TOKEN_DATA.font || []).map((f) => "font/" + f.name).filter((n) => F[n]);
  const byId = Object.fromEntries(Object.values(F).map((v) => [v.id, v]));
  const have = col.variableIds.map((id) => byId[id]).filter((v) => v && want.includes(v.name)).map((v) => v.name);
  if (have.join("|") === want.join("|")) return;
  const oldIds = new Set(want.map((n) => F[n].id));
  const usesOld = (b) => !!b && JSON.stringify(b).split('"id":"').slice(1).some((x) => oldIds.has(x.slice(0, x.indexOf('"'))));

  // 1. Tìm đoạn chữ gắn thẳng (không qua style) vào biến font cũ
  await figma.loadAllPagesAsync();
  const direct = []; // { node, start, end, fontName, fields: [[field, oldId]] }
  let viaStyle = 0, scanErr = 0;
  for (const n of figma.root.findAllWithCriteria({ types: ["TEXT"] })) {
    if (!usesOld(n.boundVariables)) continue;
    if (typeof n.textStyleId === "string" && n.textStyleId) { viaStyle++; continue; }
    let segs;
    try { segs = n.getStyledTextSegments(["textStyleId", "boundVariables", "fontName"]); }
    catch (e) { scanErr++; continue; }
    for (const g of segs) {
      if (g.textStyleId || !usesOld(g.boundVariables)) continue;
      const fields = Object.entries(g.boundVariables || {}).filter(([, a]) => a && oldIds.has(a.id)).map(([f, a]) => [f, a.id]);
      if (fields.length) direct.push({ node: n, start: g.start, end: g.end, fontName: g.fontName, fields });
    }
  }
  if (scanErr) {
    log.push("! Không sắp lại thứ tự biến font/*: không đọc được " + scanErr + " lớp chữ. Kéo thả thứ tự trong bảng Variables nếu cần.");
    return;
  }

  // 2. Tạo lại biến theo thứ tự file token
  const mode = col.modes[0].modeId, swap = {};
  for (const name of want) {
    const old = F[name];
    old.name = "_cũ/" + name; // tên trong một bộ phải duy nhất
    const v = figma.variables.createVariable(name, col, old.resolvedType);
    v.setValueForMode(mode, old.valuesByMode[mode]);
    v.scopes = old.scopes;
    v.description = old.description;
    const web = old.codeSyntax && old.codeSyntax.WEB;
    if (web) v.setVariableCodeSyntax("WEB", web);
    swap[old.id] = v; F[name] = v;
  }

  // 3. Chuyển liên kết: biến trỏ về biến font cũ (biến vai trò "Body/Message/size"…), Text Style, rồi đoạn chữ gắn thẳng
  for (const v of Object.values(F)) {
    if (swap[v.id]) continue;
    const val = v.valuesByMode[mode];
    if (val && val.type === "VARIABLE_ALIAS" && swap[val.id]) v.setValueForMode(mode, { type: "VARIABLE_ALIAS", id: swap[val.id].id });
  }
  let styles = 0, ranges = 0;
  const failed = [];
  for (const s of await figma.getLocalTextStylesAsync()) {
    for (const [field, alias] of Object.entries(s.boundVariables || {})) {
      if (!alias || !alias.id || !swap[alias.id]) continue;
      try { await figma.loadFontAsync(s.fontName); s.setBoundVariable(field, swap[alias.id]); styles++; }
      catch (e) { failed.push("style " + s.name + " (" + field + ")"); }
    }
  }
  for (const d of direct) {
    try {
      if (d.fontName && d.fontName !== figma.mixed) await figma.loadFontAsync(d.fontName);
      for (const [field, id] of d.fields) d.node.setRangeBoundVariable(d.start, d.end, field, swap[id]);
      ranges++;
    } catch (e) { failed.push(d.node.name + " (" + (e && e.message ? e.message : e) + ")"); }
  }

  // 4. Xóa biến cũ khi mọi liên kết đã chuyển
  if (failed.length) {
    log.push("! Đã tạo biến font/* theo thứ tự mới nhưng giữ biến cũ (“_cũ/…”) vì " + failed.length + " liên kết chưa chuyển được: " + failed.slice(0, 5).join("; ") + (failed.length > 5 ? "…" : ""));
    return;
  }
  for (const id of Object.keys(swap)) { const old = byId[id]; if (old) old.remove(); }
  log.push("~ sắp lại " + want.length + " biến font/* theo file token (size tăng dần, weight nhẹ → đậm): " + styles + " liên kết Text Style, " + ranges + " đoạn chữ gắn thẳng chuyển sang biến mới; " + viaStyle + " lớp chữ theo style");
}

async function syncTypography() {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const all = await figma.variables.getLocalVariablesAsync();
  let col = cols.find((c) => c.name === TYPO_COL);
  if (!col) {
    try { col = figma.variables.createVariableCollection(TYPO_COL); col.renameMode(col.modes[0].modeId, "Value"); log.push("+ bộ " + TYPO_COL); }
    catch (e) { col = cols.find((c) => c.name === "GeoAgent / Size"); if (!col) throw e; log.push("! Không tạo được bộ " + TYPO_COL + ", dùng GeoAgent / Size"); }
  }
  const mode = col.modes[0].modeId;
  const F = Object.fromEntries(all.filter((v) => v.variableCollectionId === col.id).map((v) => [v.name, v]));
  await orderFontVars(col, F);
  const SCOPE = { family: "FONT_FAMILY", size: "FONT_SIZE", weight: "FONT_WEIGHT" };
  for (const info of TOKEN_DATA.font || []) {
    const name = "font/" + info.name;
    let v = F[name];
    if (v && v.resolvedType !== info.type) { v.remove(); v = null; }
    if (!v) { v = figma.variables.createVariable(name, col, info.type); F[name] = v; log.push("+ biến " + name); }
    v.setValueForMode(mode, info.value);
    // Cỡ và độ đậm gốc ẩn khỏi bộ chọn (như màu Global): chọn qua biến vai trò bên dưới. Họ font chưa có tầng vai trò nên vẫn hiện.
    const kind = info.name.split("/")[0];
    v.scopes = kind === "family" ? [SCOPE.family] : [];
    v.description = (info.desc ? info.desc + ". " : "") + (kind === "family" ? "" : "Tầng gốc: kiểu chữ gắn qua biến vai trò (vd. Body/Message/size).");
    v.setVariableCodeSyntax("WEB", "var(" + info.css + ")");
  }
  // Tầng vai trò: "<Text Style>/size" và "/weight" trỏ về font/* — giống --text-body-message: var(--font-size-15) trong code.
  // Tên theo Text Style ("Body/Message/size"), nên Inspect hiện vai trò thay vì con số. Line-height không thành biến
  // (biến line-height của Figma chỉ nhận px, code dùng tỉ lệ): vẫn nằm trong Text Style.
  const ROLE_GROUP = /^(Display|Heading|Body|Label|Caption|Settings)\//;
  const roleKeep = new Set();
  let roleMade = 0;
  const role = (name, target, scope, code, desc) => {
    roleKeep.add(name);
    let v = F[name];
    if (v && v.resolvedType !== "FLOAT") { v.remove(); v = null; }
    if (!v) { v = figma.variables.createVariable(name, col, "FLOAT"); F[name] = v; roleMade++; }
    v.setValueForMode(mode, { type: "VARIABLE_ALIAS", id: target.id });
    v.scopes = [scope];
    v.description = desc;
    v.setVariableCodeSyntax("WEB", code);
    return v;
  };
  const ROLE = {};
  for (const t of TOKEN_DATA.text || []) {
    const size = F["font/" + t.size], weight = F["font/" + t.weight];
    if (!size || !weight) continue;
    const cls = TEXT_CODE[t.figma] || "text-" + t.key;
    ROLE[t.figma] = {
      size: role(t.figma + "/size", size, "FONT_SIZE", "var(--text-" + t.key + ")", t.desc + " · cỡ chữ → " + size.name + " · " + cls),
      weight: role(t.figma + "/weight", weight, "FONT_WEIGHT",
        t.weight === "weight/regular" ? "var(" + ((TOKEN_DATA.font || []).find((f) => f.name === t.weight) || {}).css + ")" : "var(--text-" + t.key + "--font-weight)",
        t.desc + " · độ đậm → " + weight.name + " · " + cls),
    };
  }
  if (roleMade) log.push("+ " + roleMade + " biến vai trò kiểu chữ (" + Object.keys(ROLE).length + " kiểu × cỡ, độ đậm)");
  // Biến vai trò của kiểu chữ đã bỏ khỏi file token
  const roleStale = Object.keys(F).filter((n) => ROLE_GROUP.test(n) && /\/(size|weight)$/.test(n) && !roleKeep.has(n));
  for (const n of roleStale) { F[n].remove(); delete F[n]; }
  if (roleStale.length) log.push("- " + roleStale.length + " biến vai trò cũ (" + roleStale.join(", ") + ")");
  const fontInfo = Object.fromEntries((TOKEN_DATA.font || []).map((f) => ["font/" + f.name, f]));
  // Tên kiểu (style) của độ đậm theo từng họ font: Inter "Semi Bold", Plus Jakarta Sans "SemiBold"
  const loadFont = async (family, weightName) => {
    const base = (fontInfo[weightName] && fontInfo[weightName].figmaStyle) || "Regular";
    for (const style of [base, base.replace(" ", ""), base.replace(/([a-z])([A-Z])/, "$1 $2")]) {
      try { await figma.loadFontAsync({ family, style }); return { family, style }; } catch (e) {}
    }
    throw new Error("Chưa có font " + family + " " + base);
  };
  const lh = (x) => (typeof x === "number" ? { unit: "PERCENT", value: Math.round(x * 10000) / 100 } : /px$/.test(String(x)) ? { unit: "PIXELS", value: parseFloat(x) } : { unit: "AUTO" });
  const ls = (x) => (!x ? { unit: "PERCENT", value: 0 } : /em$/.test(x) ? { unit: "PERCENT", value: Math.round(parseFloat(x) * 10000) / 100 } : { unit: "PIXELS", value: parseFloat(x) });
  const TSx = {};
  for (const s of await figma.getLocalTextStylesAsync()) TSx[s.name] = s;
  let n = 0;
  for (const t of TOKEN_DATA.text || []) {
    const fam = fontInfo["font/" + t.family], size = fontInfo["font/" + t.size];
    if (!fam || !size) { log.push("! " + t.figma + ": thiếu biến font"); continue; }
    let s = TSx[t.figma];
    if (s) await figma.loadFontAsync(s.fontName);
    else { s = figma.createTextStyle(); s.name = t.figma; TSx[t.figma] = s; log.push("+ kiểu chữ " + t.figma); }
    s.fontName = await loadFont(fam.value, "font/" + t.weight);
    s.fontSize = size.value;
    s.lineHeight = lh(t.lineHeight);
    s.letterSpacing = ls(t.letterSpacing);
    s.setBoundVariable("fontFamily", F["font/" + t.family]);
    s.setBoundVariable("fontSize", ROLE[t.figma] ? ROLE[t.figma].size : F["font/" + t.size]);
    const w = ROLE[t.figma] ? ROLE[t.figma].weight : F["font/" + t.weight];
    if (w) s.setBoundVariable("fontWeight", w);
    s.description = t.desc + (TEXT_CODE[t.figma] ? " · Code: " + TEXT_CODE[t.figma] : "");
    n++;
  }
  // Style còn lại (không có trong token): chỉ gắn họ font
  const famVars = (TOKEN_DATA.font || []).filter((f) => f.name.indexOf("family/") === 0);
  let m = 0;
  const own = new Set((TOKEN_DATA.text || []).map((t) => t.figma));
  for (const s of Object.values(TSx)) {
    if (own.has(s.name)) continue;
    const f = famVars.find((x) => x.value === s.fontName.family);
    if (!f) continue;
    await figma.loadFontAsync(s.fontName);
    s.setBoundVariable("fontFamily", F["font/" + f.name]);
    m++;
  }
  log.push("~ " + n + " kiểu chữ gắn biến vai trò (cỡ, độ đậm) và font/family/*" + (m ? ", " + m + " kiểu chữ khác gắn họ font" : ""));
  await syncTypeDoc(TSx);
  return n;
}

// Bảng kiểu chữ trên trang tài liệu: mỗi thẻ gồm dòng tên style ("Body/Message"), dòng thông số ("Inter Regular · 15/1.6")
// và dòng mô tả. Bảng không do plugin dựng, nên nhận diện theo nội dung: chữ đúng tên một Text Style trong token, cùng
// khung với một dòng thông số. Sửa chữ tại chỗ (giữ bố cục), thêm thẻ cho style còn thiếu (nhân bản thẻ có sẵn),
// và xếp thẻ theo nhóm Display → Heading → Body → Label → Caption. Áp cho mọi bảng tìm thấy (cả khung bản tối).
async function syncTypeDoc(TSx) {
  const META = /·\s*\d+(\.\d+)?\s*\/\s*[\d.]+(px)?\s*$/;
  const texts = (card) => card.findAll((x) => x.type === "TEXT");
  // Thẻ: khung có dòng thông số và đúng một tên style (khung cả bảng chứa nhiều tên, không phải thẻ)
  const isCard = (f) => !!f && "findAll" in f && texts(f).some((x) => META.test(x.characters.trim())) && texts(f).filter((x) => info[x.characters.trim()]).length === 1;
  const loadAll = async (t) => { if (t.characters.length) for (const f of t.getRangeAllFontNames(0, t.characters.length)) await figma.loadFontAsync(f); };
  const setText = async (t, s) => { if (t.characters === s) return false; await loadAll(t); t.characters = s; return true; };
  const info = {};
  for (const t of TOKEN_DATA.text || []) {
    const s = TSx[t.figma];
    if (!s) continue;
    const size = (TOKEN_DATA.font || []).find((f) => "font/" + f.name === "font/" + t.size);
    const lhText = typeof t.lineHeight === "number" ? String(Math.round(t.lineHeight * 1000) / 1000) : String(t.lineHeight);
    info[t.figma] = {
      meta: s.fontName.family + " " + s.fontName.style + " · " + (size ? size.value : s.fontSize) + "/" + lhText,
      desc: t.desc + " · " + (TEXT_CODE[t.figma] || "text-" + t.key),
    };
  }
  await figma.loadAllPagesAsync();
  const byParent = new Map(); // khung chứa → { tên style → thẻ }
  for (const t of figma.root.findAllWithCriteria({ types: ["TEXT"] })) {
    const name = t.characters.trim();
    if (!info[name]) continue;
    const card = isCard(t.parent) ? t.parent : isCard(t.parent && t.parent.parent) ? t.parent.parent : null;
    if (!card || !card.parent) continue;
    const m = byParent.get(card.parent) || {};
    if (!m[name]) m[name] = { card, nameNode: t };
    byParent.set(card.parent, m);
  }
  if (!byParent.size) { log.push("· Không thấy bảng kiểu chữ trên trang tài liệu (thẻ có tên style + dòng “Font Style · cỡ/line-height”)"); return; }
  let edited = 0, added = 0, tables = 0;
  for (const [parent, cards] of byParent) {
    if (Object.keys(cards).length < 3) continue; // vài chữ lẻ trùng tên style, không phải bảng
    tables++;
    // Thẻ còn thiếu: nhân bản thẻ cuối, đổi tên
    const tpl = Object.values(cards)[Object.keys(cards).length - 1];
    for (const name of Object.keys(info)) {
      if (cards[name]) continue;
      const card = tpl.card.clone();
      parent.insertChild(parent.children.indexOf(tpl.card) + 1, card);
      const nameNode = texts(card).find((x) => x.characters.trim() === tpl.nameNode.characters.trim());
      if (!nameNode) { card.remove(); continue; }
      await setText(nameNode, name);
      cards[name] = { card, nameNode };
      added++;
    }
    // Chữ trong thẻ: thông số và mô tả
    for (const [name, { card, nameNode }] of Object.entries(cards)) {
      card.name = name;
      const all = texts(card);
      const meta = all.find((x) => META.test(x.characters.trim()));
      const desc = all.find((x) => x !== nameNode && x !== meta);
      if (meta && (await setText(meta, info[name].meta))) edited++;
      if (desc && (await setText(desc, info[name].desc))) edited++;
    }
    // Thứ tự theo file token, vào đúng các vị trí thẻ đang chiếm
    const order = Object.keys(info).filter((n) => cards[n]).map((n) => cards[n].card);
    const start = Math.min(...order.map((c) => parent.children.indexOf(c)));
    order.forEach((c, i) => parent.insertChild(start + i, c));
  }
  log.push("~ bảng kiểu chữ: " + tables + " bảng, " + edited + " dòng chữ sửa" + (added ? ", " + added + " thẻ thêm" : ""));
}

// Đổi màu các lớp bóng gắn biến sáng sang biến tối cùng tên. Gán effects trên node bỏ liên kết Effect Style ở node đó
// (chỉ dùng cho khung bản tối, vốn là bản sao).
function darkenEffects(n, swap) {
  if (!("effects" in n) || !Array.isArray(n.effects) || !n.effects.length) return false;
  let changed = false;
  const out = n.effects.map((e) => {
    const s = e.boundVariables?.color?.id && swap[e.boundVariables.color.id];
    if (!s) return e;
    changed = true;
    const base = Object.assign({}, e, { color: s.c || e.color });
    delete base.boundVariables;
    return figma.variables.setBoundVariableForEffect(base, "color", s.v);
  });
  if (changed) n.effects = out;
  return changed;
}

async function tiers(root, V, vars, paint, T) {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const sem = findCol(cols, "alias", true);
  const prim = findCol(cols, "global", true); // đã tạo trong prepareTokens
  const pm = prim.modes[0].modeId;
  const P = {};
  for (const v of vars) if (v.variableCollectionId === prim.id) P[v.name] = v; // đã tạo/cập nhật trong prepareTokens
  // Semantic → alias. Kiểm tra trước: giá trị cũ phải trùng mã màu primitive, để màu trên màn hình không đổi.
  const sm = sem.modes[0].modeId;
  const mismatch = [];
  for (const [sName, pName] of Object.entries(SEMANTIC_TO_PRIMITIVE)) {
    const s = V[sName], p = P[pName];
    if (!s) { mismatch.push(sName + " (không có)"); continue; }
    const cur = s.valuesByMode[sm];
    if (cur && cur.type !== "VARIABLE_ALIAS") {
      const target = Object.values(p.valuesByMode)[0];
      const d = Math.max(Math.abs(cur.r - target.r), Math.abs(cur.g - target.g), Math.abs(cur.b - target.b), Math.abs((cur.a == null ? 1 : cur.a) - (target.a == null ? 1 : target.a)));
      if (d > 0.6 / 255) { mismatch.push(sName + " " + hexStr(cur) + " ≠ " + pName + " " + hexStr(target)); continue; }
    }
    s.setValueForMode(sm, { type: "VARIABLE_ALIAS", id: p.id });
  }
  if (mismatch.length) throw new Error("Không đổi sang alias vì lệch màu: " + mismatch.join("; "));
  log.push("~ " + Object.keys(SEMANTIC_TO_PRIMITIVE).length + " biến semantic → alias của " + PRIMITIVES.length + " primitive");
  // Bản tối: mỗi biến vai trò trỏ về màu gốc của giao diện tối
  if (DARK_STATUS.modeId) {
    let n = 0;
    for (const [sName, pName] of Object.entries(SEMANTIC_DARK)) {
      const s = V[sName], p = P[pName];
      if (s && p) { s.setValueForMode(DARK_STATUS.modeId, { type: "VARIABLE_ALIAS", id: p.id }); n++; }
    }
    log.push("~ mode Dark: " + n + " biến");
  }

  // Bảng primitive trên trang (mục 01, đầu tiên): mỗi ô ghi biến semantic nào đang dùng nó
  // (lệnh "Cập nhật variables" gọi không kèm khung: chỉ trỏ biến, không vẽ bảng)
  if (!root) return;
  const colorSec = root.findChild((n) => n.name === "01 Color");
  if (!colorSec) return;
  const old = colorSec.findChild((n) => n.name === "Group primitives"); if (old) old.remove();
  const usedBy = {};
  for (const [s, p] of Object.entries(SEMANTIC_TO_PRIMITIVE)) (usedBy[p] = usedBy[p] || []).push(s.split("/")[1]);
  const AL = (dir, o) => { const f = figma.createFrame(); f.layoutMode = dir; f.primaryAxisSizingMode = "AUTO"; f.counterAxisSizingMode = "AUTO"; f.fills = []; for (const k of Object.keys(o || {})) f[k] = o[k]; return f; };
  const grp = AL("VERTICAL", { name: "Group primitives", itemSpacing: 16 });
  colorSec.insertChild(1, grp); grp.layoutSizingHorizontal = "FILL";
  grp.appendChild(T("Tầng 1 · Global (mã màu gốc)", 16, 24, "Semi Bold"));
  const note = T("Chỉ tầng này chứa mã màu. Tầng 2 · Alias trỏ về đây và có bản Light/Dark; tầng 3 · Component (bộ biến GeoAgent / Component) trỏ về Alias, và code component dùng tầng 3. Làm dự án khác: nhân bản file, sửa mã màu ở tầng 1 (ví dụ red/700 là màu thương hiệu), mọi màn hình tự đổi theo. Global bị ẩn khỏi bộ chọn màu để không gắn nhầm.", 14, 22, "Regular", "text/ink-2");
  grp.appendChild(note); note.textAutoResize = "HEIGHT"; note.resize(880, note.height);
  const families = [];
  for (const [name] of PRIMITIVES) { const f = name.split("/")[0]; if (families.indexOf(f) < 0) families.push(f); }
  for (const fam of families) {
    const row = AL("HORIZONTAL", { name: "Family " + fam, itemSpacing: 8, counterAxisSpacing: 8, layoutWrap: "WRAP" });
    grp.appendChild(row); row.layoutSizingHorizontal = "FILL";
    for (const [name, hex, a] of PRIMITIVES.filter((x) => x[0].split("/")[0] === fam)) {
      const card = AL("VERTICAL", { name, itemSpacing: 0 }); card.fills = [paint("surface/surface")]; card.cornerRadius = 10; card.clipsContent = true;
      card.strokes = [paint("border/rule")]; card.strokeWeight = 1;
      row.appendChild(card); card.counterAxisSizingMode = "FIXED"; card.resize(148, card.height);
      const sw = figma.createRectangle(); sw.name = "Swatch"; sw.resize(148, 48);
      const bound = figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: 0, g: 0, b: 0 } }, "color", P[name]);
      sw.fills = a != null && a < 1 ? [paint(name.indexOf("950") > 0 ? "surface/surface" : "sidebar/frame"), bound] : [bound];
      card.appendChild(sw); sw.layoutSizingHorizontal = "FILL";
      const meta = AL("VERTICAL", { name: "Meta", itemSpacing: 1 }); meta.paddingLeft = meta.paddingRight = 8; meta.paddingTop = 6; meta.paddingBottom = 8;
      card.appendChild(meta); meta.layoutSizingHorizontal = "FILL";
      const nm = T(name, 12, 16, "Semi Bold"); meta.appendChild(nm); nm.layoutSizingHorizontal = "FILL"; nm.textAutoResize = "HEIGHT";
      meta.appendChild(T(hex.toUpperCase() + (a != null && a < 1 ? " " + Math.round(a * 100) + "%" : ""), 11, 14, "Regular", "text/ink-2"));
      const u = T(usedBy[name] ? "→ " + usedBy[name].join(", ") : "→ (chưa dùng)", 11, 14, "Regular", "text/ink-2");
      meta.appendChild(u); u.layoutSizingHorizontal = "FILL"; u.textAutoResize = "HEIGHT";
    }
  }
  const t2 = T("Tầng 2 · Alias (vai trò, có Light/Dark)", 16, 24, "Semi Bold"); t2.name = "Tier 2 label";
  const oldT2 = colorSec.findChild((n) => n.name === "Tier 2 label"); if (oldT2) oldT2.remove();
  colorSec.insertChild(2, t2);
}

// ---------- Tự kiểm tra ----------
// ---------- Bản tối của cả design system, cùng trang ----------
// Gói Figma chỉ cho 1 mode mỗi bộ biến, nên không chuyển Light/Dark bằng mode được. Thay vào đó:
//  1. Hai bộ biến riêng "GeoAgent / Alias Dark" và "GeoAgent / Component Dark" (cùng tên biến với bản sáng),
//     trỏ về màu gốc bản tối theo file token (giống light-dark() trong src/tokens.css).
//  2. Khung "GeoAgent DS · Dark" = bản sao của "GeoAgent DS", đặt bên phải. Mọi component trong bản sao được thay bằng
//     instance của component gốc: thư viện không bị nhân đôi, sửa component gốc thì bản tối cập nhật theo.
//  3. Mọi màu gắn biến trong bản sao (kể cả bên trong instance) được gắn lại sang biến bản tối cùng tên.
// Chạy lại mỗi lần: khung cũ bị xóa và dựng lại từ bản sáng mới nhất.
const DARK_FRAME = "GeoAgent DS · Dark";
const DARK_COL = { alias: "GeoAgent / Alias Dark", component: "GeoAgent / Component Dark" };

async function buildDarkCopy(page, root) {
  // 1. Bộ biến tối
  await buildDarkFrame(page, root, await syncDarkVars());
}

// Hai bộ biến tối (Alias Dark, Component Dark) theo file token. Trả về bảng đổi biến sáng (id) → biến tối cùng tên,
// biến alias tối theo tên (AD) và màu tối theo tên alias (darkColor) cho khung bản tối.
async function syncDarkVars() {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const all = await figma.variables.getLocalVariablesAsync();
  const inCol = (c) => (c ? Object.fromEntries(all.filter((v) => v.variableCollectionId === c.id).map((v) => [v.name, v])) : {});
  const P = inCol(findCol(cols, "global")), A = inCol(findCol(cols, "alias")), C = inCol(findCol(cols, "component"));
  const ensureCol = (name) => {
    let c = cols.find((x) => x.name === name);
    if (!c) { c = figma.variables.createVariableCollection(name); c.renameMode(c.modes[0].modeId, "Dark"); log.push("+ bộ " + name); }
    return c;
  };
  const ad = ensureCol(DARK_COL.alias), cd = ensureCol(DARK_COL.component);
  const AD = inCol(ad), CD = inCol(cd);
  const adm = ad.modes[0].modeId, cdm = cd.modes[0].modeId;
  const darkColor = {}; // tên alias → màu tối (để lưu trong paint, phòng khi liên kết biến không phân giải)
  for (const info of TOKEN_DATA.semantic) {
    const p = P[info.dark];
    if (!p) continue;
    let v = AD[info.name];
    if (!v) { v = figma.variables.createVariable(info.name, ad, "COLOR"); AD[info.name] = v; }
    v.setValueForMode(adm, { type: "VARIABLE_ALIAS", id: p.id });
    v.scopes = A[info.name] ? A[info.name].scopes : ["ALL_FILLS"];
    v.description = info.desc + " · bản tối → " + info.dark + ". Dùng cho khung " + DARK_FRAME + ".";
    v.setVariableCodeSyntax("WEB", "var(" + info.css + ")");
    const row = PRIMITIVES.find((r) => r[0] === info.dark);
    if (row) darkColor[info.name] = rgbOf(row[1], row[2]);
  }
  for (const info of TOKEN_DATA.component || []) {
    const target = AD[info.alias];
    if (!target) continue;
    let v = CD[info.name];
    if (!v) { v = figma.variables.createVariable(info.name, cd, "COLOR"); CD[info.name] = v; }
    v.setValueForMode(cdm, { type: "VARIABLE_ALIAS", id: target.id });
    v.scopes = C[info.name] ? C[info.name].scopes : ["ALL_FILLS"];
    v.description = info.desc + " · bản tối, trỏ về " + info.alias + " (" + DARK_COL.alias + ").";
    v.setVariableCodeSyntax("WEB", "var(" + info.css + ")");
  }
  // Biến tối đã bỏ khỏi file token
  const keepA = new Set(TOKEN_DATA.semantic.map((s) => s.name)), keepC = new Set((TOKEN_DATA.component || []).map((c) => c.name));
  for (const [n, v] of Object.entries(AD)) if (!keepA.has(n)) { v.remove(); delete AD[n]; }
  for (const [n, v] of Object.entries(CD)) if (!keepC.has(n)) { v.remove(); delete CD[n]; }
  // Biến sáng (id) → biến tối cùng tên + màu tối
  const swap = {};
  for (const [n, v] of Object.entries(A)) if (AD[n]) swap[v.id] = { v: AD[n], c: darkColor[n] };
  for (const [n, v] of Object.entries(C)) {
    const alias = (TOKEN_DATA.component || []).find((c) => c.name === n)?.alias;
    if (CD[n]) swap[v.id] = { v: CD[n], c: darkColor[alias] };
  }
  return { swap, AD, darkColor };
}

async function buildDarkFrame(page, root, { swap, AD, darkColor }) {
  // 2. Bản sao (xóa bản cũ trước)
  for (const old of page.children.filter((n) => n.name === DARK_FRAME)) old.remove();
  const mains = (r) => r.findAll((n) => n.type === "COMPONENT_SET" || (n.type === "COMPONENT" && n.parent.type !== "COMPONENT_SET"));
  const origComps = mains(root);
  const copy = root.clone();
  copy.name = DARK_FRAME;
  copy.x = root.x + root.width + 400;
  copy.y = root.y;
  const copyComps = mains(copy);
  if (copyComps.length !== origComps.length) throw new Error("Bản tối: số component sao chép (" + copyComps.length + ") khác bản gốc (" + origComps.length + ")");
  const toOrig = new Map(); // component trong bản sao → component gốc (cả biến thể)
  copyComps.forEach((c, i) => {
    const o = origComps[i];
    toOrig.set(c.id, o);
    if (c.type === "COMPONENT_SET") c.children.forEach((v, j) => { if (o.children[j]) toOrig.set(v.id, o.children[j]); });
  });
  // Instance ngoài component (mẫu ghép, ô tài liệu) mà trỏ vào component bản sao: trỏ lại về component gốc
  // Lọc ra instance cấp ngoài TRƯỚC khi đổi: đổi một instance thì lớp bên trong nó được dựng lại,
  // node con đã lấy từ trước không còn tồn tại (lỗi "in get_parent … does not exist").
  const insideMainOrInstance = (n) => { for (let p = n.parent; p && p !== copy; p = p.parent) if (p.type === "INSTANCE" || p.type === "COMPONENT" || p.type === "COMPONENT_SET") return true; return false; };
  const topInstances = copy.findAllWithCriteria({ types: ["INSTANCE"] }).filter((i) => !insideMainOrInstance(i));
  for (const inst of topInstances) {
    if (inst.removed) continue;
    const mc = await inst.getMainComponentAsync();
    const o = mc && toOrig.get(mc.id);
    if (o) inst.swapComponent(o);
  }
  // Thay component bản sao bằng instance của component gốc, giữ đúng chỗ
  let replaced = 0;
  for (let i = 0; i < copyComps.length; i++) {
    const c = copyComps[i], o = origComps[i];
    if (c.removed) continue;
    const parent = c.parent, idx = parent.children.indexOf(c);
    let rep;
    if (c.type === "COMPONENT_SET") {
      rep = figma.createFrame();
      rep.name = c.name; rep.fills = []; rep.clipsContent = false;
      rep.resize(Math.max(1, c.width), Math.max(1, c.height));
      c.children.forEach((v, j) => {
        if (!o.children[j]) return;
        const inst = o.children[j].createInstance();
        rep.appendChild(inst);
        inst.x = v.x; inst.y = v.y;
      });
    } else {
      rep = o.createInstance();
    }
    parent.insertChild(idx, rep);
    const auto = "layoutMode" in parent && parent.layoutMode !== "NONE";
    if (!auto) { rep.x = c.x; rep.y = c.y; }
    else if (c.layoutPositioning === "ABSOLUTE") { rep.layoutPositioning = "ABSOLUTE"; rep.x = c.x; rep.y = c.y; }
    else {
      try { if (c.layoutSizingHorizontal === "FILL") rep.layoutSizingHorizontal = "FILL"; } catch (e) {}
      try { if (c.layoutSizingVertical === "FILL") rep.layoutSizingVertical = "FILL"; } catch (e) {}
    }
    c.remove();
    replaced++;
  }

  // 3. Gắn lại màu sang biến bản tối
  const texts = copy.findAllWithCriteria({ types: ["TEXT"] });
  const fontKeys = new Set(), fonts = [];
  for (const t of texts) {
    if (!t.characters.length) continue;
    for (const f of t.getRangeAllFontNames(0, t.characters.length)) { const k = f.family + "|" + f.style; if (!fontKeys.has(k)) { fontKeys.add(k); fonts.push(f); } }
  }
  const missingFonts = new Set();
  for (const f of fonts) { try { await figma.loadFontAsync(f); } catch (e) { missingFonts.add(f.family + "|" + f.style); } }
  let rebound = 0;
  const darken = (paints) => {
    if (!Array.isArray(paints)) return null;
    let changed = false;
    const out = paints.map((p) => {
      const s = p.boundVariables?.color?.id && swap[p.boundVariables.color.id];
      if (!s) return p;
      changed = true; rebound++;
      const base = { type: "SOLID", color: s.c ? { r: s.c.r, g: s.c.g, b: s.c.b } : p.color, opacity: p.opacity == null ? 1 : p.opacity, visible: p.visible !== false };
      return figma.variables.setBoundVariableForPaint(base, "color", s.v);
    });
    return changed ? out : null;
  };
  for (const n of [copy, ...copy.findAll(() => true)]) {
    if (n.type === "TEXT" && n.fills === figma.mixed) {
      if (n.getRangeAllFontNames(0, n.characters.length).some((f) => missingFonts.has(f.family + "|" + f.style))) continue;
      for (const seg of n.getStyledTextSegments(["fills"])) { const f = darken(seg.fills); if (f) n.setRangeFills(seg.start, seg.end, f); }
    } else if ("fills" in n) {
      const f = darken(n.fills); if (f) n.fills = f;
    }
    if ("strokes" in n) { const s = darken(n.strokes); if (s) n.strokes = s; }
    if (darkenEffects(n, swap)) rebound++;
  }
  // Nền khung ngoài cùng là nền trang tối (#1C1210), kể cả khi khung gốc dùng màu chưa gắn biến
  const canvas = AD["surface/canvas"];
  if (canvas) {
    const c = darkColor["surface/canvas"] || { r: 0, g: 0, b: 0 };
    copy.fills = [figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: c.r, g: c.g, b: c.b } }, "color", canvas)];
  }
  // Nhóm Surface ("Nền", mục 01 Color) ở bản tối. Chỉ sửa nhóm này, không đụng component hay nhóm khác.
  const surfaceGroup = copy.findOne((n) => n.name === "Group surface" && "fills" in n);
  if (surfaceGroup) {
    // 1. Nền khung nhóm không gắn biến nên hiện xám #444 mặc định: lấy đúng nền của nhóm bên cạnh (đã đổi sang tối)
    const sibling = surfaceGroup.parent && surfaceGroup.parent.children.find((n) => n !== surfaceGroup && /^Group /.test(n.name) && "fills" in n);
    surfaceGroup.fills = sibling && Array.isArray(sibling.fills) ? sibling.fills : [];
    // 2. Thẻ màu ghi mã của bản sáng (chữ dựng sẵn, không gắn biến): ghi lại theo màu bản tối của token
    const hexA = (name) => { const r = PRIMITIVES.find((x) => x[0] === name); return r ? { hex: r[1].toUpperCase(), a: r[2] } : null; };
    let fixedText = 0;
    for (const meta of surfaceGroup.findAll((n) => n.name === "Meta")) {
      const tx = meta.findAll((n) => n.type === "TEXT");
      if (!tx[0]) continue;
      const info = TOKEN_DATA.semantic.find((s) => s.name === "surface/" + tx[0].characters.trim());
      const d = info && hexA(info.dark);
      if (!d) continue;
      const alpha = d.a != null && d.a < 1;
      const rgb = "rgb(" + [1, 3, 5].map((i) => parseInt(d.hex.slice(i, i + 2), 16)).join(" ") + " / " + d.a + ")";
      for (const t of tx.slice(1)) {
        if (t.getRangeAllFontNames(0, t.characters.length).some((f) => missingFonts.has(f.family + "|" + f.style))) continue;
        let s = t.characters;
        s = s.replace(/#[0-9A-Fa-f]{6}( \d+%)?/, d.hex + (alpha ? " " + Math.round(d.a * 100) + "%" : ""));
        if (alpha) s = s.replace(/rgb\([^)]*\)/, rgb);
        if (s !== t.characters) { t.characters = s; fixedText++; }
      }
    }
    log.push("~ " + DARK_FRAME + " › Group surface: nền theo nhóm bên cạnh, " + fixedText + " dòng mã màu → bản tối");
  }
  // Màu chưa gắn biến (dựng tay/MCP từ trước) không tự đổi sang tối được: đếm để biết còn bao nhiêu chỗ cần gắn biến
  let raw = 0;
  for (const n of copy.findAll(() => true)) {
    for (const key of ["fills", "strokes"]) {
      const ps = key in n ? n[key] : null;
      if (Array.isArray(ps)) raw += ps.filter((p) => p.type === "SOLID" && p.visible !== false && !p.boundVariables?.color).length;
    }
  }
  log.push("+ " + DARK_FRAME + ": " + replaced + " component → instance, " + rebound + " màu gắn biến tối" + (raw ? ", " + raw + " màu chưa gắn biến giữ nguyên" : ""));
}

async function qa(page, root, vars) {
  const out = [];
  const fail = (group, msg) => out.push("✗ [" + group + "] " + msg);
  const pass = (group, msg) => out.push("✓ [" + group + "] " + msg);
  const path = (n) => { const p = []; let x = n; while (x && x !== root && p.length < 5) { p.unshift(x.name); x = x.parent; } return p.join(" › "); };
  const byId = {};
  for (const v of vars) byId[v.id] = v;

  // 1. Đủ thành phần
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const colN = (n) => { const c = cols.find((x) => x.name === n); return c ? c.variableIds.length : 0; };
  const semCol = findCol(cols, "alias"), primCol = findCol(cols, "global"), compCol = findCol(cols, "component");
  (colN(COL.global.name) === PRIMITIVES.length ? pass : fail)("Token", "Tầng 1 Global: " + colN(COL.global.name) + " màu (cần " + PRIMITIVES.length + ")");
  (colN(COL.alias.name) === Object.keys(SEMANTIC_TO_PRIMITIVE).length ? pass : fail)("Token", "Tầng 2 Alias: " + colN(COL.alias.name) + " biến (cần " + Object.keys(SEMANTIC_TO_PRIMITIVE).length + ")");
  const compNeed = (TOKEN_DATA.component || []).length;
  (colN(COL.component.name) === compNeed ? pass : fail)("Token", "Tầng 3 Component: " + colN(COL.component.name) + " biến (cần " + compNeed + ")");
  const aliasIds = new Set(semCol ? semCol.variableIds : []);
  const compBad = vars.filter((v) => compCol && v.variableCollectionId === compCol.id).filter((v) => { const x = Object.values(v.valuesByMode)[0]; return !(x && x.type === "VARIABLE_ALIAS" && aliasIds.has(x.id)); });
  (compBad.length ? fail : pass)("Token", compBad.length ? "Component chưa trỏ về alias: " + compBad.map((v) => v.name).slice(0, 6).join(", ") : "Mọi biến Component đều trỏ về Alias");
  (colN("GeoAgent / Size") === 13 ? pass : fail)("Token", "Bo góc + khoảng cách: " + colN("GeoAgent / Size") + " biến (cần 13)");
  const primIds = new Set(primCol ? primCol.variableIds : []);
  const notAlias = vars.filter((v) => semCol && v.variableCollectionId === semCol.id && v.resolvedType === "COLOR").filter((v) => { const x = Object.values(v.valuesByMode)[0]; return !(x && x.type === "VARIABLE_ALIAS" && primIds.has(x.id)); });
  (notAlias.length ? fail : pass)("Token", notAlias.length ? "Semantic còn mã màu cứng: " + notAlias.map((v) => v.name).slice(0, 8).join(", ") : "Mọi biến semantic đều là alias của primitive");
  const visibleP = vars.filter((v) => primIds.has(v.id) && v.scopes.length);
  (visibleP.length ? fail : pass)("Token", visibleP.length ? "Primitive chưa ẩn khỏi bộ chọn: " + visibleP.map((v) => v.name).join(", ") : "Primitive đã ẩn khỏi bộ chọn màu");
  let direct = 0;
  for (const n of root.findAll((x) => "fills" in x || "strokes" in x)) {
    if (n.parent && n.parent.name && /^Family /.test(n.parent.name)) continue;
    if (n.name === "Swatch" && n.parent && n.parent.parent && /^Family /.test(n.parent.parent.name)) continue; // ô mẫu của bảng primitive
    for (const key of ["fills", "strokes"]) {
      const arr = Array.isArray(n[key]) ? n[key] : [];
      for (const p of arr) if (p.boundVariables && p.boundVariables.color && primIds.has(p.boundVariables.color.id)) { direct++; if (direct <= 5) fail("Token", "Gắn thẳng vào primitive: " + path(n)); }
    }
  }
  if (!direct) pass("Token", "Không node nào gắn thẳng vào primitive (chỉ qua semantic)");
  // Mode Dark
  if (DARK_STATUS.modeId) {
    const sem2 = findCol(cols, "alias");
    const darkId = DARK_STATUS.modeId;
    const missing = vars.filter((v) => sem2 && v.variableCollectionId === sem2.id && v.resolvedType === "COLOR").filter((v) => { const x = v.valuesByMode[darkId]; return !(x && x.type === "VARIABLE_ALIAS" && primIds.has(x.id)); });
    (missing.length ? fail : pass)("Token", missing.length ? "Mode Dark còn biến chưa trỏ về màu gốc: " + missing.map((v) => v.name).slice(0, 6).join(", ") : "Mode Dark: mọi biến vai trò trỏ về màu gốc của giao diện tối");
  } else {
    out.push("• [Token] Chưa có mode Dark trong Figma" + (DARK_STATUS.error ? " (" + DARK_STATUS.error + ")" : "") + ". Bản tối vẫn có trong code và trong tokens.json xuất từ plugin.");
  }
  if (DARK_STATUS.error && DARK_STATUS.modeId) out.push("• [Token] " + DARK_STATUS.error);
  const fb = vars.find((v) => v.name === "avatar/frame-bg" && semCol && v.variableCollectionId === semCol.id); const fbv = fb && (await resolveColor(fb));
  (fbv && Math.abs(fbv.a - 0.16) < 0.01 ? pass : fail)("Nền tảng", "avatar/frame-bg giữ độ trong suốt 16%" + (fbv ? " (a=" + fbv.a.toFixed(2) + ")" : ""));
  const nTs = (await figma.getLocalTextStylesAsync()).length; (nTs >= 14 ? pass : fail)("Nền tảng", nTs + " kiểu chữ (cần 14)");
  const nFx = (await figma.getLocalEffectStylesAsync()).length; (nFx >= 5 ? pass : fail)("Nền tảng", nFx + " đổ bóng (cần 5, gồm bóng ngăn kéo)");
  const iconSets = root.findAll((n) => n.type === "COMPONENT_SET" && n.name === ICON_SET);
  const nIcons = iconSets.length === 1 ? iconSets[0].children.filter((n) => n.name.indexOf("Icon=") === 0).length : 0;
  // chevron-up/down, external-link có thể đã nằm trong 39 icon gốc của file: chỉ cộng khi chưa có
  const ICON_MAYBE_BASE = ["plus", "chevron-up", "chevron-down", "external-link"];
  const iconMin = 39 + Object.keys(ICON_SVG).length - ICON_MAYBE_BASE.length - ICON_REMOVED.length, iconMax = iconMin + ICON_MAYBE_BASE.length;
  (iconSets.length === 1 ? pass : fail)("Icon", "Bộ icon " + ICON_SET + ": " + iconSets.length + " bộ trong khung GeoAgent DS (cần 1)");
  (nIcons >= iconMin && nIcons <= iconMax ? pass : fail)("Icon", nIcons + " icon là biến thể (cần " + iconMin + "–" + iconMax + ")");
  const missingIcons = Object.keys(ICON_SVG).filter((n) => !(iconSets[0] && iconSets[0].children.some((c) => c.name === "Icon=" + n)));
  (missingIcons.length ? fail : pass)("Icon", missingIcons.length ? "Thiếu " + missingIcons.join(", ") : "Đủ icon plugin cần");
  const looseIcons = root.findAll((n) => n.type === "COMPONENT" && n.name.indexOf("Icon/") === 0).length;
  (looseIcons === 0 ? pass : fail)("Icon", looseIcons ? looseIcons + " icon còn là component lẻ, chưa vào bộ" : "Không còn icon lẻ ngoài bộ");
  // Bot Avatar: nền gắn brand/brand-mark, bên trong đúng một instance Icon=assistant đang hiện, màu gold
  for (const ba of root.findAll((n) => n.type === "COMPONENT_SET" && n.name === "Bot Avatar")) {
    const bad = [];
    let okInfo = "";
    for (const v of ba.children) {
      const bgId = v.fills?.[0]?.boundVariables?.color?.id;
      const inst = v.findOne((n) => n.type === "INSTANCE");
      const mc = inst && (await inst.getMainComponentAsync());
      const glyph = inst && inst.findOne((n) => ("fills" in n && n.fills.length) || ("strokes" in n && n.strokes.length));
      const paintOf = glyph && ((glyph.fills && glyph.fills[0]) || (glyph.strokes && glyph.strokes[0]));
      const glyphId = paintOf?.boundVariables?.color?.id;
      const why = [];
      const hex = (c) => c && typeof c === "object" && "r" in c ? hexStr(c) : String(c && c.type ? c.type : c);
      // Màu Figma thật sự dùng cho nút này (theo mode đang áp), và màu lưu trong paint (hiện khi liên kết hỏng)
      let shown = null;
      try { shown = byId[bgId] ? byId[bgId].resolveForConsumer(v).value : null; } catch (e) { shown = "lỗi phân giải: " + e.message; }
      const stored = v.fills?.[0]?.color;
      const col = byId[bgId] ? (cols.find((c) => c.id === byId[bgId].variableCollectionId)?.name || "bộ đã xóa") : "";
      if (!["bot-avatar/bg", "brand/brand-mark"].includes(byId[bgId]?.name)) why.push("nền " + (byId[bgId]?.name || "không gắn biến"));
      else if (shown && typeof shown === "object" && shown.r < 0.1 && shown.g < 0.1 && shown.b < 0.1) why.push("nền " + byId[bgId].name + " (" + col + ") phân giải ra " + hex(shown) + ", màu lưu " + hex(stored));
      if (!inst || !inst.visible) why.push("không có dấu hiệu");
      else if (mc?.name !== "Icon=assistant") why.push("dấu hiệu là " + (mc ? mc.name : "instance mất component gốc"));
      if (inst && !["bot-avatar/icon", "brand/mark-glyph"].includes(byId[glyphId]?.name)) why.push("màu dấu hiệu " + (byId[glyphId]?.name || "không gắn biến"));
      if (why.length) bad.push(v.name + ": " + why.join(", "));
      else okInfo = byId[bgId].name + " → " + hex(shown);
    }
    (bad.length ? fail : pass)("Component", bad.length ? "Bot Avatar lỗi: " + bad.join("; ") : "Bot Avatar: nền " + okInfo + ", dấu hiệu Icon=assistant màu vàng");
  }
  const EXPECT = { "Icon Button": 6, "Button / Primary": 4, "Round Button": 6, "Scroll Button": 4, "Avatar": 30, "Bot Avatar": 2, "Conversation Item": 6, "Search Field": 3, "Menu Item": 4, "Chat Header": 2, "Composer": 5, "Status Message": 2, "Dialog": 2 };
  for (const gone of ["Filter Tab", "Language Select"]) {
    const k = root.findAll((n) => n.type === "COMPONENT_SET" && n.name === gone).length;
    (k === 0 ? pass : fail)("Component", gone + (k ? ": vẫn còn, cần xóa (app không dùng nữa)" : ": đã bỏ (app không dùng nữa)"));
  }
  for (const name of Object.keys(EXPECT)) {
    const sets = root.findAll((n) => n.type === "COMPONENT_SET" && n.name === name);
    if (sets.length !== 1) { fail("Component", name + ": có " + sets.length + " bộ (cần 1)"); continue; }
    const k = sets[0].children.length;
    (k === EXPECT[name] ? pass : fail)("Component", name + ": " + k + " biến thể (cần " + EXPECT[name] + ")");
  }
  for (const name of ["Message / User", "Message / Bot", "Typing Indicator", "Data Table", "Filter Bar", "Menu / Filter", "Menu / Conversation", "Menu / Account", "Answer Footer", "Empty State"]) {
    const k = root.findAll((n) => n.type === "COMPONENT" && n.name === name).length;
    (k === 1 ? pass : fail)("Component", name + ": " + k + " (cần 1)");
  }
  for (const name of ["Đăng nhập", "Sidebar", "Màn chat (máy tính)"]) {
    (root.findOne((n) => n.name === name) ? pass : fail)("Mẫu ghép", name);
  }
  // Điện thoại: đủ 5 màn, rộng 375, không phần tử nào tràn ngang (trừ lớp phủ/ngăn kéo cố ý nằm trên)
  for (const name of ["Mobile / Login", "Mobile / Chat", "Mobile / Drawer open", "Mobile / Web open", "Mobile / Web (chat thu gọn)"]) {
    const f = root.findOne((n) => n.type === "FRAME" && n.name === name);
    if (!f) { fail("Điện thoại", "Thiếu " + name); continue; }
    const fb = f.absoluteBoundingBox; let wide = 0;
    // Chỉ xét node thật sự hiện: bỏ cả node nằm trong khung đang ẩn (vd. đoạn trích khi Reply = false;
    // khung ẩn không được auto layout co lại nên chữ bên trong giữ bề rộng cũ, không phải lỗi hiển thị)
    const shown = (x) => { for (let p = x; p && p !== f; p = p.parent) if (!p.visible) return false; return true; };
    for (const n of f.findAll(shown)) {
      const b = n.absoluteBoundingBox; if (!b) continue;
      if (b.x < fb.x - 1 || b.x + b.width > fb.x + fb.width + 1) { wide++; if (wide <= 3) fail("Điện thoại", name + ": tràn ngang " + path(n)); }
    }
    if (!wide) pass("Điện thoại", name + ": " + Math.round(f.width) + " × " + Math.round(f.height) + ", không tràn ngang");
  }

  // 2. Node lẻ ngoài khung chính
  const strays = page.children.filter((n) => n !== root && n.name !== DARK_FRAME);

  // 3a. Bản tối: có đủ, không chứa component gốc (chỉ instance), không còn màu gắn biến bản sáng
  const darks = page.children.filter((n) => n.name === DARK_FRAME);
  if (darks.length !== 1) fail("Bản tối", "Có " + darks.length + " khung " + DARK_FRAME + " (cần 1)");
  else {
    const d = darks[0];
    const comps = d.findAllWithCriteria({ types: ["COMPONENT", "COMPONENT_SET"] }).length;
    const lightCols = new Set(cols.filter((c) => c.name === COL.alias.name || c.name === COL.component.name).map((c) => c.id));
    let lightLeft = 0;
    const seen = (paints) => { if (Array.isArray(paints)) for (const p of paints) { const id = p.boundVariables?.color?.id; if (id && byId[id] && lightCols.has(byId[id].variableCollectionId)) lightLeft++; } };
    for (const n of [d, ...d.findAll(() => true)]) { if ("fills" in n) seen(n.fills); if ("strokes" in n) seen(n.strokes); }
    (comps === 0 ? pass : fail)("Bản tối", comps ? comps + " component gốc bị nhân đôi trong bản tối" : "Bản tối chỉ dùng instance của component gốc (không nhân đôi thư viện)");
    (lightLeft === 0 ? pass : fail)("Bản tối", lightLeft ? lightLeft + " màu trong bản tối còn gắn biến bản sáng" : "Mọi màu gắn biến trong bản tối đều trỏ về bộ " + DARK_COL.alias + " / " + DARK_COL.component);
  }
  (strays.length === 0 ? pass : fail)("Trang", strays.length ? "Node nằm ngoài khung GeoAgent DS: " + strays.map((n) => n.type + " " + n.name).slice(0, 8).join(", ") : "Không có node lẻ");

  // 3. Biến thể chồng lên nhau trong bộ
  let overlaps = 0;
  for (const s of root.findAll((n) => n.type === "COMPONENT_SET")) {
    const ch = s.children;
    for (let i = 0; i < ch.length; i++) for (let j = i + 1; j < ch.length; j++) {
      const a = ch[i], b = ch[j];
      if (a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1) { overlaps++; if (overlaps <= 5) fail("Bố cục", "Chồng nhau: " + s.name + " › " + a.name + " / " + b.name); }
    }
  }
  if (!overlaps) pass("Bố cục", "Không có biến thể chồng nhau");

  // 4. Chữ tràn khỏi khung cha
  const texts = root.findAll((n) => n.type === "TEXT" && n.visible);
  let overflow = 0;
  for (const t of texts) {
    const p = t.parent; const a = t.absoluteBoundingBox, b = p && p.absoluteBoundingBox;
    if (!a || !b || p.type === "GROUP") continue;
    if (a.x < b.x - 1 || a.y < b.y - 1 || a.x + a.width > b.x + b.width + 1 || a.y + a.height > b.y + b.height + 1) { overflow++; if (overflow <= 8) fail("Chữ", "Tràn khung: " + path(t) + " \"" + t.characters.slice(0, 30) + "\""); }
  }
  if (!overflow) pass("Chữ", texts.length + " ô chữ, không ô nào tràn khung");

  // 5. Tương phản chữ (WCAG: 4.5:1 chữ thường, 3:1 chữ lớn)
  const solid = async (p) => {
    if (!p || p.type !== "SOLID" || p.visible === false) return null;
    let c = p.color;
    if (p.boundVariables && p.boundVariables.color) {
      const v = byId[p.boundVariables.color.id] || (await figma.variables.getVariableByIdAsync(p.boundVariables.color.id));
      if (v) c = await resolveColor(v);
    }
    // Độ trong suốt có thể nằm ở lớp tô (opacity) hoặc trong giá trị biến (kênh a)
    return { c: { r: c.r, g: c.g, b: c.b }, o: (p.opacity == null ? 1 : p.opacity) * (c.a == null ? 1 : c.a) };
  };
  const lum = (c) => { const f = (x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const mix = (fg, bg, o) => ({ r: fg.r * o + bg.r * (1 - o), g: fg.g * o + bg.g * (1 - o), b: fg.b * o + bg.b * (1 - o) });
  const bgOf = async (t) => {
    const tb = t.absoluteBoundingBox; let x = t.parent; let over = null;
    while (x && x.type !== "PAGE") {
      const fills = "fills" in x && Array.isArray(x.fills) ? x.fills.filter((f) => f.visible !== false) : [];
      const top = fills[fills.length - 1];
      if (top && top.type === "GRADIENT_LINEAR" && top.gradientStops.length === 4) {
        const bb = x.absoluteBoundingBox; const rel = (tb.y + tb.height / 2 - bb.y) / bb.height;
        const base = rel < top.gradientStops[1].position ? top.gradientStops[0].color : top.gradientStops[3].color;
        return over ? mix(over.c, base, over.o) : base;
      }
      if (top && top.type === "SOLID") {
        const s = await solid(top);
        if (s.o >= 0.99) return over ? mix(over.c, s.c, over.o) : s.c;
        if (!over) over = s; // lớp bán trong suốt: trộn với nền bên dưới
      }
      x = x.parent;
    }
    return { r: 1, g: 1, b: 1 };
  };
  let low = 0, checked = 0;
  for (const t of texts) {
    if (!t.characters.trim() || t.fills === figma.mixed) continue;
    const f = await solid(t.fills[0]); if (!f) continue;
    const bg = await bgOf(t); const fg = f.o < 1 ? mix(f.c, bg, f.o) : f.c;
    const L1 = lum(fg), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = t.fontSize === figma.mixed ? 14 : t.fontSize;
    const bold = t.fontName !== figma.mixed && /Bold|Semi/.test(t.fontName.style);
    const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
    checked++;
    if (ratio < need - 0.01) { low++; if (low <= 8) fail("Tương phản", ratio.toFixed(2) + ":1 < " + need + " — " + path(t) + " \"" + t.characters.slice(0, 24) + "\""); }
  }
  if (!low) pass("Tương phản", checked + " ô chữ đạt 4.5:1 (chữ lớn 3:1)");

  // 6. Màu chưa gắn biến trong component
  let raw = 0;
  for (const n of root.findAll((x) => (x.type === "COMPONENT" || x.type === "INSTANCE" || x.type === "FRAME" || x.type === "TEXT" || x.type === "VECTOR" || x.type === "ELLIPSE" || x.type === "RECTANGLE") && !!x.parent && (x.parent.type === "COMPONENT" || x.parent.type === "COMPONENT_SET" || (x.parent.parent && (x.parent.parent.type === "COMPONENT")) ))) {
    const fills = Array.isArray(n.fills) ? n.fills : [];
    for (const p of fills) if (p.type === "SOLID" && p.visible !== false && !(p.boundVariables && p.boundVariables.color)) { raw++; if (raw <= 6) fail("Biến", "Màu cứng: " + path(n)); }
  }
  if (!raw) pass("Biến", "Màu trong component đều gắn biến");

  // 7. Kiểu chữ chưa gắn (chữ trong component)
  const unstyled = root.findAll((n) => n.type === "TEXT" && n.textStyleId === "" && !!n.parent && (n.parent.type === "COMPONENT" || (n.parent.parent && n.parent.parent.type === "COMPONENT"))).length;
  out.push((unstyled ? "• " : "✓ ") + "[Chữ] " + unstyled + " ô chữ trong component dùng cỡ chữ riêng, không gắn kiểu chữ (Avatar, menu, chân câu trả lời: cố ý theo code)");

  const bad = out.filter((l) => l[0] === "✗").length;
  out.unshift("GeoAgent DS — tự kiểm tra: " + (bad ? bad + " lỗi" : "đạt tất cả") + "\n" + log.join(" · ") + "\n");
  return out.join("\n");
}

const showReport = (text, tokens) => {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const tokenJs = JSON.stringify(tokens || "").replace(/</g, "\\u003c");
  figma.showUI(
    `<style>body{font:12px/1.5 Inter,system-ui,sans-serif;margin:0;padding:12px;color:#1d1416}
     textarea{width:100%;height:330px;box-sizing:border-box;font:12px/1.5 ui-monospace,Consolas,monospace;border:1px solid #d9cdc8;border-radius:8px;padding:8px}
     .row{display:flex;gap:8px;margin-top:10px}button{font:600 13px Inter,system-ui;border-radius:8px;padding:8px 14px;border:1px solid #958884;background:#fff;cursor:pointer}
     button.p{background:#a3141a;border-color:#a3141a;color:#fff}button:focus-visible{outline:2px solid #1a5fd6;outline-offset:2px}</style>
     <textarea id="r" readonly>${esc}</textarea>
     <div class="row"><button class="p" id="c">Sao chép báo cáo</button><button id="t" ${tokens ? "" : "disabled"}>Tải tokens.json</button><button id="x">Đóng</button><span id="s" role="status"></span></div>
     <script>
       const r=document.getElementById('r');
       const TOKENS=${tokenJs};
       document.getElementById('t').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([TOKENS],{type:'application/json'}));a.download='geoagent.tokens.json';document.body.appendChild(a);a.click();a.remove();document.getElementById('s').textContent='Chép đè vào tokens/geoagent.tokens.json rồi chạy npm run tokens';};
       document.getElementById('c').onclick=()=>{r.select();document.execCommand('copy');document.getElementById('s').textContent='Đã sao chép';};
       document.getElementById('x').onclick=()=>parent.postMessage({pluginMessage:'close'},'*');
     </script>`,
    { width: 560, height: 420, title: "GeoAgent DS — báo cáo" }
  );
  figma.ui.onmessage = (m) => { if (m === "close") figma.closePlugin(); };
};

// ---------- Bản sáng cho các màn (lệnh menu "Tạo bản sáng cho các màn") ----------
// Trang "Mobile" có section "Dark mode" (nằm trong section "Setting theme") chứa toàn bộ màn ở giao diện tối.
// Lệnh này sao chép nguyên section đó ra một section mới đặt bên phải các section hiện có, rồi đổi màu sang bản sáng.
// Bản tối không bị sửa. Section "Light mode" dựng tay sẵn có trên trang cũng không bị đụng tới:
// khi chạy lại, plugin chỉ xóa section do chính nó tạo (đánh dấu bằng pluginData).
const DARK_SECTION_ID = "145:11398"; // section "Dark mode" trong file GeoAgent, trang Mobile (47:561)
const DARK_SECTION_NAME = "Dark mode";
const LIGHT_SECTION = "Light mode (từ Dark mode)";
const LIGHT_MARK = "geoagent-light-copy";

async function buildLightScreens() {
  // 1. Section nguồn: đang chọn một khung/section thì lấy nó; không thì tìm section "Dark mode"
  let src = figma.currentPage.selection.length === 1 ? figma.currentPage.selection[0] : null;
  if (!src || !("clone" in src)) src = await figma.getNodeByIdAsync(DARK_SECTION_ID).catch(() => null);
  if (!src || src.removed) {
    for (const p of figma.root.children) {
      await p.loadAsync();
      src = p.findOne((n) => n.type === "SECTION" && n.name === DARK_SECTION_NAME);
      if (src) break;
    }
  }
  if (!src) throw new Error('Không thấy section "' + DARK_SECTION_NAME + '". Chọn section/khung bản tối rồi chạy lại.');
  let page = src;
  while (page.type !== "PAGE") page = page.parent;
  await figma.setCurrentPageAsync(page);
  for (const old of page.children.filter((n) => n.getPluginData(LIGHT_MARK) === "1")) old.remove();
  const sources = [src];

  // 2. Bảng tra màu
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const all = await figma.variables.getLocalVariablesAsync();
  const inCol = (c) => (c ? Object.fromEntries(all.filter((v) => v.variableCollectionId === c.id).map((v) => [v.name, v])) : {});
  const aliasCol = findCol(cols, "alias"), compCol = findCol(cols, "component"), globalCol = findCol(cols, "global");
  const A = inCol(aliasCol), C = inCol(compCol);
  const darkCols = cols.filter((c) => Object.values(DARK_COL).includes(c.name));
  const darkColIds = new Set(darkCols.map((c) => c.id));
  const globalById = new Map(all.filter((v) => globalCol && v.variableCollectionId === globalCol.id).map((v) => [v.id, v.name]));
  const prim = Object.fromEntries(PRIMITIVES.map(([name, hex, a]) => [name, { hex: hex.toLowerCase(), a: a == null ? null : a }]));
  const semInfo = Object.fromEntries(TOKEN_DATA.semantic.map((s) => [s.name, s]));
  const compAlias = Object.fromEntries((TOKEN_DATA.component || []).map((c) => [c.name, c.alias]));
  const lightOf = (aliasName) => { const s = semInfo[aliasName]; return s ? prim[s.light] : null; };
  // Biến bản tối (id) → biến bản sáng cùng tên ở bộ Alias / Component
  const swap = {};
  for (const v of all) {
    if (!darkColIds.has(v.variableCollectionId)) continue;
    const isComp = darkCols.find((c) => c.id === v.variableCollectionId).name === DARK_COL.component;
    const target = isComp ? C[v.name] : A[v.name];
    if (target) swap[v.id] = { v: target, c: lightOf(isComp ? compAlias[v.name] : v.name) };
  }
  // Màu gốc của bản tối (hex + alpha) → các vai trò dùng màu đó ở bản tối
  const key = (hex, a) => hex.toLowerCase() + "|" + (a == null || a >= 0.995 ? 1 : Math.round(a * 100));
  const byDark = {};
  for (const s of TOKEN_DATA.semantic) {
    const p = prim[s.dark];
    if (!p || !A[s.name]) continue;
    (byDark[key(p.hex, p.a)] = byDark[key(p.hex, p.a)] || []).push(s.name);
  }
  const toHex = (c) => "#" + [c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");

  // Một màu tối có thể ứng với nhiều vai trò (vd. dusk/900 vừa là nền sidebar vừa là nền thẻ). Chọn theo loại nét
  // (chữ/icon, viền, nền) và theo vùng chứa node (sidebar/đăng nhập hay vùng nội dung).
  const INK = /^(text\/|sidebar\/on-frame|avatar\/.*-fg$|brand\/gold-ink$|state\/focus$)/;
  const LINE = /^(border\/|sidebar\/frame-edge$|sidebar\/divider$|state\/focus$)/;
  const SURF_RE = /card|thẻ|menu|popup|dialog|hộp thoại|sheet|composer|message|bubble|tin nhắn|header|web|table|bảng|tooltip|quote/i;
  const FRAME_RE = /sidebar|drawer|ngăn kéo|danh sách hội thoại|conversation|search|tìm|login|đăng nhập|brand|rail|filter|user/i;
  // Tên cả màn ("Sidebar Screen …") không tính là vùng: màn đó có cả ngăn kéo lẫn vùng chat phía sau.
  // Riêng màn đăng nhập thì cả nền là màu khung (đỏ ở bản sáng).
  // Màn đăng nhập: cả màn là nền khung (đỏ ở bản sáng), kể cả thanh trạng thái và thanh home; chỉ thẻ chào mừng là vùng nội dung.
  const LOGIN_RE = /login|loading|đăng nhập/i; // màn tải nằm chung lớp nền đỏ với màn đăng nhập (Root.jsx, bg-frame)
  const zoneOf = (n) => {
    let screen = null;
    for (let p = n; p && p.type !== "PAGE"; p = p.parent) if (/screen|màn/i.test(p.name)) { screen = p; break; }
    const login = screen && LOGIN_RE.test(screen.name);
    for (let p = n; p && p.type !== "PAGE"; p = p.parent) {
      if (/screen|màn/i.test(p.name) && !LOGIN_RE.test(p.name)) continue;
      if (login && /header|bottom ?nav|status/i.test(p.name)) return "frame";
      if (SURF_RE.test(p.name)) return "surface";
      if (FRAME_RE.test(p.name)) return "frame";
    }
    return "surface";
  };
  const isIcon = (n) => { for (let p = n; p && p.type !== "PAGE"; p = p.parent) if (/^icon|\bicon\b/i.test(p.name)) return true; return false; };
  const kindOf = (n, prop) => {
    if (n.type === "TEXT") return "ink";
    if (["VECTOR", "BOOLEAN_OPERATION", "LINE", "STAR", "POLYGON"].includes(n.type) && isIcon(n)) return "ink";
    return prop === "strokes" ? "line" : "fill";
  };
  const ORDER = ["surface/", "text/", "border/", "brand/", "state/", "avatar/", "sidebar/"];
  const rank = (name) => { const i = ORDER.findIndex((p) => name.startsWith(p)); return i < 0 ? ORDER.length : i; };
  const guessed = [];
  const pick = (cands, n, prop) => {
    const kind = kindOf(n, prop), zone = zoneOf(n);
    const byKind = cands.filter((c) => (kind === "ink" ? INK.test(c) : kind === "line" ? LINE.test(c) : !INK.test(c) && !LINE.test(c)));
    let list = byKind.length ? byKind : cands;
    const byZone = list.filter((c) => (zone === "frame") === c.startsWith("sidebar/"));
    if (byZone.length) list = byZone;
    list = list.slice().sort((a, b) => rank(a) - rank(b));
    const lights = new Set(list.map((c) => { const l = lightOf(c); return l ? key(l.hex, l.a) : c; }));
    if (lights.size > 1) guessed.push(n);
    return list[0];
  };

  // 3. Sao chép ra cấp trên cùng của trang, đặt bên phải mọi thứ đang có, ngang hàng với bản tối
  const box = src.absoluteBoundingBox || { x: src.x, y: src.y };
  const right = Math.max(...page.children.map((n) => (n.absoluteBoundingBox ? n.absoluteBoundingBox.x + n.absoluteBoundingBox.width : n.x + n.width)));
  const copy = src.clone();
  page.appendChild(copy);
  copy.x = right + 400; copy.y = box.y;
  copy.name = src.type === "SECTION" ? LIGHT_SECTION : src.name;
  copy.setPluginData(LIGHT_MARK, "1");
  // Nền section: nền trang sáng (section bản tối thường để nền tối hoặc chưa gắn biến)
  const canvasLight = lightOf("surface/canvas");
  if (copy.type === "SECTION" && A["surface/canvas"] && canvasLight) {
    const c = rgbOf(canvasLight.hex);
    copy.fills = [figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: c.r, g: c.g, b: c.b } }, "color", A["surface/canvas"])];
  }
  const copies = [copy];
  const section = copy;

  // 4. Bỏ mode Dark đặt riêng trên khung (bản tối dựng bằng mode của bộ Alias)
  let modesCleared = 0;
  const colById = new Map(cols.map((c) => [c.id, c]));
  for (const root of copies) {
    for (const n of [root, ...("findAll" in root ? root.findAll(() => true) : [])]) {
      const modes = n.explicitVariableModes;
      if (!modes) continue;
      for (const [colId, modeId] of Object.entries(modes)) {
        const col = colById.get(colId);
        if (!col || darkColIds.has(colId) || modeId === col.modes[0].modeId) continue;
        try { n.clearExplicitVariableModeForCollection(col); modesCleared++; } catch (e) { /* node trong instance không đổi được mode */ }
      }
    }
  }

  // 5. Đổi màu: biến tối → biến sáng cùng tên; màu cứng hoặc màu gốc của bản tối → biến vai trò bản sáng
  const nodes = [];
  for (const root of copies) nodes.push(root, ...("findAll" in root ? root.findAll(() => true) : []));
  const fontKeys = new Set(), missingFonts = new Set();
  for (const t of nodes) {
    if (t.type !== "TEXT" || !t.characters.length) continue;
    for (const f of t.getRangeAllFontNames(0, t.characters.length)) {
      const k = f.family + "|" + f.style;
      if (fontKeys.has(k)) continue;
      fontKeys.add(k);
      try { await figma.loadFontAsync(f); } catch (e) { missingFonts.add(k); }
    }
  }
  const stat = { variable: 0, raw: 0, kept: 0, failed: 0, near: 0, white: 0 };
  const pathOf = (n) => { const out = []; for (let p = n; p && p !== copy && p.type !== "PAGE"; p = p.parent) out.unshift(p.name); return out.join(" › "); };
  // Màu cứng không khớp bảng màu tối: gom theo mã để báo cáo (ví dụ đầu tiên của mỗi mã)
  const keptHex = new Map();
  const noteKept = (hex, a, n) => {
    const k = hex.toUpperCase() + (a != null && a < 0.995 ? " " + Math.round(a * 100) + "%" : "");
    const e = keptHex.get(k) || { count: 0, sample: pathOf(n) };
    e.count++; keptHex.set(k, e);
  };
  // Mã lệch nhẹ so với bảng màu tối (dựng tay, chọn màu bằng mắt): khớp màu gần nhất nếu cách ≤ 16/255 mỗi kênh tổng hợp
  const darkKeys = Object.keys(byDark).map((k) => { const [h, a] = k.split("|"); return { k, h, a, rgb: [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) }; });
  const nearest = (hex, a) => {
    const ab = a == null || a >= 0.995 ? "1" : String(Math.round(a * 100));
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    let best = null, bd = 17;
    for (const d of darkKeys) {
      if (d.a !== ab && d.a !== "1") continue;
      const dist = Math.hypot(rgb[0] - d.rgb[0], rgb[1] - d.rgb[1], rgb[2] - d.rgb[2]);
      if (dist < bd) { bd = dist; best = d.k; }
    }
    return best ? byDark[best] : null;
  };
  // Một màu (biến hoặc mã) → { v: biến sáng, c: {hex, a} màu sáng, alphaFromToken } hoặc null nếu không thuộc bảng màu tối
  const resolve = (vid, color, opacity, n, prop) => {
    const s = vid && swap[vid];
    if (s) return { v: s.v, c: s.c, fromVar: true };
    let hex, a;
    if (vid) {
      const pn = globalById.get(vid);
      if (!pn || !prim[pn]) return null; // biến sáng hoặc biến khác: giữ nguyên
      hex = prim[pn].hex; a = prim[pn].a;
    } else { hex = toHex(color); a = opacity; }
    // Logo (màu thương hiệu giống nhau ở hai giao diện) và trang web nhúng (luôn hiển thị giao diện sáng): giữ nguyên
    for (let p = n; p && p !== copy && p.type !== "PAGE"; p = p.parent) if (/logo|iframe|embedded page/i.test(p.name)) return null;
    const exact = byDark[key(hex, a)];
    let cands = exact || byDark[key(hex, 1)];
    // Chữ / icon trắng trên nền tối (giờ, thanh trạng thái, icon): ở bản tối nghĩa là chữ chính (dusk/50) → bản sáng dùng chữ chính.
    // Khối nền màu trắng thì giữ nguyên.
    // Vai trò chọn thẳng, không đoán: vùng khung (sidebar, màn đăng nhập) → sidebar/on-frame, còn lại → text/ink.
    // Thanh home của màn đăng nhập (khung trắng nhỏ trên nền đỏ) cũng tính vào đây.
    let role = null;
    if (!cands && !vid && hex === "#ffffff" && (a == null || a >= 0.995)
      && (["TEXT", "VECTOR", "BOOLEAN_OPERATION", "LINE", "STAR", "POLYGON", "ELLIPSE"].includes(n.type)
        || (isIcon(n) && n.width <= 48 && n.height <= 48) // khung icon nhỏ tô trắng (icon thanh trạng thái)
        || (zoneOf(n) === "frame" && n.height <= 8))) { // thanh home trên nền khung
      role = zoneOf(n) === "frame" ? "sidebar/on-frame" : "text/ink";
      stat.white++;
    }
    if (!role) {
      if (!cands && !vid) { cands = nearest(hex, a); if (cands) stat.near++; }
      if (!cands) { if (!vid) noteKept(hex, a, n); return vid ? null : { kept: true }; }
      role = pick(cands, n, prop);
    }
    const l = lightOf(role);
    if (!l || !A[role]) return null;
    // Màu tối có alpha riêng (vd. scrim đen 55%) thì lấy alpha của bản sáng; còn lại giữ độ mờ của lớp
    return { v: A[role], c: l, alphaFromToken: !!exact && a != null && a < 0.995 };
  };
  const lighten = (paints, n, prop) => {
    if (!Array.isArray(paints)) return null;
    let changed = false;
    const out = paints.map((p) => {
      if (p.type === "SOLID") {
        const r = resolve(p.boundVariables?.color?.id, p.color, p.opacity, n, prop);
        if (!r) return p;
        if (r.kept) { stat.kept++; return p; }
        changed = true; r.fromVar ? stat.variable++ : stat.raw++;
        const c = r.c ? rgbOf(r.c.hex) : p.color;
        const opacity = r.c && r.c.a != null ? r.c.a : r.alphaFromToken ? 1 : (p.opacity == null ? 1 : p.opacity);
        // Gắn biến có thể đặt lại độ mờ theo biến (thường 100%): gán lại độ mờ của lớp, không thì lớp phủ mờ thành lớp đặc
        const bound = figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: c.r, g: c.g, b: c.b }, opacity, visible: p.visible !== false }, "color", r.v);
        return Object.assign({}, bound, { opacity, blendMode: p.blendMode || "NORMAL" });
      }
      if (/^GRADIENT_/.test(p.type)) {
        // Dải chuyển màu (vd. dải mờ dưới header chat): đổi từng điểm màu, giữ alpha của điểm
        let any = false;
        const stops = p.gradientStops.map((st) => {
          const r = resolve(st.boundVariables?.color?.id, st.color, st.color.a, n, prop);
          if (!r || r.kept || !r.c) return st;
          any = true;
          const c = rgbOf(r.c.hex);
          return { position: st.position, color: { r: c.r, g: c.g, b: c.b, a: st.color.a }, boundVariables: { color: { type: "VARIABLE_ALIAS", id: r.v.id } } };
        });
        if (!any) return p;
        changed = true; stat.raw++;
        return Object.assign({}, p, { gradientStops: stops });
      }
      return p;
    });
    return changed ? out : null;
  };
  // Gán màu; điểm gradient không nhận biến thì gán lại chỉ bằng màu sáng
  const plain = (ps) => ps.map((p) => (p.gradientStops ? Object.assign({}, p, { gradientStops: p.gradientStops.map((st) => ({ position: st.position, color: st.color })) }) : p));
  const assign = (set, ps) => { try { set(ps); } catch (e) { try { set(plain(ps)); } catch (e2) { stat.failed++; } } };
  for (const n of nodes) {
    if (n.removed) continue;
    if (n.type === "TEXT" && n.fills === figma.mixed) {
      if (n.getRangeAllFontNames(0, n.characters.length).some((f) => missingFonts.has(f.family + "|" + f.style))) continue;
      for (const seg of n.getStyledTextSegments(["fills"])) { const f = lighten(seg.fills, n, "fills"); if (f) assign((ps) => n.setRangeFills(seg.start, seg.end, ps), f); }
    } else if ("fills" in n) {
      const f = lighten(n.fills, n, "fills"); if (f) assign((ps) => { n.fills = ps; }, f);
    }
    if ("strokes" in n) { const s = lighten(n.strokes, n, "strokes"); if (s) assign((ps) => { n.strokes = ps; }, s); }
  }

  // 5b. Màn đăng nhập: đặt lại màu theo vai trò trong app (Root.jsx + Welcome.jsx), bất kể bản tối gắn biến nào.
  // Ở bản tối nền thẻ và nền sidebar cùng một màu (#2A1A17) nên thẻ hay bị gắn nhầm biến sidebar → bản sáng thành thẻ đỏ.
  //   Nền màn, Header, Body, BottomNav: sidebar/bg (đỏ) · chữ/icon/thanh home trên nền đó: sidebar/text
  //   Welcome Card: login-card/bg · tiêu đề: login-card/text · chữ khác: login-card/text-muted · đường kẻ: login-card/divider
  //   Giữ nguyên: nút Đăng nhập (instance), logo, ảnh, tai thỏ (đen)
  const roleVar = (name) => C[name] || A[name] || null;
  const roleColor = (name) => lightOf(compAlias[name] || name);
  const solidOf = (name, opacity) => {
    const v = roleVar(name), l = roleColor(name);
    if (!v || !l) return null;
    const c = rgbOf(l.hex);
    const o = opacity == null ? 1 : opacity;
    return Object.assign({}, figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: c.r, g: c.g, b: c.b }, opacity: o }, "color", v), { opacity: o });
  };
  const recolor = (n, prop, name) => {
    const ps = n[prop];
    if (!Array.isArray(ps) || !ps.some((p) => p.type === "SOLID")) return false;
    const out = ps.map((p) => (p.type === "SOLID" ? solidOf(name, p.opacity) || p : p));
    assign((x) => { n[prop] = x; }, out);
    return true;
  };
  const isBlack = (n) => Array.isArray(n.fills) && n.fills.some((p) => p.type === "SOLID" && !p.boundVariables?.color && toHex(p.color) === "#000000");
  const keepLogin = (n) => { for (let p = n; p; p = p.parent) { if (p.type === "INSTANCE" || /logo|button|gotix|image|ảnh/i.test(p.name)) return true; if (/screen/i.test(p.name)) break; } return false; };
  let loginFixed = 0;
  const loginScreens = copy.findAll((n) => n.type === "FRAME" && /screen/i.test(n.name) && LOGIN_RE.test(n.name));
  for (const scr of loginScreens) {
    recolor(scr, "fills", "sidebar/bg");
    const card = scr.findOne((n) => /welcome card|card/i.test(n.name));
    for (const n of scr.findAll(() => true)) {
      if (keepLogin(n) || isBlack(n)) continue;
      let inCard = false;
      for (let p = n; p && p !== scr; p = p.parent) if (p === card) { inCard = true; break; }
      if (n === card) { recolor(n, "fills", "login-card/bg"); recolor(n, "strokes", "login-card/divider"); continue; }
      if (inCard) {
        if (n.type === "TEXT") {
          const size = n.fontSize === figma.mixed ? 0 : n.fontSize;
          const biggest = Math.max(...card.findAll((x) => x.type === "TEXT").map((x) => (x.fontSize === figma.mixed ? 0 : x.fontSize)));
          recolor(n, "fills", size === biggest ? "login-card/text" : "login-card/text-muted");
        } else {
          if ("strokes" in n) recolor(n, "strokes", "login-card/divider");
          if (n.type === "LINE" || (n.height <= 1 && n.width > 40)) recolor(n, "fills", "login-card/divider");
          else if ("fills" in n && n.type === "FRAME" && n.width > 200 && n.height > 40) recolor(n, "fills", "login-card/bg");
        }
        continue;
      }
      // Ngoài thẻ: khung lớn là nền; chữ, icon, thanh home là chữ trên nền khung
      const leaf = !("children" in n) || n.children.length === 0;
      const ink = n.type === "TEXT" || ["VECTOR", "BOOLEAN_OPERATION", "LINE", "STAR", "POLYGON", "ELLIPSE"].includes(n.type) || (leaf && n.height <= 8); // thanh home
      if (ink) { recolor(n, "fills", "sidebar/text"); if (n.type !== "FRAME") recolor(n, "strokes", "sidebar/text"); }
      else if (n.type === "FRAME" && n.width >= 300) recolor(n, "fills", "sidebar/bg");
    }
    loginFixed++;
  }

  // 6. Tên khung và nhãn: (dark)/(tối) → (light)/(sáng). Chữ trong giao diện (instance) giữ nguyên.
  const inInstance = (n) => { for (let p = n.parent; p && p.type !== "PAGE"; p = p.parent) if (p.type === "INSTANCE") return true; return false; };
  const relabel = (s) => s.replace(/\(dark\)/gi, "(light)").replace(/\(tối\)/g, "(sáng)").replace(/\bDark\b/g, "Light").replace(/\bdark\b/g, "light").replace(/Giao diện tối/g, "Giao diện sáng");
  let renamed = 0;
  for (const n of nodes) {
    if (n.removed || n === copy || inInstance(n)) continue;
    const name = relabel(n.name);
    if (name !== n.name) { n.name = name; renamed++; }
    if (n.type === "TEXT" && /\((tối|dark)\)|Giao diện tối|dark mode/i.test(n.characters)
      && !n.getRangeAllFontNames(0, n.characters.length).some((f) => missingFonts.has(f.family + "|" + f.style))) {
      n.characters = relabel(n.characters).replace(/dark mode/gi, "light mode");
    }
  }

  figma.viewport.scrollAndZoomIntoView([section]);
  const path = (n) => { const out = []; for (let p = n; p && p !== section; p = p.parent) out.unshift(p.name); return out.join(" › "); };
  const lines = [
    "GeoAgent — bản sáng cho trang \"" + page.name + "\"",
    "Đã sao chép \"" + src.name + "\" (" + (copy.findAll ? copy.findAll((n) => n.type === "FRAME" && n.parent === copy).length : 1) + " khung) thành \"" + copy.name + "\", đặt bên phải các section hiện có.",
    "✓ " + stat.variable + " màu gắn biến tối → biến sáng cùng tên",
    "✓ " + stat.raw + " màu cứng / màu gốc bản tối → biến vai trò bản sáng",
    (modesCleared ? "✓ " : "• ") + modesCleared + " khung bỏ mode Dark đặt riêng",
    "• " + renamed + " tên lớp đổi (dark/tối → light/sáng)",
  ];
  if (loginFixed) lines.push("✓ " + loginFixed + " màn đăng nhập/tải: đặt lại màu theo vai trò (nền đỏ sidebar/bg, thẻ trắng login-card/*)");
  if (stat.failed) lines.push("✗ " + stat.failed + " lớp không đổi được màu (khóa trong instance)");
  if (stat.white) lines.push("✓ " + stat.white + " chữ/icon trắng → chữ chính bản sáng (text/ink, trên sidebar là sidebar/on-frame)");
  if (stat.near) lines.push("✓ " + stat.near + " màu cứng lệch nhẹ so với bảng màu tối → khớp màu gần nhất");
  if (stat.kept) {
    lines.push("• " + stat.kept + " màu cứng không thuộc bảng màu tối, giữ nguyên. Theo mã (số lần · ví dụ):");
    for (const [k, e] of [...keptHex].sort((x, y) => y[1].count - x[1].count).slice(0, 25)) lines.push("   " + k + " · " + e.count + " · " + e.sample);
  }
  if (guessed.length) {
    lines.push("• " + guessed.length + " chỗ một màu tối ứng với nhiều vai trò, đã chọn theo loại nét và vùng chứa; nên xem lại:");
    const g = new Map();
    for (const n of guessed) { const k = path(n); g.set(k, (g.get(k) || 0) + 1); }
    for (const [k, c] of [...g].slice(0, 20)) lines.push("   - " + k + (c > 1 ? " (×" + c + ")" : ""));
  }
  if (missingFonts.size) lines.push("• Thiếu font: " + [...missingFonts].join(", ") + " (chữ nhiều màu dùng font này giữ nguyên)");
  return lines.join("\n");
}

// ---------- Màn "Date separator": dòng phân cách ngày giữa các tin (Hôm nay, Hôm qua, Thứ Sáu…) ----------
// Nhân bản một màn chat có sẵn (đang chọn, hoặc "Chat Screen" trong section Dark mode), dựng lại danh sách tin
// thành 3 ngày, mỗi ngày mở đầu bằng dòng phân cách. Màn mới đặt ở cạnh phải trang để kéo vào section mong muốn.
// Màu chữ gắn biến date-separator/text cùng bộ (sáng/tối) với màn gốc: chạy "Cập nhật variables" trước.
// Chạy lại: xóa màn do lệnh này tạo trước đó (đánh dấu bằng pluginData).
const DATE_SEP_SOURCE_ID = "72:17115"; // "Chat Screen" (bản tối), trang Mobile (47:561)
const DATE_SEP_MARK = "geoagent-date-separator";
const DATE_SEP_NAME = "Chat Screen - Date separator";
const DATE_SEP_DAYS = [
  { label: "18/11/2026", user: ["15:42", "Kiểm tra chi phí không được trừ."], bot: ["15:43", "Có 2 khoản cần loại khỏi chi phí được trừ."] },
  { label: "Hôm qua", user: ["17:10", "Tính lại thu nhập tính thuế."], bot: ["17:11", "Thuế TNDN phải nộp: 3,66 tỷ VNĐ."] },
  { label: "Hôm nay", user: ["08:15", "Hồ sơ đã đủ chưa?"], bot: ["08:15", "Hồ sơ đã đủ, có thể nộp trước 31/3."] },
];

async function buildDateSeparatorScreen() {
  // 1. Màn nguồn
  const sel = figma.currentPage.selection;
  let src = sel.length === 1 && sel[0].type === "FRAME" && /chat screen/i.test(sel[0].name) ? sel[0] : null;
  if (!src) src = await figma.getNodeByIdAsync(DATE_SEP_SOURCE_ID).catch(() => null);
  if (!src || src.removed || src.type !== "FRAME") throw new Error('Không thấy màn "Chat Screen". Chọn một màn chat (tên có "Chat Screen") rồi chạy lại.');
  let page = src;
  while (page.type !== "PAGE") page = page.parent;
  await figma.setCurrentPageAsync(page);
  for (const old of page.findAllWithCriteria({ pluginData: { keys: [DATE_SEP_MARK] } })) old.remove();

  // 2. Bản sao, đặt cạnh phải mọi thứ trên trang, ngang hàng màn nguồn
  const right = Math.max(...page.children.map((n) => n.x + n.width));
  const screen = src.clone();
  page.appendChild(screen);
  screen.x = right + 200;
  screen.y = src.absoluteTransform[1][2];
  screen.name = DATE_SEP_NAME;
  screen.setPluginData(DATE_SEP_MARK, "1");

  // Nạp font của mọi chữ trong bản sao trước khi sửa
  const texts = screen.findAllWithCriteria({ types: ["TEXT"] });
  const fontKeys = new Set();
  for (const t of texts) if (t.characters.length) for (const f of t.getRangeAllFontNames(0, t.characters.length)) fontKeys.add(JSON.stringify(f));
  for (const k of fontKeys) await figma.loadFontAsync(JSON.parse(k));

  // 3. Các khối mẫu trong danh sách tin
  const find = (root, re, type = "FRAME") => root.findOne((n) => n.type === type && re.test(n.name));
  const botMsg = find(screen, /^Message \/ Bot$/);
  const userMsg = find(screen, /^Message \/ User$/);
  if (!botMsg || !userMsg) throw new Error('Màn nguồn thiếu khối "Message / User" hoặc "Message / Bot".');
  const list = botMsg.parent;
  if (!list || list.type !== "FRAME" || list.layoutMode !== "VERTICAL") throw new Error('Danh sách tin (cha của "Message / Bot") không phải auto-layout dọc.');
  // Tin người dùng có thể nằm trong khung bọc riêng: lấy con trực tiếp của danh sách
  let userBlock = userMsg;
  while (userBlock.parent && userBlock.parent !== list) userBlock = userBlock.parent;
  if (userBlock.parent !== list) throw new Error('"Message / User" không nằm trong danh sách tin.');
  const footer = list.children.find((n) => /answer footer/i.test(n.name)) || null;
  const botTime = botMsg.findOne((n) => n.type === "TEXT" && n.name === "Time");
  if (!botTime) throw new Error('Khối "Message / Bot" thiếu chữ "Time".');

  // 4. Biến màu cùng bộ với màn gốc: chữ giờ của tin bot gắn biến bộ nào thì lấy date-separator/* ở bộ Component tương ứng
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const all = await figma.variables.getLocalVariablesAsync("COLOR");
  const boundId = botTime.fills[0] && botTime.fills[0].boundVariables && botTime.fills[0].boundVariables.color && botTime.fills[0].boundVariables.color.id;
  const boundVar = boundId ? await figma.variables.getVariableByIdAsync(boundId) : null;
  const boundCol = boundVar ? cols.find((c) => c.id === boundVar.variableCollectionId) : null;
  const dark = !!(boundCol && /dark/i.test(boundCol.name));
  const comp = dark ? cols.find((c) => c.name === DARK_COL.component) : findCol(cols, "component");
  if (!comp) throw new Error("Thiếu bộ biến " + (dark ? DARK_COL.component : "Component") + '. Chạy "Cập nhật variables" trước.');
  const varOf = (name) => {
    const v = all.find((x) => x.variableCollectionId === comp.id && x.name === name);
    if (!v) throw new Error("Thiếu biến " + name + " trong bộ " + comp.name + '. Chạy "Cập nhật variables" trước.');
    return v;
  };
  const bindPaint = (name) => figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: 0, g: 0, b: 0 } }, "color", varOf(name));

  // 5. Dòng phân cách: chữ nhỏ ở giữa, không vạch (chữ chép từ giờ tin bot để cùng kiểu chữ Caption)
  const makeSeparator = (label) => {
    const row = figma.createFrame();
    row.name = "Date Separator";
    row.layoutMode = "HORIZONTAL";
    row.primaryAxisSizingMode = "FIXED";
    row.counterAxisSizingMode = "AUTO";
    row.primaryAxisAlignItems = "CENTER";
    row.fills = [];
    row.clipsContent = false;
    const t = botTime.clone();
    t.name = "Label";
    t.characters = label;
    t.textAutoResize = "WIDTH_AND_HEIGHT";
    t.fills = [bindPaint("date-separator/text")];
    row.appendChild(t);
    return row;
  };
  const setText = (root, pick, value) => {
    const t = root.findOne((n) => n.type === "TEXT" && pick(n));
    if (t) t.characters = value;
    return !!t;
  };

  // 6. Dựng lại danh sách: mỗi ngày = phân cách + tin người dùng + tin bot; ngày cuối giữ chân câu trả lời
  const made = [];
  for (const day of DATE_SEP_DAYS) {
    const sep = makeSeparator(day.label);
    list.appendChild(sep);
    sep.layoutSizingHorizontal = "FILL";
    const u = userBlock.clone();
    list.appendChild(u);
    setText(u, (n) => n.name === "Time", day.user[0]);
    setText(u, (n) => n.parent && n.parent.name === "Bubble", day.user[1]);
    const b = botMsg.clone();
    list.appendChild(b);
    setText(b, (n) => n.name === "Time", day.bot[0]);
    setText(b, (n) => n.parent && n.parent.name === "Bubble", day.bot[1]);
    made.push(sep.id);
  }
  if (footer) list.appendChild(footer.clone());
  userBlock.remove();
  botMsg.remove();
  if (footer) footer.remove();

  figma.currentPage.selection = [screen];
  figma.viewport.scrollAndZoomIntoView([screen]);
  const overflow = list.children.reduce((h, n) => h + n.height, 0) + list.itemSpacing * (list.children.length - 1) - list.height;
  return [
    "GeoAgent — màn dòng phân cách ngày",
    "✓ Đã tạo \"" + DATE_SEP_NAME + "\" từ \"" + src.name + "\" (" + src.id + "), đặt ở cạnh phải trang \"" + page.name + "\". Kéo vào section mong muốn.",
    "✓ " + made.length + " dòng phân cách: " + DATE_SEP_DAYS.map((d) => d.label).join(" · "),
    "✓ Màu chữ gắn biến date-separator/text trong bộ " + comp.name,
    overflow > 0 && list.primaryAxisSizingMode === "FIXED" ? "• Danh sách tin dài hơn khung " + Math.round(overflow) + "px: phần cuối bị cắt như khi đang cuộn." : "✓ Danh sách tin vừa khung.",
  ].join("\n");
}

const run = figma.command === "variables"
  ? syncVariables()
  : figma.command === "light-screens"
  ? buildLightScreens().then((report) => ({ report }))
  : figma.command === "date-separator"
  ? buildDateSeparatorScreen().then((report) => ({ report }))
  : figma.command === "sync-styles"
  ? syncShadows().then(syncTypography).then(async () => ({ report: "Đồng bộ đổ bóng và kiểu chữ xong.\n" + log.join("\n"), tokens: await exportTokens() }))
  : main();
run
  .then((r) => showReport(r.report, r.tokens))
  .catch((e) => showReport("Lỗi: " + (e && e.message ? e.message : e) + "\n\nĐã làm: " + (log.join(" · ") || "chưa có")));
