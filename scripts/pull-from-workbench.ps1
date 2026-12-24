param(
  [string]$WorkbenchApp = "C:\Users\49052\Desktop\AI相关\DSH\02_巴西跨境\巴西工作台\app"
)
$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$DstApp = Join-Path $RepoRoot "app"

$Files = @(
  "world-data-core.js",
  "world-data-props.js",
  "world-map-gen.js",
  "world-sprites.js",
  "world-sim-life.js",
  "world-sim-events.js",
  "world-renderer.js",
  "world-ui-audio.js",
  "dash-game.js",
  "world.css"
)

Write-Host "[1/2] 从巴西工作台拉取最新 10 个小游戏文件 ..." -ForegroundColor Cyan
foreach ($f in $Files) {
  $src = Join-Path $WorkbenchApp $f
  if (-not (Test-Path $src)) {
    throw "工作台缺失文件: $src"
  }
  Copy-Item $src (Join-Path $DstApp $f) -Force
}

Write-Host "[2/2] 运行自检 node scripts/check.mjs ..." -ForegroundColor Cyan
node (Join-Path $RepoRoot "scripts\check.mjs")
if ($LASTEXITCODE -ne 0) {
  throw "自检未通过，请检查改动。"
}

Write-Host "拉取完成！可执行 git status 查看差异并推送至 GitHub。" -ForegroundColor Green
