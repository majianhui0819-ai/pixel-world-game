param(
  [string]$WorkbenchApp = "C:\Users\49052\Desktop\AI相关\DSH\02_巴西跨境\巴西工作台\app"
)
$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$SrcApp = Join-Path $RepoRoot "app"
$WorkbenchRoot = Split-Path -Parent $WorkbenchApp

Write-Host "[1/4] 执行仓库自检 node scripts/check.mjs ..." -ForegroundColor Cyan
node (Join-Path $RepoRoot "scripts\check.mjs")
if ($LASTEXITCODE -ne 0) {
  throw "自检未通过，已中止同步。"
}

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

$Stamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupDir = Join-Path $WorkbenchRoot "_archive\sync_$Stamp"
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

Write-Host "[2/4] 备份工作台原文件至 $BackupDir ..." -ForegroundColor Cyan
foreach ($f in $Files) {
  $dst = Join-Path $WorkbenchApp $f
  if (Test-Path $dst) {
    Copy-Item $dst (Join-Path $BackupDir $f) -Force
  }
}

Write-Host "[3/4] 同步 10 个小游戏文件到巴西工作台 ..." -ForegroundColor Cyan
foreach ($f in $Files) {
  $src = Join-Path $SrcApp $f
  if (-not (Test-Path $src)) {
    throw "仓库缺失文件: $src"
  }
  Copy-Item $src (Join-Path $WorkbenchApp $f) -Force
}

Write-Host "[4/4] 校验本地工作台 HTTP 200 (127.0.0.1:8765) ..." -ForegroundColor Cyan
try {
  $resp = Invoke-WebRequest -Uri "http://127.0.0.1:8765/app/world.css" -UseBasicParsing -TimeoutSec 4
  Write-Host "  /app/world.css -> HTTP $($resp.StatusCode)" -ForegroundColor Green
  $resp2 = Invoke-WebRequest -Uri "http://127.0.0.1:8765/app/dash-game.js" -UseBasicParsing -TimeoutSec 4
  Write-Host "  /app/dash-game.js -> HTTP $($resp2.StatusCode)" -ForegroundColor Green
} catch {
  Write-Warning "未能连通 127.0.0.1:8765（若工作台未启动可忽略）: $($_.Exception.Message)"
}

Write-Host "完成！请在工作台浏览器按 Ctrl+F5 强制刷新生效。" -ForegroundColor Green
