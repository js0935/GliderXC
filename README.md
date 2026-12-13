# Glider XC — 台灣站點離線版

把 [gliderxc.com](https://gliderxc.com) 的滑翔傘越野模擬器做成**完全離線**的 Android App，
介面繁體中文化，內建 16 個飛行場地形（賽嘉 + 15 個台灣站點），支援站點重播。

## 內容

| 目錄 | 說明 |
|---|---|
| `site/` | 離線鏡像（HTML/JS/CSS/音效/模型 + `_data` 資料快取）|
| `project/apk-project/` | Android 外殼（WebView + `shouldInterceptRequest` 把 assets 當網站服務）|
| `project/tools/` | 資料產生與發佈工具（站點地形、視覺層、catalog）|
| `build/` | 建置工作目錄與輸出（不進版控）|

> `site/_data` 約 19 GB，**不納入版控**。那是內容定址的資料快取，由工具產生／爬取。

## 站點

賽嘉飛行場（屏東）、合歡山武嶺、拉拉山、五指山、六十石山、赤科山、龍磐公園、
大崗山、八卦山、明德水庫、太麻里金針山、鹿野高台、埔里虎頭山、外澳飛行傘基地、萬里翡翠灣。

每站 `extentM` = 28,800 × 21,600 m（4×3 塊 7,200 m tile）。

## 地形資料來源

- **賽嘉**：沿用原站資料 — Copernicus DEM GLO-30、SIGSC MDT/MDS 2012（10 m）、
  MapBiomas Coleção 11（30 m 地表覆蓋）、OpenStreetMap、Overture Maps、
  Google Open Buildings、Microsoft Global ML Building Footprints。
- **15 個台灣站**：SRTM 30 m 高度取樣（政府開放資料），地表覆蓋為**合成分類**
  （`landcover.source: "synthetic"`），不含真實建物與道路向量。

## 建置 APK

需要：JDK、Android SDK（build-tools 36.1.0、platform android-34）。

```powershell
$env:ANDROID_HOME = "C:\Android\Sdk"
powershell -NoProfile -ExecutionPolicy Bypass -File project\apk-project\build-apk.ps1
```

流程：`aapt2` → `javac`/`d8` → `robocopy site → stage` → `tools/stage-keep.mjs`
（依 bundle 的 `Dt` 表剪裁 `_data`）→ 丟棄不會被請求的 `world/ar` → `jar` 注入 assets →
`zipalign` → `apksigner`。產物：`build/dist/GliderXC-offline-debug.apk`（約 2.1 GB）。

> GitHub 單檔上限 100 MB、Release 單檔上限 2 GB，所以 APK 不放在 repo 裡。

## 已做的修改（相對原站）

- 全螢幕、鎖定橫向、介面繁體中文
- 移除 Google 登入與帳號／隱私區塊；移除「朋友」相關 UI
- 商店裝備全部解鎖
- 移除最新消息、排行榜；保留飛行結果頁
- 新增 15 個台灣站點地形、熱氣流、其他飛傘、站點專屬 objectives
- 修好站點起飛（區域 runtime 的 `ready()` 依賴 fine 接觸地形）
- 站點重播：自製 `world/visual` 視覺層（MGVS 格式，見 `project/tools/mgvs.mjs`）


## 種子資料包（Release）

repo 不含 `site/_data`（19 GB），但**完整重建所需的關鍵資料**放在 Release：

```
gliderxc-seed-2026-12.tar.gz   ~307 MB
├── _data/<hash>/research/dulan/days/2026-09-16/   ← 一份 day payload（15 站共用同一份）
│     package.json · weather.json.gz（逐時 3D 風場）· air/*.json.gz（30 塊空氣場）
├── _data/<hash>/regions/queimado/                 ← 賽嘉主地圖（不含 world/ar）
│     region.json · height.bin · landcover.bin · hires/* · map/*
└── _data/<hash>/models/2026-09-16/                ← 每日模型 model.json · tracks.json
```

還原：

```powershell
# 下載 gliderxc-seed-2026-12.tar.gz 後
node project/tools/restore-seed.mjs build/gliderxc-seed-2026-12.tar.gz
node project/tools/build-taiwan-maps.mjs          # 從 dem/ 重建 15 站地形
powershell -File project/apk-project/build-apk.ps1
```

為什麼這樣就夠：**15 站的 day payload 是 byte-identical**（瘦身時證實，110 MB × 15 全同），
所以只留一份即可；其餘地形（height／fino／tiles／distant／visual）都能用 `dem/*.hgt` 重新產生。
唯一無法重生的是氣象場與賽嘉測繪資產，那正是種子包的內容。

## 授權與聲明

本專案是**非官方修改版**，與 gliderxc.com 原作者無關。
`site/assets` 內含原站的程式碼與素材，著作權屬原作者；此 repo 僅供個人研究與離線備份，
請勿商業使用或再散布。若要正式發佈，請先取得原作者同意。
