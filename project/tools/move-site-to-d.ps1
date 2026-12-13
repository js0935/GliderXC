# move-site-to-d.ps1 — 把 site\ 搬到 D:\GliderXC\site，原位留 junction
# 前提：鏡像下載已結束（檔案不再變動）。搬移後所有相對路徑照舊可用。
$ErrorActionPreference = 'Stop'
$Src = 'C:\Users\JS\Desktop\Glider XC\site'
$Dst = 'D:\GliderXC\site'

function Step([string]$m) { Write-Output ("[{0:HH:mm:ss}] {1}" -f (Get-Date), $m) }

if (Test-Path $Dst) { throw "D:\GliderXC\site 已存在，先處理再搬" }

# 1) 複製（不刪來源）
Step 'robocopy site → D:\GliderXC\site …'
& robocopy $Src $Dst '/E' '/COPY:DAT' '/DCOPY:T' '/R:1' '/W:1' '/NFL' '/NDL' '/NJH' | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy 失敗 ($LASTEXITCODE)" }

# 2) 驗證：檔案數與總 bytes 一致
$sFiles = Get-ChildItem $Src -Recurse -File
$dFiles = Get-ChildItem $Dst -Recurse -File
$sSum = ($sFiles | Measure-Object Length -Sum).Sum
$dSum = ($dFiles | Measure-Object Length -Sum).Sum
Step ('來源 {0} 檔 / {1:N3} GB   目標 {2} 檔 / {3:N3} GB' -f $sFiles.Count, ($sSum/1GB), $dFiles.Count, ($dSum/1GB))
if ($sFiles.Count -ne $dFiles.Count -or $sSum -ne $dSum) { throw '驗證不符，不切換 junction' }

# 3) 抽查 3 個檔案的內容一致（雜湊）
$samples = Get-ChildItem $Src -Recurse -File | Get-Random -Count 3
foreach ($s in $samples) {
  $rel = $s.FullName.Substring($Src.Length + 1)
  $d = Join-Path $Dst $rel
  $h1 = (Get-FileHash $s.FullName -Algorithm SHA256).Hash
  $h2 = (Get-FileHash $d -Algorithm SHA256).Hash
  if ($h1 -ne $h2) { throw "雜湊不符: $rel" }
}
Step '抽查 3 檔雜湊一致'

# 4) 切換：改名舊 site → junction
Rename-Item $Src 'site_moving' -Force
& cmd /c mklink /J "$Src" "$Dst" | Out-Null
if (-not (Test-Path "$Src\mini.html")) { Rename-Item "$Src\_moving" 'site'; throw 'junction 建立失敗，已還原名稱' }
Step 'junction 就緒：C:\Users\JS\Desktop\Glider XC\site → D:\GliderXC\site'

# 5) 刪除舊實體（釋放 C: 空間）
Remove-Item "C:\Users\JS\Desktop\Glider XC\site_moving" -Recurse -Force
Step ('完成。C: 可用 {0:N2} GB，D: 可用 {1:N2} GB' -f ((Get-PSDrive C).Free/1GB), ((Get-PSDrive D).Free/1GB))
