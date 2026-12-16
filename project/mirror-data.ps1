# mirror-data.ps1 — 把 gliderxc.com 的 /_data/ 內容定址資料鏡像到 site\_data\
#
# 用法：
#   powershell -NoProfile -ExecutionPolicy Bypass -File mirror-data.ps1 -Plan   # 只列清單與大小估計
#   powershell -NoProfile -ExecutionPolicy Bypass -File mirror-data.ps1         # 完整鏡像（可中斷重跑）
#
# 停止：在資料夾根目錄建立 STOP-MIRROR.txt，腳本會在下一個檔案前結束。
# 驗證：catalog 驗整顆 SHA-256（與 app 相同）。資料檔的 20 碼 ID 經實測不是 SHA-256
#       前綴，app 也不驗它；本腳本改為記錄每個下載檔的 SHA-256 到 site\_data\_mirror-sha256.json。
# 禮貌：單執行緒、HttpClient keep-alive，一次一個請求。
param(
  [switch]$Plan,
  [string]$Root = 'D:\GliderXC\site'
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Net.Http
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Origin   = 'https://gliderxc.com'
$LogPath  = Join-Path $PSScriptRoot 'mirror-log.txt'
$StopFile = Join-Path $PSScriptRoot 'STOP-MIRROR.txt'

# 資料地圖（邏輯名稱 → 目錄 SHA-256）。來源：site\jogo-comum-Cd-_07wP.js 內建的 Dt 表。
# 順序＝下載順序：小檔與地形先，重現「真實的一天」次之，其餘日子最後。
$Catalogs = [ordered]@{
  'base'                         = '8966eba539263101de4fd68b691d7eebf4e2d7c658958dd28f5ad0a5f17ba634'
  'research/sc'                  = '6cee85e27f13897b18e1e835aa8c0fefa19c71df6cf26607348e6f72589e176a'
  'regions/queimado'             = '3bb071f3694ad161239f60d70804b1d67e77e75eae944c0654d32d87bc3abd29'
  'research/sc/regions/queimado' = '47cbb8a26588414fc18dcdbd58aa5c4c51681ffdbb2834cf6b98aa9b8091f8bc'
  'research/sc/days/2026-09-16'  = '5e6ad40fe33ec471da615f1dd10077abac1d406cbe5443ed71669b12359e49f5'
  'research/sc/days/2024-10-31'  = '8f5a6eddcaffc8845aff71a83461449b31554d27abbe4c25e6266b492b2235e4'
  'research/sc/days/2024-10-13'  = '21502fcd5e05bd77e7493a0571dbd37c1777283917aaa0fc82886f8648378ddb'
  'research/sc/days/2024-04-06'  = 'c32fce0fab0474ea9de7b78be7dae7c90d01e755d8ce8c1c4f7734b3a47886b8'
  'research/sc/days/2022-09-24'  = 'c48586c0c5344e784a643fbdcfbab3d1b73c06ce7bf88e86d6605adbf807a48c'
  'research/sc/days/2021-10-25'  = 'bd40755f2f8eb941989c2fafc36db0f4b4f989c7e70ca203d858989a4d088c7c'
}

$sha = [System.Security.Cryptography.SHA256]::Create()
$http = New-Object System.Net.Http.HttpClient
$http.Timeout = [TimeSpan]::FromSeconds(180)
$http.DefaultRequestHeaders.Add('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) offline-mirror-study/1.0')

function Log([string]$msg) {
  $line = '{0:yyyy-MM-dd HH:mm:ss}  {1}' -f (Get-Date), $msg
  Write-Output $line
  Add-Content -Path $LogPath -Value $line -Encoding UTF8
}
function FmtBytes([double]$b) {
  if ($b -ge 1GB) { '{0:N2} GB' -f ($b / 1GB) }
  elseif ($b -ge 1MB) { '{0:N1} MB' -f ($b / 1MB) }
  else { '{0:N0} bytes' -f $b }
}
function Get-Sha256Hex([byte[]]$bytes) {
  ($sha.ComputeHash($bytes) | ForEach-Object { $_.ToString('x2') }) -join ''
}
function Get-BytesRetry([string]$url, [int]$tries = 3) {
  for ($i = 1; $i -le $tries; $i++) {
    try {
      return $http.GetByteArrayAsync($url).GetAwaiter().GetResult()
    } catch {
      if ($i -eq $tries) { throw }
      Log ('重試 {0}/{1}: {2}  ({3})' -f $i, ($tries - 1), $url, $_.Exception.Message)
      Start-Sleep -Seconds 3
    }
  }
}

# 目的地：site\_data\<hash20>\<邏輯路徑>（與 app 解析出的 URL 結構一致）
function Dest-Of([string]$rel) {
  Join-Path $Root ($rel -replace '/', '\')
}

# ---------- 階段 1：抓（或驗證）所有 catalog ----------
$mode = if ($Plan) { 'Plan' } else { '完整' }
Log ('=== 鏡像開始（模式：{0}）===' -f $mode)

foreach ($name in $Catalogs.Keys) {
  $hash = $Catalogs[$name]
  $rel  = '_data/{0}/catalog/{1}.json' -f $hash.Substring(0, 20), $name
  $dest = Dest-Of $rel

  if (Test-Path $dest) {
    try {
      if ((Get-Sha256Hex ([System.IO.File]::ReadAllBytes($dest))) -eq $hash) {
        Log ('catalog 已存在且驗證通過: {0}' -f $name)
        continue
      }
    } catch { }
  }

  $url   = '{0}/{1}' -f $Origin, $rel
  $bytes = Get-BytesRetry $url
  if ((Get-Sha256Hex $bytes) -ne $hash) { throw "catalog SHA-256 不符: $name" }
  New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
  [System.IO.File]::WriteAllBytes($dest, $bytes)
  Log ('catalog OK: {0}  ({1})' -f $name, (FmtBytes $bytes.Length))
}

# ---------- 階段 2：從 catalog 列出全部資料檔 ----------
$jobs = New-Object 'System.Collections.Generic.List[object]'
foreach ($name in $Catalogs.Keys) {
  $hash    = $Catalogs[$name]
  $catPath = Join-Path $Root ('_data\{0}\catalog\{1}.json' -f $hash.Substring(0, 20), ($name -replace '/', '\'))
  $cat     = Get-Content $catPath -Raw -Encoding UTF8 | ConvertFrom-Json

  foreach ($p in $cat.files.PSObject.Properties) {
    $logical = if ($name -eq 'base') { $p.Name } else { "$name/" + $p.Name }
    $fileHash = [string]$p.Value
    $jobs.Add([pscustomobject]@{
      rel    = ('_data/{0}/{1}' -f $fileHash, $logical)
      url    = ('{0}/_data/{1}/{2}' -f $Origin, $fileHash, $logical)
      hash20 = $fileHash.Substring(0, 20)
      cat    = $name
    })
  }
}
Log ('資料檔總數: {0}' -f $jobs.Count)

# 存一份清單，之後做 APK 打包時可用
$manifest = Join-Path $Root '_data\_manifest.json'
$jobs | ConvertTo-Json -Depth 4 | Set-Content -Path $manifest -Encoding UTF8

# ---------- Plan 模式：抽樣估大小後結束 ----------
if ($Plan) {
  $grand = [double]0
  foreach ($name in $Catalogs.Keys) {
    $group = @($jobs | Where-Object { $_.cat -eq $name })
    $sample = $group | Get-Random -Count ([Math]::Min(6, $group.Count))
    $sizes = foreach ($s in $sample) {
      try {
        $req  = New-Object System.Net.Http.HttpRequestMessage([System.Net.Http.HttpMethod]::Head, $s.url)
        $resp = $http.SendAsync($req).GetAwaiter().GetResult()
        [double]$resp.Content.Headers.ContentLength
        $resp.Dispose()
      } catch { [double]0 }
    }
    $avg = if ($sample.Count) { ($sizes | Measure-Object -Average).Average } else { 0 }
    $est = $avg * $group.Count
    $grand += $est
    Log ('{0,-32} {1,5} 檔  平均抽樣 {2,10}  估計 {3}' -f $name, $group.Count, (FmtBytes $avg), (FmtBytes $est))
  }
  Log ('總計估計: {0}' -f (FmtBytes $grand))
  $free = (Get-PSDrive -Name ($Root.Substring(0,1))).Free
  Log ('磁碟可用空間: {0}' -f (FmtBytes $free))
  Log '=== Plan 結束 ==='
  exit 0
}

# ---------- 階段 3：下載（跳過已存在的；失敗重試一次） ----------
$pending = New-Object 'System.Collections.Generic.List[object]'
$records = New-Object 'System.Collections.Generic.List[object]'
$skipped = 0
foreach ($j in $jobs) {
  $dest = Dest-Of $j.rel
  if (Test-Path $dest) { $skipped++; continue }
  $pending.Add($j)
}
Log ('已存在跳過: {0}   待下載: {1}' -f $skipped, $pending.Count)

$done = 0; $fail = 0; $bytesTotal = [double]0
$failedList = New-Object 'System.Collections.Generic.List[object]'
$sw = [System.Diagnostics.Stopwatch]::StartNew()

foreach ($j in $pending) {
  if (Test-Path $StopFile) { Log '偵測到 STOP-MIRROR.txt，中止（重跑會自動續傳）。'; break }
  $dest = Dest-Of $j.rel
  try {
    $bytes = Get-BytesRetry $j.url
    $hex = Get-Sha256Hex $bytes
    New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
    [System.IO.File]::WriteAllBytes($dest, $bytes)
    $records.Add([pscustomobject]@{ rel = $j.rel; sha256 = $hex; size = $bytes.Length })
    $done++; $bytesTotal += $bytes.Length
  } catch {
    $fail++; $failedList.Add($j)
    Log ('FAIL: {0}  ({1})' -f $j.rel, $_.Exception.Message)
  }
  if ($done % 25 -eq 0 -and $done -gt 0) {
    $speed = $bytesTotal / $sw.Elapsed.TotalSeconds
    $eta = if ($speed -gt 0) { [TimeSpan]::FromSeconds((($pending.Count - $done) * ($bytesTotal / $done)) / $speed).ToString('hh\:mm\:ss') } else { '--' }
    Log ('進度 {0}/{1}  已下載 {2}  {3}/s  ETA {4}' -f $done, $pending.Count, (FmtBytes $bytesTotal), (FmtBytes $speed), $eta)
    if ((Get-PSDrive -Name C).Free -lt 1GB) { Log '磁碟可用空間低於 1 GB，中止（重跑會續傳）。'; break }
  }
}

# 失敗重試一次
if ($failedList.Count -gt 0) {
  Log ('重試 {0} 個失敗檔案…' -f $failedList.Count)
  $still = New-Object 'System.Collections.Generic.List[object]'
  foreach ($j in $failedList) {
    try {
      $bytes = Get-BytesRetry $j.url 2
      $dest = Dest-Of $j.rel
      New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
      [System.IO.File]::WriteAllBytes($dest, $bytes)
      $records.Add([pscustomobject]@{ rel = $j.rel; sha256 = (Get-Sha256Hex $bytes); size = $bytes.Length })
      $done++; $bytesTotal += $bytes.Length; $fail--
    } catch {
      $still.Add($j)
      Log ('FAIL(重試): {0}  ({1})' -f $j.rel, $_.Exception.Message)
    }
  }
  $failedList = $still
}

Log ('=== 完成 ===  下載 {0} 檔 / {1}  失敗 {2}  耗時 {3}' -f $done, (FmtBytes $bytesTotal), $fail, $sw.Elapsed.ToString('hh\:mm\:ss'))

# 把本次下載的 sha256 記錄寫到 sidecar（累加模式）
$shaPath = Join-Path $Root '_data\_mirror-sha256.json'
$old = @()
if (Test-Path $shaPath) { try { $old = @(Get-Content $shaPath -Raw -Encoding UTF8 | ConvertFrom-Json) } catch { } }
@($old + $records) | ConvertTo-Json -Depth 4 | Set-Content -Path $shaPath -Encoding UTF8
Log ('SHA-256 記錄: {0}（累計 {1} 筆）' -f $shaPath, (@($old + $records)).Count)

if ($failedList.Count -gt 0) {
  Log '以下檔案未成功（重跑本腳本會再試）：'
  foreach ($j in $failedList) { Log ('  - {0}' -f $j.rel) }
}
