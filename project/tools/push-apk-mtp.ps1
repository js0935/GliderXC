# push-apk-mtp.ps1 - fallback when adb is offline: copy the APK to the phone's Download over MTP
$ErrorActionPreference = 'Continue'
$apk = 'D:\GliderXC\build\dist\GliderXC-offline-debug.apk'
$shell = New-Object -ComObject Shell.Application
$pc = $shell.NameSpace(17)
$phone = $pc.Items() | Where-Object { $_.Name -match 'A71' } | Select-Object -First 1
if (-not $phone) { throw 'phone not found via MTP' }
$root = $phone.GetFolder
$storage = $root.Items() | Where-Object { $_.IsFolder } | Select-Object -First 1
Write-Output ('storage: ' + $storage.Name)
$st = $storage.GetFolder
$dl = $st.Items() | Where-Object { $_.Name -eq 'Download' } | Select-Object -First 1
if (-not $dl) { throw 'Download folder not found' }
$dest = $dl.GetFolder
Write-Output ('dest: ' + $dl.Name)
$dest.CopyHere($apk, 0x14)
Write-Output 'copy issued, waiting for file to appear...'
$want = (Get-Item $apk).Length
for ($i = 0; $i -lt 300; $i++) {
  Start-Sleep -Seconds 5
  $hit = $dest.Items() | Where-Object { $_.Name -like 'GliderXC*' } | Select-Object -First 1
  if ($hit) {
    $sz = $hit.Size
    Write-Output ('found: {0}  {1:N2} GB' -f $hit.Name, ($sz / 1GB))
    if ($sz -ge $want * 0.999) { Write-Output 'DONE'; break }
  }
  if ($i % 12 -eq 0) { Write-Output ('...{0}s' -f ($i * 5)) }
}
