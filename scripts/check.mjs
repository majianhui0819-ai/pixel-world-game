import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const APP_DIR = path.join(ROOT, "app");

const EXPECTED_JS = [
  "world-data-core.js",
  "world-data-props.js",
  "world-map-gen.js",
  "world-sprites.js",
  "world-sim-life.js",
  "world-sim-events.js",
  "world-renderer.js",
  "world-ui-audio.js",
  "dash-game.js",
];

const errors = [];
const fail = (msg) => errors.push(msg);

// 1. 禁止 app/ 下出现任何子目录
const entries = fs.readdirSync(APP_DIR, { withFileTypes: true });
for (const ent of entries) {
  if (ent.isDirectory()) {
    fail(`禁止在 app/ 下创建子目录: app/${ent.name}（宿主工作台路由不支持斜杠）`);
  }
}

// 2. 检查全部 JS 文件存在并执行 node --check
for (const name of EXPECTED_JS) {
  const full = path.join(APP_DIR, name);
  if (!fs.existsSync(full)) {
    fail(`缺少必须文件: app/${name}`);
    continue;
  }
  try {
    execFileSync(process.execPath, ["--check", full], { stdio: "pipe" });
  } catch (err) {
    fail(`语法校验失败: app/${name}\n${err.stderr ? err.stderr.toString() : err.message}`);
  }
}

// 额外检查 app/ 下其他新增 js 的语法
for (const ent of entries) {
  if (ent.isFile() && ent.name.endsWith(".js") && !EXPECTED_JS.includes(ent.name)) {
    const full = path.join(APP_DIR, ent.name);
    try {
      execFileSync(process.execPath, ["--check", full], { stdio: "pipe" });
    } catch (err) {
      fail(`语法校验失败: app/${ent.name}\n${err.stderr ? err.stderr.toString() : err.message}`);
    }
  }
}

// 3. 检查纯 LF 行尾
const lfTargets = [
  path.join(ROOT, "index.html"),
  path.join(APP_DIR, "world.css"),
  ...entries.filter((e) => e.isFile() && e.name.endsWith(".js")).map((e) => path.join(APP_DIR, e.name)),
];
for (const full of lfTargets) {
  const rel = path.relative(ROOT, full).replace(/\\/g, "/");
  if (!fs.existsSync(full)) {
    fail(`缺少必须文件: ${rel}`);
    continue;
  }
  const raw = fs.readFileSync(full);
  if (raw.includes(0x0d)) {
    fail(`检测到 CRLF/CR 换行（必须纯 LF）: ${rel}`);
  }
}

// 4. 校验 app/world.css 花括号配平与悬空逗号
const worldCssPath = path.join(APP_DIR, "world.css");
if (fs.existsSync(worldCssPath)) {
  const css = fs.readFileSync(worldCssPath, "utf8");
  const openCount = (css.match(/\{/g) || []).length;
  const closeCount = (css.match(/\}/g) || []).length;
  if (openCount !== closeCount) {
    fail(`app/world.css 花括号不配平: {=${openCount}, }=${closeCount}`);
  }
  const danglingClose = css.match(/,\s*\}/g) || [];
  const danglingOpen = css.match(/,\s*\{/g) || [];
  if (danglingClose.length || danglingOpen.length) {
    fail(`app/world.css 存在悬空逗号选择器: ,}=${danglingClose.length}, ,{=${danglingOpen.length}`);
  }
}

// 5. 接口契约与 BH 唯一真理源校验
const dashGamePath = path.join(APP_DIR, "dash-game.js");
if (fs.existsSync(dashGamePath)) {
  const dg = fs.readFileSync(dashGamePath, "utf8");
  if (!dg.includes("window.DashGame")) {
    fail("app/dash-game.js 缺少 window.DashGame 导出");
  }
  if (!dg.includes("mount") || !dg.includes("destroy")) {
    fail("app/dash-game.js 缺少 mount/destroy 接口");
  }
}

const mapGenPath = path.join(APP_DIR, "world-map-gen.js");
if (fs.existsSync(mapGenPath)) {
  const mg = fs.readFileSync(mapGenPath, "utf8");
  if (!/const\s+BH\s*=\s*240\b/.test(mg) || !mg.includes("window.DW_MAP")) {
    fail("app/world-map-gen.js 必须定义 const BH = 240 并导出 window.DW_MAP");
  }
}

for (const name of EXPECTED_JS) {
  if (name === "world-map-gen.js") continue;
  const full = path.join(APP_DIR, name);
  if (!fs.existsSync(full)) continue;
  const txt = fs.readFileSync(full, "utf8");
  if (/const\s+BH\s*=\s*(180|220)\b/.test(txt)) {
    fail(`app/${name} 硬编码了旧常量 const BH = 180/220，请改用 (M && M.BH) || 240`);
  }
}

if (errors.length) {
  console.error("校验未通过（" + errors.length + " 项）：");
  for (const e of errors) console.error(" - " + e);
  process.exit(1);
}

console.log("CHECK_OK: 全部 JS 语法、纯 LF 行尾、world.css 配平、无子目录与接口契约校验通过。");
