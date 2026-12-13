# download-missing.ps1 — 依 audit-missing.txt 補抓所有缺失資產
$ErrorActionPreference = 'Continue'
$list = Get-Content "D:\GliderXC\project\audit-missing.txt" | Where-Object { $_ -and $_ -notmatch '/(personagem|tutorial-coach)$' }
$ok = 0; $fail = @()
foreach ($rel in $list) {
  $dest = "D:\GliderXC\site\" + ($rel -replace '/', '\')
  $dir = Split-Path $dest
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $url = "https://gliderxc.com/" + $rel
  & curl.exe -sS -f -o $dest $url 2>$null
  if ($LASTEXITCODE -eq 0) { $ok++ } else { Remove-Item $dest -ErrorAction SilentlyContinue; $fail += $rel }
}
Write-Output ("下載成功 {0}/{1}" -f $ok, $list.Count)
if ($fail.Count) { Write-Output "失敗:"; $fail | Select-Object -First 30 }
