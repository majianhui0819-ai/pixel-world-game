# 像素微缩大世界 v2（独立前端仓库）

纯原生 HTML5 Canvas 2D + ES6 零依赖的「纯俯视 3/4 连续活城」，1:1 对应宿主「巴西工作台」首页底部小游戏。**不包含任何工作台后端代码、数据库或业务数据**，可安全设为 GitHub 私有仓库交由云端 AI（Jules / Copilot Agent / Codex Cloud / Claude Code Web）自动迭代并提 PR 交作业。

## 目录结构
- `app/`：与宿主工作台 1:1 对应的 10 个平铺文件（8 个 `world-*.js` + `dash-game.js` + `world.css`）
- `index.html`：独立在线预览页（开启 GitHub Pages 即可直接试玩，支持深/浅主题与 1 层/3 层切换）
- `AGENTS.md` / `CLAUDE.md`：给云端 AI 看的硬性红线规范
- `scripts/check.mjs`：零依赖自检脚本（语法、纯 LF、CSS 配平、无子目录、接口与 `BH` 约束）
- `.github/workflows/check.yml`：Push / PR 自动 CI 校验
- `同步回巴西工作台.cmd` / `scripts/sync-to-workbench.ps1`：合完 PR 并 `git pull` 后一键备份并同步回工作台
- `scripts/pull-from-workbench.ps1`：本地在工作台改完后反向拉回本仓库

## 常用操作
1. **本地自检**：`node scripts/check.mjs`
2. **云端 AI 改完合入后回灌工作台**：先在本仓库 `git pull`，再双击 `同步回巴西工作台.cmd`，最后在工作台浏览器按 `Ctrl+F5` 强制刷新即可。
3. **开启在线预览**：在 GitHub 仓库 `Settings -> Pages` 选择 `main` 分支根目录 `/` 即可生成试玩链接。
