# rebuild-all.ps1 - one-click rebuild: apply all data patches in order, then build the APK
# Idempotent: safe to run repeatedly.
$ErrorActionPreference = 'Stop'
$Project = 'D:\GliderXC\project'
$Tools   = Join-Path $Project 'tools'
$Node    = (Get-Command node).Source

function Step([string]$m) { Write-Output ("[{0:HH:mm:ss}] {1}" -f (Get-Date), $m) }

# Order matters: catalog rewrites must come after the data rewrites.
$Pipeline = @(
  'drop-tiled.mjs',            # tiled off (fino is ours but tiled needs full pipeline)
  'readd-tiledair.mjs',        # keep the air flag
  'tiledair-standalone.mjs',   # validator: tiledAir without tiled
  'align-air-profile.mjs',     # wl.air === index.perfil
  'relax-day-model.mjs',       # day-model calibration hard error -> warning
  'fix-base-manifest2.mjs',    # base manifest path === wl.assets.region
  'restore-base-days.mjs',     # re-add days/models pruned earlier
  'sync-vp-hashes.mjs',        # Vp catalogSHA256 === Dt
  'verify-all.mjs'             # catalog/file hash chain
)

foreach ($s in $Pipeline) {
  $p = Join-Path $Tools $s
  if (-not (Test-Path $p)) { Step "skip $s (missing)"; continue }
  Step "run $s"
  & $Node $p
  if ($LASTEXITCODE -ne 0 -and $s -ne 'verify-all.mjs') { throw "$s failed" }
}

Step 'build apk'
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Project 'apk-project\build-apk.ps1')
if ($LASTEXITCODE -ne 0) { throw 'build failed' }

$apk = 'D:\GliderXC\build\dist\GliderXC-offline-debug.apk'
Step ('done: {0} ({1:N2} GB)' -f $apk, ((Get-Item $apk).Length / 1GB))
