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

賽嘉飛行場（屏東）、**大屯山**、都蘭山、合歡山武嶺、拉拉山、五指山、六十石山、赤科山、龍磐公園、
大崗山、八卦山、明德水庫、太麻里金針山、鹿野高台、埔里虎頭山、外澳飛行基地、萬里翡翠灣。
每站 extentM = 28,800 × 21,600 m（4 × 3 個 7,200 m tile）。

每站有一個地標（程序化模型，飛行與重播都看得到）：合歡山武嶺是牌樓，賽嘉是看板，其餘 14 站是主峰三角點石碑。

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


## 已完成修正與功能

- 全螢幕、鎖定橫向、介面全繁體中文
- 站點選擇器：右上角「站點」按鈕，17 個選項（賽嘉 + 16 站），飛行中自動隱藏
- 移除 Google 登入；商店購買失敗視為已擁有；解鎖全部機翼／吊帶／類別
- 移除「最新消息」、成績頁籤／排行榜、朋友區塊（保留個人檔案頁籤入口）
- 16 站地形（賽嘉 + 15 站，含大屯山）、熱氣流、其他飛傘、站點專屬 objectives
- 修好站點起飛（research runtime 的 ground wrapper、ready() 繞過 fine 接觸地形）
- 站點重播：自動掛 world/visual 視覺層（MGVS tiles，project/tools/mgvs.mjs）
- 重播頁加飛行軌跡線（regional 場景也有 trail）
- 修重播「這個場站的重播尚未支援」：重播頁的 manifest 是從 `base.json` 指到的 bucket 讀的，
  `sync-replay-bucket.mjs` 現在會同步那份 manifest 的 regions；`visual.physicalSHA256` 對齊 relief 雜湊；
  列表也會跳過已移除站點的舊飛行
- 大屯山：新站點（DEM N25E121），地表都市化（盆地灰、河流藍）
- 16 站地標（塔／牌樓／看板／三角點石碑）
- 快取對策：改過的 bundle 一律換內容雜湊檔名；_data/*.json 用 cache:no-store；
  manifest.json 加時間戳查詢字串（避免瀏覽器快取舊 manifest 造成「即將推出」）

## 種子資料包（Release）

repo 不含 `site/_data`（19 GB），但**完整重建所需的關鍵資料**放在 Release：

```
gliderxc-seed-2026-12.tar.gz   2,312 檔 / 2.62 GB 未壓縮 → 1.81 GB 壓縮（sha256 4714eaf8…33617）
├── _data/<hash>/catalog/**/*.json                  ← 全部 catalog（工具靠它解析 hash，缺一不可）
├── _data/<hash>/research/sc/                        ← 賽嘉部署（game/visual/accepted/map-descriptors）
├── _data/<hash>/research/sc/regions/queimado/       ← 賽嘉主地圖（986 檔，不含 world/ar）
├── _data/<hash>/research/sc/days/2026-09-16/        ← 賽嘉自己的氣象場與空氣場（856 MB）
├── _data/<hash>/research/dulan/days/2026-09-16/     ← 15 站共用的 day payload（110 MB，byte-identical）
│     package.json · weather.json.gz（逐時 3D 風場）· air/*.json.gz（30 塊空氣場）
└── _data/<hash>/models/2026-09-16/                  ← model.json · tracks.json
```

為什麼 15 站只放一份：瘦身時實測證明 **15 站的 day payload 完全 byte-identical**（110 MB × 15 全同）。

## 重建流程

```powershell
# 0) 取得 repo 與種子包
git clone https://github.com/js0935/GliderXC.git
cd GliderXC
gh release download v1.0-seed --pattern "*.tar.gz" -D build

# 1) 還原種子（氣象場、賽嘉測繪、catalog、models）
node project/tools/restore-seed.mjs build/gliderxc-seed-2026-12.tar.gz

# 2) 從 dem/*.hgt 重生 15 站地形（height/fino/tiles/distant/visual + catalog + Dt）
node project/tools/build-taiwan-maps.mjs

# 3) 打包 APK
$env:ANDROID_HOME = "C:\\Android\\Sdk"
powershell -NoProfile -ExecutionPolicy Bypass -File project/apk-project/build-apk.ps1
```

### 重建後的預期結果

| 檢查 | 預期 |
|---|---|
| `Dt` 內 `research/<site>/regions/<site>` | 15 組 + 賽嘉 1 組 |
| 每站 catalog 檔案數 | 203 筆，且**全部存在** |
| 每站必有 | `region.json`、`height.bin`、`landcover.bin`、`world/fino/fino.json`、`world/distant.json`、`world/overview.bin`、`world/fisico/relevo/index.json` |
| APK | 約 2.1 GB |

### 已知修過的地雷（重建時若又遇到，就是這幾條）

1. `build-taiwan-maps.mjs` 曾把區域寫到 `research/<site>/regions/queimado`（舊佈局），
   而 `abertura`/`Dt` 期待 `research/<site>/regions/<site>` → catalog 有 203 筆但檔案全缺。
   已修正為 `regions/${s.id}`。
2. `project/site` 是到 `../site` 的 **junction**，git 會沿著它把 19 GB 吃進來 → 已列入 `.gitignore`。
3. 站點起飛需要舊前綴 `_data/ee864532555238e0c644/.../world/fino/blocos/*.mgf`，
   打包時**不可**丟棄（丟了手機會因 404 → proxy → 離線失敗而卡住不飛）。

## 驗證狀態

| 項目 | 狀態 |
|---|---|
| clone 後不含 site/_data | ✅ 實測（1,266 檔）|
| 種子包還原 | ✅ 實測（2,312 檔 / 2,432 個 hash 目錄）|
| 賽嘉主地圖檔案完整 | ✅ 986 檔全部存在 |
| 16 站飛行（headless Chromium）| ✅ 逐站起飛成功（含大屯山）|
| 站點重播 | ✅ 16 站，0 筆「indisponível para o replay」|
| 重播軌跡線 | ✅ regional 場景有 trail（parent: Scene、line/casing/marks）|
| 地標 | ✅ __landmark(scene, id) 在飛行與重播都掛上（16 站）|
| 地表都市化（大屯山）| ✅ landcover 24(urban)/11(water)/3(forest)/12(field) |
| 乾淨環境「clone + 種子包 → 17 站」| ⏳ 待重跑（工具路徑已修，種子包待更新）|
| APK 可安裝、可飛、可重播 | ✅ 手機實測（16 站、賽嘉＋站點重播）|

## 一鍵重建與驗證

```powershell
powershell -File project/tools/verify-clean.ps1   # clone → 種子包 → 17 站 → visual → 發佈
```

單獨重打種子包：`node project/tools/build-seed.mjs`（產出 build/seed），
或重建全部視覺層：`node project/tools/visual-all.mjs <repoRoot>`。

## 授權與聲明

本專案是**非官方修改版**，與 gliderxc.com 原作者無關。
`site/assets` 內含原站的程式碼與素材，著作權屬原作者；此 repo 僅供個人研究與離線備份，
請勿商業使用或再散布。若要正式發佈，請先取得原作者同意。
