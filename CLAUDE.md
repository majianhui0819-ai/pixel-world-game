# 云端 AI 协作说明（CLAUDE.md）

请先完整阅读并严格遵守根目录的 [AGENTS.md](./AGENTS.md)。

要点速览：
- 纯原生 HTML5 Canvas 2D + ES6，零依赖，严禁在 `app/` 下创建子目录。
- 所有 `app/*.js`、`app/world.css`、`index.html` 必须保持纯 LF。
- 保留 `window.DashGame = { mount(host), destroy() }` 接口与 `window.DW_MAP.BH` 唯一层高常量。
- 提 PR 前必须运行 `node scripts/check.mjs` 并确保退出码为 `0`。
