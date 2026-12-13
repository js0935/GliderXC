# build-apk.ps1 - WebView shell + site mirror -> APK (assembled in D:\GliderXC\build)
# Keep-set is derived from the bundle's Dt table (tools\stage-keep.mjs).
$ErrorActionPreference = 'Stop'
$Project = $PSScriptRoot
$Site    = Join-Path (Split-Path $Project) 'site'
$Work    = 'D:\GliderXC\build'
$SDK     = $env:ANDROID_HOME
$BT      = "$SDK\build-tools\36.1.0"
$AJAR    = "$SDK\platforms\android-34\android.jar"
$JDK     = Split-Path (Get-Command javac).Source
$Node    = (Get-Command node).Source

function Step([string]$msg) { Write-Output ("[{0:HH:mm:ss}] {1}" -f (Get-Date), $msg) }

New-Item -ItemType Directory -Force -Path $Work, "$Work\dist" | Out-Null

Step 'aapt2 compile/link'
& "$BT\aapt2.exe" compile --dir "$Project\res" -o "$Project\build\res.zip"
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile failed' }
& "$BT\aapt2.exe" link -o "$Project\build\base.apk" -I $AJAR --manifest "$Project\AndroidManifest.xml" "$Project\build\res.zip" --min-sdk-version 24 --target-sdk-version 34
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link failed' }

Step 'javac + d8'
& "$JDK\javac.exe" --release 8 -classpath $AJAR -d "$Project\build\obj" (Get-ChildItem "$Project\java" -Recurse -Filter *.java).FullName
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }
& "$BT\d8.bat" --release --min-api 24 --lib $AJAR --output "$Project\build\dex" (Get-ChildItem "$Project\build\obj" -Recurse -Filter *.class).FullName
if ($LASTEXITCODE -ne 0) { throw 'd8 failed' }
Push-Location "$Project\build\dex"
& "$JDK\jar.exe" --update --file ..\base.apk classes.dex
Pop-Location
if ($LASTEXITCODE -ne 0) { throw 'dex injection failed' }

Step 'robocopy site -> stage'
if (Test-Path "$Work\stage") { Remove-Item "$Work\stage" -Recurse -Force -ErrorAction SilentlyContinue }
& robocopy $Site "$Work\stage\site" '/E' '/NFL' '/NDL' '/NJH' '/R:1' '/W:1' | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy failed ($LASTEXITCODE)" }

Step 'prune _data by Dt (tools\stage-keep.mjs)'
& $Node "$Project\..\tools\stage-keep.mjs" "$Work\stage"
if ($LASTEXITCODE -ne 0) { throw 'stage-keep failed' }

Step 'drop world/ar (tiled:true => never requested)'
$droppedAr = 0
Get-ChildItem "$Work\stage\site\_data" -Directory -Recurse -ErrorAction SilentlyContinue |
  Where-Object { $_.FullName -match '\\world\\ar$' } |
  ForEach-Object { Remove-Item $_.FullName -Recurse -Force -ErrorAction SilentlyContinue; $droppedAr++ }
Step ('removed {0} world/ar dirs' -f $droppedAr)

Step 'keep legacy fine blocks (first request must not 404)'


$stageSize = (Get-ChildItem "$Work\stage" -Recurse -File | Measure-Object Length -Sum).Sum
Step ('stage ready: {0:N2} GB (uncompressed; jar deflates to ~58%)' -f ($stageSize / 1GB))

Step 'jar: add site assets (assets/site/...)'
New-Item -ItemType Directory -Force -Path "$Work\stage\assets" | Out-Null
if (Test-Path "$Work\stage\assets\site") { Remove-Item "$Work\stage\assets\site" -Recurse -Force }
Move-Item "$Work\stage\site" "$Work\stage\assets\site"
Copy-Item "$Project\build\base.apk" "$Work\base.apk" -Force
& "$JDK\jar.exe" --update --file "$Work\base.apk" -C "$Work\stage" assets
if ($LASTEXITCODE -ne 0) { throw 'asset injection failed' }
$apkSize = (Get-Item "$Work\base.apk").Length
Step ('apk assembled: {0:N2} GB' -f ($apkSize / 1GB))
if ($apkSize -gt 3.9GB) { throw ('apk too big for zip32: {0:N2} GB' -f ($apkSize / 1GB)) }

Step 'zipalign'
& "$BT\zipalign.exe" -f 4 "$Work\base.apk" "$Work\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }

$ks = "$Project\debug.keystore"
if (-not (Test-Path $ks)) {
  & "$JDK\keytool.exe" -genkeypair -keystore $ks -alias gliderxc -keyalg RSA -keysize 2048 -validity 10000 -storepass android -keypass android -dname "CN=Glider XC Offline"
  if ($LASTEXITCODE -ne 0) { throw 'keytool failed' }
}

Step 'apksigner sign'
& "$BT\apksigner.bat" sign --ks $ks --ks-pass pass:android --key-pass pass:android --out "$Work\dist\GliderXC-offline-debug.apk" "$Work\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw 'apksigner failed' }
& "$BT\apksigner.bat" verify "$Work\dist\GliderXC-offline-debug.apk"
if ($LASTEXITCODE -ne 0) { throw 'verify failed' }

Remove-Item "$Work\base.apk", "$Work\aligned.apk" -Force -ErrorAction SilentlyContinue
Remove-Item "$Work\stage" -Recurse -Force -ErrorAction SilentlyContinue
$final = Get-Item "$Work\dist\GliderXC-offline-debug.apk"
Step ('done: {0}  ({1:N2} GB)' -f $final.FullName, ($final.Length / 1GB))
