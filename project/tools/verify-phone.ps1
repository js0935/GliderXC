# verify-phone.ps1 - install APK, reset app data, launch, screenshot the map + flight
$ErrorActionPreference = 'Continue'
$adb = (Get-Command adb).Source
$dev = 'R58NA336N8H'
$apk = 'D:\GliderXC\build\dist\GliderXC-offline-debug.apk'
$pkg = 'local.gliderxc.offline'
$out = 'D:\GliderXC\build'

function Shot([string]$name) {
  & $adb -s $dev shell screencap -p /sdcard/$name.png | Out-Null
  & $adb -s $dev pull /sdcard/$name.png "$out\$name.png" | Out-Null
  & $adb -s $dev shell rm -f /sdcard/$name.png | Out-Null
  Write-Output ("shot: $out\$name.png")
}

Write-Output ('apk size: {0:N2} GB' -f ((Get-Item $apk).Length / 1GB))
& $adb -s $dev install -r $apk
if ($LASTEXITCODE -ne 0) { throw 'install failed' }
& $adb -s $dev shell pm clear $pkg
& $adb -s $dev shell am start -n "$pkg/.MainActivity" | Out-Null
Start-Sleep -Seconds 30
Shot 'tw-01-home'
Write-Output 'now tap 地圖 -> site -> start, then run Shot again'
