# verify-clean.ps1 — clean-room rebuild test: clone + seed -> 17 maps
$ErrorActionPreference = 'Stop'
$Root = 'D:\GliderXC'
$V = 'D:\GliderXC-verify2'
$Seed = "$Root\build\gliderxc-seed-2026-12.tar.gz"

if (Test-Path $V) { Remove-Item $V -Recurse -Force -ErrorAction SilentlyContinue }
git clone -q $Root $V
Set-Location $V
"cloned files: " + ((git ls-files | Measure-Object).Count)
"site/_data exists after clone: " + (Test-Path 'site\_data')

node project/tools/restore-seed.mjs $Seed 2>&1 | Select-Object -Last 2
"after restore, _data dirs: " + ((Get-ChildItem 'site\_data' -Directory -ErrorAction SilentlyContinue | Measure-Object).Count)

node project/tools/build-taiwan-maps.mjs 2>&1 | Select-Object -Last 6

$sites = @('taipei101','dulan','hehuanshan','lalashan','wuzhishan','liushishan','chikeshan','longpan','dagangshan','baguashan','mingde','taimali','luye','puli','waiao','wanli')
foreach ($s in $sites) { node project/tools/gen-site-fino.mjs $s 2>&1 | Select-Object -Last 1 }
foreach ($s in $sites) { node project/tools/gen-site-distant.mjs $s 2>&1 | Select-Object -Last 1 }
node project/tools/publish-site-game.mjs 2>&1 | Select-Object -Last 2
node project/tools/fix-site-relief.mjs 2>&1 | Select-Object -Last 1
node project/tools/publish-site-game.mjs 2>&1 | Select-Object -Last 2
node project/tools/gen-site-day-package.mjs 2>&1 | Select-Object -Last 1
node project/tools/publish-site-game.mjs 2>&1 | Select-Object -Last 2
node project/tools/add-site-ar.mjs 2>&1 | Select-Object -Last 1
node project/tools/fix-visual-terrain-hash.mjs 2>&1 | Select-Object -Last 1
node project/tools/visual-all.mjs $V 2>&1 | Select-Object -Last 2
node project/tools/publish-site-game.mjs 2>&1 | Select-Object -Last 2
node project/tools/fix-visual-terrain-hash.mjs 2>&1 | Select-Object -Last 1
node project/tools/sync-replay-bucket.mjs 2>&1 | Select-Object -Last 2
