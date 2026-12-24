# 云端 / 本地 AI 协作红线规范（AGENTS.md）

本仓库是「巴西工作台」首页底部嵌入的 **纯俯视 3/4 连续活城 · 像素微缩大世界 v2** 独立前端仓库。所有改动最终会 1:1 同步覆盖回宿主工作台的 `app/` 目录，因此 **任何 AI 提交 PR 前必须严格遵守以下硬性红线**：

## 1. 硬性红线（违者 CI 直接拦截）
1. **零外部依赖、纯原生 Canvas 2D + ES6**：禁止引入 npm 依赖、框架、构建工具或外部 CDN 资源。
2. **严禁在 `app/` 下创建任何子目录**：宿主工作台后端路由禁用 `/app/` 子路径斜杠（带 `/` 会 404），所有模块必须平铺在 `app/` 根目录，固定文件列表为：
   - `app/world-data-core.js`
   - `app/world-data-props.js`
   - `app/world-map-gen.js`
   - `app/world-sprites.js`
   - `app/world-sim-life.js`
   - `app/world-sim-events.js`
   - `app/world-renderer.js`
   - `app/world-ui-audio.js`
   - `app/dash-game.js`
   - `app/world.css`
3. **行尾铁律**：`app/*.js`、`app/world.css`、`index.html` 必须保持纯 **LF**（严禁 `\r\n`）。
4. **CSS 约束**：`app/world.css` 花括号 `{`/`}` 必须严格配平、悬空逗号选择器为 `0`；所有类名保持 `dash-world` / `dw-*` 前缀，禁止污染全局样式。
5. **统一层高真理源**：只允许在 `app/world-map-gen.js` 定义 `const BH = 240;` 并导出 `window.DW_MAP.BH`；其他模块一律读取 `const BH = (M && M.BH) || 240;`，严禁硬编码 `const BH = 180` 或 `220`。
6. **对外接口契约（严禁破坏）**：
   - `app/dash-game.js` 必须保持 `window.DashGame = { mount(host), destroy() }`。
   - `destroy()` 必须彻底停止 `rAF`、断开 `ResizeObserver` / `MutationObserver`、卸载全部事件监听。
   - 保持 `?gametest=1&scene=<id>&weather=<id>&bands=1..6` 可复现验证钩子及 `window.__DW_STATS()`。
   - `mount()` 末尾必须同步绘制首帧；`resizeCanvas()` 仅在画布真实宽高变更时重设位图并立刻重绘。

## 2. 视觉与架构原则
- **选型 A（纯俯视 3/4 无缝一体连续大地图）**：不要重新引入每层天空断层或廉价远景高楼剪影。
- **恒定像素倍率**：`pixelScale` 保持整数清晰倍率，展开多层时只向下延伸高度，横向与像素比例不变形。
- **主题双适配**：必须同时兼顾深色（`obsidian`）和浅色（`porcelain` / `data-theme="light"`），边缘采用固定像素 CSS `mask-image` 真透明羽化。
- **不碰本地敏感数据**：本仓库仅含纯小游戏前端代码，不涉及后端、数据库或账号凭证。

## 3. 提 PR 前必跑校验
```bash
node scripts/check.mjs
```
必须退出码为 `0` 且 GitHub Actions 全绿后再提交评审。
