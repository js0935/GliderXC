# emu-reshoot.ps1 — 模擬器端對端：開機→安裝→啟動→安全截圖
$ErrorActionPreference = 'Continue'
$env:ANDROID_AVD_HOME = 'D:\GliderXC\avd'
New-Item -ItemType Directory -Force -Path $env:ANDROID_AVD_HOME | Out-Null
$SDK = $env:ANDROID_HOME
$Adb = "$SDK\platform-tools\adb.exe"
$AvdMgr = "$SDK\cmdline-tools\latest\bin\avdmanager.bat"
$Apk = 'D:\GliderXC\build\dist\GliderXC-offline-debug.apk'
function Step([string]$m) { Write-Output ("[{0:HH:mm:ss}] {1}" -f (Get-Date), $m) }

if (-not (Test-Path "$env:ANDROID_AVD_HOME\gxctest.avd")) {
  Step '建立 AVD…'
  'no' | & $AvdMgr create avd -n gxctest -k 'system-images;android-35;google_apis;x86_64' -d pixel_5 --force
}
$emu = Start-Process -FilePath "$SDK\emulator\emulator.exe" -ArgumentList @('-avd','gxctest','-no-window','-no-audio','-no-boot-anim','-gpu','swiftshader_indirect','-no-snapshot') -PassThru
try {
  & cmd /c "`"$Adb`" start-server >nul 2>&1"
  $serial = $null
  $deadline = (Get-Date).AddMinutes(3)
  while ((Get-Date) -lt $deadline) {
    Start-Sleep -Seconds 3
    $serial = (& $Adb devices) | Where-Object { $_ -match '^emulator-\d+\s+device$' } | ForEach-Object { ($_ -split '\s+')[0] } | Select-Object -First 1
    if ($serial) { break }
  }
  if (-not $serial) { throw '模擬器未上線' }
  Step ("序列 {0}，等開機…" -f $serial)
  $deadline = (Get-Date).AddMinutes(6)
  do { Start-Sleep -Seconds 5; $boot = (& $Adb -s $serial shell getprop sys.boot_completed 2>$null).Trim() } while ($boot -ne '1' -and (Get-Date) -lt $deadline)
  if ($boot -ne '1') { throw '開機逾時' }
  Step '安裝 APK…'
  & $Adb -s $serial install -r $Apk
  if ($LASTEXITCODE -ne 0) { throw '安裝失敗' }
  Step '啟動 app…'
  & $Adb -s $serial shell am start -n local.gliderxc.offline/.MainActivity | Out-Null
  Start-Sleep -Seconds 20
  1..3 | ForEach-Object {
    & $Adb -s $serial shell screencap -p /sdcard/shot.png
    & $Adb -s $serial pull /sdcard/shot.png "D:\GliderXC\build\emu2-shot-$_.png" | Out-Null
    & $Adb -s $serial shell rm /sdcard/shot.png
    Step ("截圖 {0}" -f $_)
    if ($_ -lt 3) { Start-Sleep -Seconds 15 }
  }
  Step ('前台: ' + ((& $Adb -s $serial shell dumpsys activity activities | Select-String 'topResumedActivity').Line))
} finally {
  & $Adb -s $serial emu kill 2>$null | Out-Null
  Start-Sleep -Seconds 5
  if ($emu -and -not $emu.HasExited) { Stop-Process -Id $emu.Id -Force -ErrorAction SilentlyContinue }
}
