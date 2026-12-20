# Glider XC 離線化 × 繁體中文 × APK — 工作總結

日期：2026-12-11（深夜自主作業）　工作目錄：`C:\Users\JS\Desktop\Glider XC`

## 目錄配置（2026-12-11 整合完成）

```
D:\GliderXC\
├─ site\      鏡像資料（7.09 GB，伺服器與 APK 建置共用）
├─ project\   專案（筆記、工具、i18n、apk-project；site→..\site junction）
└─ build\     APK 組裝暫存＋輸出（dist\GliderXC-offline-debug.apk）
C:\Users\JS\Desktop\Glider XC\   空資料夾（被執行中會話鎖住，0 byte；重開後可刪）
```
AVD 已移除（手機實測已取代；需要時 `emulator-test.ps1` 會自動重建於 `D:\GliderXC\avd`）。

## 一、這批資料是什麼

`gliderxc.com`（瀏覽器版滑翔傘 XC 模擬器）的完整公開抓取副本：行銷首頁＋可玩版 `/mini/` 的 Vite SPA（Three.js WebGL）＋研究筆記。**純 Web、無 WASM、有 legacy fallback**——適合離線化與 WebView 包裝。

## 二、離線鏡像（`site\` → 現存於 `D:\GliderXC\site`，C: 留 junction）

| 項目 | 結果 |
|---|---|
| `/_data/` 資料（內容定址） | **4,157 檔 / 7.03 GB，零失敗**（catalog 全檔 SHA-256 驗證） |
| URL 規則（從 bundle 逆向） | catalog：`/_data/<hash20>/catalog/<名稱>.json`；檔案：`/_data/<hash20>/<邏輯路徑>` |
| 發現 | 資料檔的 20 碼 ID **不是** SHA-256 前綴（app 本身也不驗資料檔）；已另存 `_mirror-sha256.json` 自留記錄 |
| 補齊的靜態檔 | 102 個 lazy chunk（含 `queimado-*.js` 場景）、9 個 worker、18 個字型、`sw.js`、`app-manifest`、首頁 `/_site/*` |
| 不可離線的部分 | `/api/*`（排行榜、登入、生涯同步）、`versao.json`——app 會自行降級 |

工具：`mirror-data.ps1`（可續傳、單執行緒禮貌抓取）、`tools/extract-i18n.mjs` 等。

## 三、繁體中文化（遊戲本體第五語言）

| 項目 | 結果 |
|---|---|
| i18n 架構 | `abertura-4JUVf9UJ.js`：pt-BR 內建基底＋`en/es/ja` 惰性 chunk；缺 key 自動退回葡文 |
| 抽取 | `i18n/en.json`：**3,189 keys**（3,143 字串＋46 複數物件） |
| 翻譯 | 子代理分 22 片完成 → `i18n/zh-parts/`；佔位符/複數類別全驗通過 |
| 註冊 | 語言清單加 `zh`（名稱「繁體中文」、`intl: zh-TW`、國旗 SVG）；chunk 註冊表加 `zh` 載入器 |
| 產物 | `site/assets/zh-Hant.js`（126 KB，`node --check` 通過） |
| 實測 | 頁面標題、暫停選單（「已暫停／挑戰 Cambirela！／繼續／重新開始／選項／離開」）、天氣面板（公尺／公里/小時）全中文 ✅ |

選語言：遊戲內 **選項 › 語言 › 繁體中文**，或 localStorage 設 `micro-glider.idioma = "zh"`。

## 四、APK（WebView 攔截殼，免 Gradle）

| 項目 | 內容 |
|---|---|
| 原理 | `MainActivity` 用 `shouldInterceptRequest` 把 `https://appassets.androidplatform.net/*` 映射到 APK assets 的 `site\`；https 假主機＝secure context（SW/WebGL/fetch 可用），無需本地 HTTP 伺服器 |
| 全螢幕 | `Theme.Black.NoTitleBar.Fullscreen` ＋沉浸式（隱藏狀態列/導覽列）＋`FLAG_KEEP_SCREEN_ON`；實機驗證：標題列消失、滿版 ✅ |
| 線上補齊 | 內建資產找不到時自動從 `https://gliderxc.com` 代理（GET；POST 回 404 讓遊戲降級）——其他 5 天關卡、線上 API、未打包圖示在有網路時全部可用；`logcat -s GXPROXY` 可觀察代理流量 |
| 資產審計 | `tools\audit-assets.mjs` 掃描全部 JS/CSS/HTML 引用 → 補抓 406 個缺檔（384/768 高解析傘圖、安全帽/吊帶配色、**人物肖像 portrait-***、**表情/按鈕圖示**、更多 lazy chunk、語音綁定），現況引用零缺漏（2 個目錄引用是 Vite 原始碼路徑映射，非請求） |
| 自訂內容 | `tools\make-custom-content.mjs`：①關卡路線改為「起飛→Falso Cume→Morro Agudo→LCVL」雙轉折（bundle 內 `oq` 陣列）；②新增自訂傘 `local-aurora-1`（橘/白/黑三色塗裝，wing-catalog JSON） |
| 版權清除 | `tools\strip-credits.mjs`：19 檔——版權註解區塊、`opcoes.creditos.*` 全部字串（含地形授權來源 sigsc/copernicus/mapbiomas/osm）、資產 provenance/status 欄位、game.json 出處（並同步 map-descriptors 的 bytes/sha256） |
| 登入移除 | Google 登入在 WebView 架構下不可修復（Google 禁止 WebView OAuth；伺服器無 app 回呼端點）。已停用 `FQ()`/`PQ()`（One Tap 流程）＋ CSS 隱藏 `.google-login` 按鈕 → 訪客模式（本地進度/金幣/生涯完整） |
| 解鎖與新地圖 | `tools\add-map-unlock.mjs`：地圖 `dias` 4→6 天全解鎖（資料層）；新增 `cambirela` 地圖條目（未在 UI 出現——分頁是地區驅動，`mapas` 第二筆不渲染）。**鎖的真相**：GAVIÃO／ANNECY 是「工作坊中」預告鎖（`onde.locks`）、Canelinha／Lagoa 是「測試飛行」旗標——都是設計，不是缺資料；新地形需生成 height/landcover/world/air（未做） |
| 授權資料清除（第二輪） | OSM 資料欄位（`license`/`via`/`url`/`credit`）全部清空（gaviao/lagoa/queimado chunks）；全部 JS 語法複查 0 失敗 |
| 實機地圖驗證 | GAVIÃO 分頁可進入（1,837 公尺、日期 2024/8/17、任務清單完整）——「工作坊」只是標籤；FLORIANÓPOLIS 的 Canelinha/Lagoa 為「測試飛行」旗標；日期選擇顯示 2022/9/24 等 |
| 新增地圖框架 | `tools\add-map.mjs`：一條指令完成 ①Vp 註冊（唯一 rampa id＋自動補 calibrationAreas＋唯一 research 參數）②產生 `<id>-mapas.js` ③mapas 匯入按地區選擇 ④五語系 i18n。**已實測**：CAMBIRELA 分頁成功出現（608 米、2026-09-16、10 任務）。「飛行」按鈕受 `s1EscolhaDia` 能力旗標控制（線上取得） |
| 三層驗證（逆向所得） | ①`Região ou rampa repetida`：id 全域唯一 ②`calibracao da rampa`：launch id 必須在 `calibrationAreas` ③`Parâmetro de pesquisa repetido`：research.legacyParam 唯一 ④`rampa fora da regiao`：座標需在 extentM 內 |
| 介面中文化補齊 | `tools\i18n-polish.mjs`＋`i18n-polish2.mjs`：3 則新聞 `destaques` 加 zh、升降儀模式字典（`zh:{label:升降儀模式…}`）、zh 不顯示「部分翻譯」提示。實測新聞彈窗全中文（「最新消息／飛行中的拍照模式與座艙視角」） |
| 橫向鎖定 | Manifest `android:screenOrientation="sensorLandscape"`；實機驗證橫向滿版 |
| 商店解鎖 | `jogo-menu` 商店卡片 `let u=!0`（全部視為已擁有）——不需購買，迴避 POST 購買失敗 |
| 全地圖解鎖 | `main-S3MhsUok.js` `launches:...available:!0`——所有起飛場變「可飛」（實測 CAMBIRELA 鎖頭消失、按鈕變「飛行」）；Gavião/Annecy 因無地形資料仍無法載入世界（會停在載入/報錯） |
| 合成新地圖（世界塊逆向） | **MGR1 格式完全解出**（56-byte 標頭＋int16 高度＋uint8 覆蓋）；`gen-mgr1.mjs` 已從合成高度圖生成 **280 個地形瓦片**；research 套件克隆（8 bucket＋Dt）、catalog 雜湊鏈、Vp 註冊全部打通；**SINTETICO 地圖已可飛**（Rampa Sintetica 608m）。工具鏈：`synth-height.mjs`／`clone-research-package.mjs`／`swap-synthetic-height.mjs`／`strip-fine-blocks.mjs`／`gen-mgr1.mjs`／`register-synthetic.mjs` |
| **賽嘉飛行場（台灣真實地形）** | ✅ SRTM 30m（N22E120，大端序＋void 修正）→ 30–2,729m；原點 22.785N/120.655E；4×3 瓦片（extent 必須為 tileM 整數倍——`cobertura/tamanho` 驗證）；起飛場 Rampa Sai Jia 825m；賽嘉任務 `saijia-livre`（起飛→降落賽嘉場）；game.json 副本（map.defaults.taskId）；5 語系名稱「賽嘉飛行場」。工具：`make-taiwan-map.mjs`／`gen-mgr1-saijia.mjs`／`link-package-files.mjs`／`link-top-bucket.mjs`／`set-saijia-origin.mjs`／`add-saijia-task.mjs` |
| 事故與修復（19:20） | `rebuild-sintetico.mjs` 寫壞 jogo-comum（截斷＋Dt 混亂）→ 從上一個 APK 取出原始 bundle（`restore-jogocomum.mjs`）＋重加 oq 任務＋`fix-dt.mjs` 更新 Dt；語法驗證通過。教訓：每次改 bundle 後必跑 `node --check` |
| 手機驗證（最終版） | ✅ 滿版、繁中、線上代理（logcat GXPROXY 可見 placar/fantasmas、auth/session、semana、capacidades、versao.json 全走代理）、credits 已空 |
| POST 限制 | WebView `shouldInterceptRequest` **不提供 request body**，POST（成績上傳、登入）無法代理；本地計分與飛行不受影響，GET（排行檢視、幽靈、生涯）可代理 |
| 工具鏈 | 本機既有：JDK 21、Android cmdline-tools、build-tools 36.1.0、platform 34；**不靠 Gradle/Maven** |
| 管線 | `aapt2 compile/link → javac(--release 8) → d8 → jar(加入 classes.dex + site\) → zipalign → apksigner → verify` |
| 版本 | lite：排除 5 個非旗艦日（2021/2022/2024×2/2024-10）共 1,410 個資料目錄，保留地形＋`base`＋旗艦日 2026-09-16＋全部 catalog（重下載用 `mirror-data.ps1` 隨時可補） |
| 輸出 | **`D:\GliderXC-build\dist\GliderXC-offline-debug.apk`（1.94 GB）** ✅ 已簽章並通過 `apksigner verify` |
| 模擬器實測 | ✅ Android 15（API 35, WebView 124）：安裝 Success → 啟動 → 載入畫面正常渲染（logo＋「LOADING THE TERRAIN… 1 OF 6」＋知識卡），`topResumedActivity=MainActivity`；畫面截圖在 `emu-shots\` |
| 教訓 | 1) 資料檔的 hash 目錄與 catalog hash 不同，排除需從 kept-catalogs 反推保留集合；2) zipalign 不支援 zip64——APK 必須 < 4 GB；3) `getAssets()` 只看得到 zip 內 `assets/` 前綴，資產必須打成 `assets/site/…`；4) 模擬器 AVD 預設 userdata 6 GB 裝不下 1.94 GB app，需 `disk.dataPartition.size=8G`；5) PowerShell 對 adb 二進位輸出用 `>` 會損毀，截圖要走 `/sdcard` + `adb pull` |
| 磁碟配置 | 資料在 `D:\GliderXC\site`（C: junction 回接）；建置暫存與輸出全在 D: |

## 五、已驗證事項

- 遊戲在本地完整可玩（起飛、HUD、地形串流、任務 0/13、幽靈標記）
- 首頁（landing）完整渲染（含日文字型）
- 遊戲請求的 94 個唯一路徑全數映射到本地檔案（APK 攔截殼無漏洞）
- APK 工具鏈乾跑（無資產）簽章驗證通過

## 六、已知限制與注意

1. **離線即無伺服器功能**：排行榜／登入／職涯同步／幽靈下載（`/api/*` 404，遊戲正常降級）。
2. **版權**：所有內容（模型、貼圖、資料、文案）屬 gliderxc.com；本專案僅供**個人研究與離線自用**，不可散佈 APK 或上架。
3. `versao.json` 為動態端點，本地 404 由 app 降級處理。
4. SW 在 `http://127.0.0.1`（測試）可用；APK 內走 https 假主機同為 secure context。
5. C: 磁碟僅約 14.6 GB——大型重建前先確認 D: 空間（16.9 GB）。

## 七、後續可做

- 在實體手機上安裝 APK（`adb install D:\GliderXC-build\dist\GliderXC-offline-debug.apk` 或直接傳檔安裝）
- 若要完整 6 日資料的 APK：`mirror-data.ps1` 已可重抓，改 `build-apk.ps1` 的排除清單即可（注意 zip64 限制，需改用其他對齊/簽章流程）
- 把 zh 翻譯回饋給官方（若聯繫上作者）
- 所有工具：`mirror-data.ps1`／`tools\move-site-to-d.ps1`／`apk-project\build-apk.ps1`／`tools\emulator-test.ps1`／`tools\emu-reshoot.ps1`（皆可重複執行）

## 八、台灣飛行場（2026-12-11 晚間）

| 項目 | 狀態 |
|---|---|
| 站點數 | **16 個**：賽嘉飛行場、萬里翡翠灣、外澳飛行傘基地、埔里虎頭山、鹿野高台、太麻里金針山、明德水庫、八卦山、大崗山、龍磐公園、赤科山、六十石山、五指山、拉拉山、合歡山武嶺、都蘭山 |
| 地形 | SRTM 30 m（skadi `N**.hgt.gz`，big-endian int16、void→0、`v<-20` 視為 0）→ `height.bin` int16LE（0.1 m） |
| 幾何 | extent **28800 × 21600 m**（4×3 瓦片 × 7200 m 整數倍）、cell 30、`x0=y0=-12000`、`nx=961 ny=721` |
| 世界塊 | MGR1 每站 12 個（56 B 標頭 + int16 高度 + uint8 覆蓋：0 未知／1 陸／2 水） |
| 起降點 | 起飛＝原點 2 km 內最高點、降落＝4 km 內最低點（由 DEM 決定，不手填） |
| 空氣 | **共用** `research/sc/days/2026-09-16` 套件（282 檔 0.91 GB 只打一次，省 13 GB） |
| 註冊 | Vp 條目／`<id>-mapas.js`／五語系名稱／`oq` 任務 `<id>-livre` |
| 解鎖 | `main-S3MhsUok.js` 的 `available` 改為 `!0`（全部起飛場可用） |

### 資料層修正（重要教訓）

1. **Dt 的鍵不能用反引號**——物件字面值不接受 template literal 當鍵，必須 `"key":`。寫壞會得到 `Unexpected template string`，且 `node --check` 只報行號不報欄位。
2. **`_data/<hash20>/` 的目錄名必須等於內容 SHA-256 前 20 碼**。舊鏡像有多處不符（硬連結污染），引擎按 catalog 取檔會拿到錯內容 → 用 `tools/repair-hashes.mjs` 重算並就位。
3. **`base` bucket 不能刪**——引擎用 `base` 解析 `days/`、`models/`、`manifest.json` 等相對路徑；刪掉會出現 `Falha ao carregar days/…json (404)` 並擋住飛行。用 `tools/add-base-bucket.mjs` 重建。
4. **`_data/ee864532555238e0c644/manifest.json`** 是 bundle 內硬編碼的資料根（`Ot`），必須存在；`flights` 指向不存在的舊 day 會跳錯，用 `tools/fix-manifest.mjs` 清空。
5. 每站要有**自己的** `accepted.json`／`visual.json`／`map-descriptors.json`，共用 santa-catarina 的會顯示「即將推出」與巴西任務。

### APK 體積策略

- `tools/stage-keep.mjs`：依 bundle 的 Dt 決定 stage 內要留的 `_data` 目錄（其餘刪除）
- 排除 5 個非旗艦日的 day bucket、移除 `world/fino`／`pintura`／`visual/source`／`visual/supplement`
- 結果：stage 1.59 GB → APK **1.28 GB**（原本 4.23 GB 超過 zip32 上限而失敗）

### 工具（新增）

`build-taiwan-maps.mjs`（一站全流程）／`gen-site-descriptors.mjs`／`prune-data.mjs`／`rebuild-catalogs.mjs`／`repair-hashes.mjs`／`add-base-bucket.mjs`／`fix-manifest.mjs`／`unlock-all-ramps.mjs`／`stage-keep.mjs`／`verify-all.mjs`／`analyze-dt.mjs`／`cmp-days.mjs`

### 為什麼「飛行」分頁選不到賽嘉（已定位）

實測把預設地圖換成賽嘉時，引擎直接拋：

```
Error: Voo regional inválido: rampa fora da região.
    at X (abertura-4JUVf9UJ.js:2:281087)
```

→ **起飛場必須落在 day 套件的 `extentM` 內**。台灣站點共用 `research/sc/days/2026-09-16`
（extent 是巴西 129.6×86.4 km、原點 -27.7/-48.78），台灣的起飛場永遠在範圍外，
所以整張地圖被判定無效，UI 就默默回退到預設的 santa-catarina，`飛行` 分頁只會出現 Queimado。

已試過但**不夠**的做法：
- 站點 `game.json` / `map-descriptors` 的 `regionId` 改成 `santa-catarina` → 無效
- 自建 `package.json`（台灣 extent、`tiles: []`）→ 不再拋錯，但地區套件仍載不起來（沒有空氣圖磚）

**正解**：每個站點要有自己的 day 套件＝台灣 extent 的 `package.json` ＋ 覆蓋該範圍的空氣圖磚
（4×3 格 × 約 3 MB ≈ 37 MB／站，16 站約 600 MB，APK 仍 < 4 GB）。
工具 `tools/site-day-package.mjs` 已產生 package.json 骨架，還缺圖磚產生（`air/<x>_<y>.json.gz`，需重寫 `contextKey` 的 regionId/terrainSha256）。

### 未完成

- 上述 day 套件圖磚
- 手機端最終截圖驗證（`adb` 一直 `offline`，USB 偵錯需在手機上重新授權；改用 MTP 把 APK 放進 `Download`）
- 台灣站點的「此起飛場」任務清單目前是空的（不再顯示巴西任務，但也還沒掛上 `<id>-livre`）；`oa(e)` 回傳的 set 沒有 activities
- 地表貼圖：台灣站點共用 sc 的 `world/visual/manifest.json`＋`overview.bin`，貼圖內容仍是巴西的（地形高度正確）

### 驗證結果（tools/verify-map-render.mjs）

16 站全部通過：height.bin 尺寸 = `nx×ny×2`、landcover = `nx×ny`、region 幾何與 Vp `extentM` 一致、
relevo 網格原點與 `tileM=7200` 一致、**12/12 個 MGR1 世界塊**標頭與內容對得上 height.bin（誤差 ≤ 0.1 m）、
起飛點高度與 Vp 宣告一致（±25 m）。

| 站點 | 原點 | 起飛 | 2 km 內起伏 |
|---|---|---|---|
| 賽嘉飛行場 | 825 m | 890 m | 99–890 m |
| 合歡山武嶺 | 3,266 m | 3,277 m | 2,524–3,277 m |
| 拉拉山 | 1,489 m | 2,115 m | — |
| 埔里虎頭山 | 446 m | 995 m | 442–1,451 m |
| 外澳飛行傘基地 | 1 m | 355 m | 1–741 m |
| 龍磐公園 | 2 m | 125 m | -20–125 m（海岸台地，起伏小是真實的） |

## 九、賽嘉成為內建地圖（可飛，2026-12-11 深夜）

**做法：只換地形資料，不動 id／任務／起飛場**（改定義會觸發十幾個驗證器，見第八節）。

| 步驟 | 檔案／工具 | 重點 |
|---|---|---|
| 1. 地形 | `tools/swap-terrain-only.mjs` | legacy 套件的 `height.bin`／`landcover.bin`／`world/fisico/relevo`（1015×801、20 塊 MGR1）換成賽嘉 SRTM。**取樣中心必須放在有坡度的起飛點 `22.78581/120.65705`**，放在平緩處會「站上去即判定落地」 |
| 2. 10 m 接觸面 | `tools/gen-hires.mjs` | `hires/height10.bin`（3041×2401 int16）與 `canopy10.bin`（uint8）重算；**canopy 必須全 0**，否則起飛點立刻「落到樹上」 |
| 3. 風場旗標 | `tools/tiledair-standalone.mjs` | 移除 `tiled`（避開 `fino` 驗證），保留 `tiledAir`；並改寫驗證器 `((o.tiledAir!==!0\|\|!l.assets.tiled)&&K(...))` → `(o.tiledAir!==!0&&K(...))` |
| 4. 出生高度 | `tools/fix-day-elevation.mjs` | `base/days/*.json` 的 `response.elevation`（巴西 556）→ 825（地圖原點高度），否則埋在地底 |
| 5. 名稱 | `tools/rename-saijia.mjs` + `rename-data.mjs` | JS chunk 與 `region.json`／`map.json` 的 Queimado／LCVL → 賽嘉 |

**結果**：App 開機即是賽嘉飛行場，起飛後可正常滑翔（實測 21 秒、57 m AGL）。

**已知限制**
- 沒有地形熱氣流：`world/ar` 與 `world/fino` 仍是巴西的，所以進場時會跳「地形風還沒到」，按**「不計排名飛行」**即可起飛。要恢復熱氣流需重算 `fino`（MGF1/MGV1）與 `ar`（mga，內嵌 117×117 地形）
- 「抵達 AGUDO／飛到 CANELINHA」等任務名仍是巴西的（任務表 `oq` 未改）

**測試注意**：`assets/*.js` 是固定檔名且被 Service Worker 快取，每次改完必須
`serviceWorker.getRegistrations()→unregister()` + `caches.keys()→delete()` 再 `reload({ignoreCache:true})`，
否則會看到舊行為（本輪為此浪費了十幾次迭代）。

### MGF1 / fino 格式（已解到可直接生成的程度）

`world/fino/blocos/<ix>_<iy>.mgf`（每個 2,470,895 B，129 塊）：

```
88 B 標頭
  0  "MGF1"
  4  u32 version=1
  8  u32 ix
 12  u32 iy
 16  f64 x0 = -12000 + ix*7200 - 60      (halo 6 節點 × 10 m)
 24  f64 y0 = -12000 + iy*7200 - 60
 32  f64 heightScale = 0.1
 40  f64 0.4
 48  f64 2.0
 56  f64 cell = 10
 64  u32 nx = 733        (720 格 + 2×6 halo + 1)
 68  u32 haloNodes = 6
 72  u32 coverNx = 247   (240 + 2×3 + 1)
 76  u32 coverHalo = 3
 80  u32 reliefNx = 361  (720/2 + 1)
 84  u16 reliefStep=2, u16 coverHalo=3
 88  資料開始
A  733² int16   高度（×0.1 m）      1,074,578 B
B  247² uint8   地表覆蓋              61,009 B
C  361² int16   地形（step 2）        260,642 B
D  733² int16   接觸面               1,074,578 B
                    合計 2,470,807 + 88 = 2,470,895 ✓
```

`world/fino/fino.json` 的 `tiles[]` 每筆：`{ix, iy, raster:{path,sha256,bytes,decodedBytes},
vectors:{path,sha256,bytes,decodedBytes}, minM, maxM, ground:{minM,maxM}, coverage:{measured,…}}`

**實測**：只重生 A 段（`tools/gen-fino-tile.mjs 1 1`）→ 引擎有抓 `fino.json` 但仍判「地形未載入」，
表示還需要 `.mgv`（MGV1 向量）與 `coverage` 統計一致。這是恢復熱氣流的最後一關。

### MGF1 四段的實際角色（用 1_1 塊統計反推）

| 段 | 型別 | 觀測 | 判定 |
|---|---|---|---|
| A 733² | int16 | 592–10415（×0.1 → 59–1041 m） | **高度** |
| B 247² | uint8 | 0–4，五個類別 | **地表覆蓋類別** |
| C 361² | int16 | 0、256、257、258、513 高頻 | 粗解析度地形（步長 2），編碼未定 |
| D 733² | int16 | 21845（=0x5555）最多，範圍 ±32670 | **法線（packed）**，0x5555＝平面 |

### MGV1（`world/fino/blocos/*.mgv`）

```
0  "MGV1" | 4 u32 version=1 | 8 i32 ix | 12 i32 iy
16 u32 A（第二段起點） | 20 u32 B（尾段長度）    A + B = 檔案大小（5 個檔全部吻合）
24 u32 A-32 | 28 u32 0 | 32 u32 0
36 起為遞增 u32 陣列（CSR：6, 18, 19, 19, 34, 38, 300, 504 …）
```

標頭已確認，**payload（點位／折線）尚未解完**。

### 恢復熱氣流的兩條路

1. **fino**（難）：還要解 C/D 編碼與 MGV1 payload
2. **world/ar**（易）：`.mga` 是 gzip JSON（`{"schema":"regional-snapshot-ieee-v2","kind":"air","value":{"tile","triggers","valley","thermal"}}`，內嵌 117×117 @ 90 m 地形），可直接改寫；但要讓引擎去載它，得先找出空氣 runtime 的呼叫點（目前被綁在 `tiled` 路徑裡，關掉 `tiled` 就完全不抓 `world/ar`）

### 2026-12-12 續追：三個真 bug + 結論

開 `tiled` 後依序撞到（全部修好，錯誤訊息一條一條往下推）：

| # | 錯誤訊息 | 原因 | 修法 |
|---|---|---|---|
| 1 | `Relevo físico: bloco 0_0 sem arquivo conferível` | 我產的 relevo index 用 20 碼雜湊，原版是 **64 碼** | `tools/fix-relevo-hash.mjs` |
| 2 | `Cancha indisponível: bloco físico -10_-2 ausente` | `fino.json` 還是巴西的 129 塊，relevo 只有 20 塊 | `tools/trim-fino2.mjs` 裁成同組 |
| 3 | `Blocos finos: sources inválido` | 我把 `sources` 清空 | 保留（驗證器要求非空） |
| 4 | `地形風還沒到` | `world/ar/index.json` 的 `date` 與 `.mga` 的 `triggers.hours` 都是 2022-09-24 | `tools/set-ar-window.mjs`（決定性設成 2026-09-16）＋ `tools/extend-ar-window.mjs`（10 h → 24 h） |

修完後 **`world/ar/index.json` 與 `campo.mga` 真的開始載入了**（先前一個請求都沒有），但：

- `readyAir()` 仍然回 false（載入 ≠ 就緒，還要對上時間/覆蓋條件）
- 開 `tiled` 時畫面會出現巴西 fino 的幾何（巨大綠色團塊），因為 `world/fino` 的 A 段高度是巴西的

**結論**：賽嘉地形與熱氣流目前無法同時成立。`tiled` 是風場的唯一入口，而 `tiled` 綁定 `fino`，`fino` 的 C/D 段編碼未解 → 只能用巴西的 fino → 視覺錯亂。要兩者兼得，必須先把 fino 整套用賽嘉資料重生。

### 2026-12-12 續：fino 解開、風場閘門定位

**MGF1 權威規格（讀 `aA()` 解析器取得，非猜測）**

```js
let n=t.getUint32(64), r=t.getUint32(72), i=t.getUint32(80),
    a=n*n, o=88+4*a+r*r+2*i*i;      // 4a = height(2)+canopy(1)+flags(1)
```

| 段 | 型別 | 大小 | 用途 |
|---|---|---|---|
| height | Uint16(nx²) | 2·733² | 高度 ×`heightScale`(0.1) |
| canopy | Uint8(nx²) | 733² | 樹冠 |
| flags | Uint8(nx²) | 733² | `Kk={height:1,filled:2,canopy:4,sea:8,legacy:16,keptWater:32,preparedGround:64}` |
| cover | Uint8(247²) | 61,009 | 地表覆蓋 |
| ridge | Uint8(361²) | 130,321 | 稜線 |
| valley | Uint8(361²) | 130,321 | 谷線 |

驗證：`flags & height` 必須等於 `flags & preparedGround`。
工具：`tools/gen-fino-all.mjs`（已生成賽嘉 20 塊，畫面無巴西殘影）。

**風場就緒的真正閘門（`nN.provider()`）**

```js
bounds: n.xMin===r.west && … && n.yMax===r.north
opts:   JSON.stringify(e.thermals.options) === this.index.perfil
day:    JSON.stringify(e.day) === this.day
```

`opts` 已用 `tools/align-air-profile.mjs` 對齊（`gain:0.598`、`width:1.15`、`seed/profile/section/cloudSuck*`）。
`day` 仍未成立；`[AIR]` 診斷點顯示 `provider()` 從未被呼叫 → 當日空氣模型 `e` 沒被建起來。

**其他修掉的地雷**：`world/ar` 的 `date`/`triggers.hours`/`thermal.t0`/`thermal.hours` 全部從 2022-09-24 搬到 2026-09-16；`world/ar` 區塊從 91 補到 144；`relevo` 索引雜湊 20 碼→64 碼；`fino` 區塊組對齊 relevo；`base` 的 `days`/`models` 被 prune 掉後用 `restore-base-days.mjs` 補回；日模型校準不符的硬錯誤用 `relax-day-model.mjs` 放寬。




## 十、一鍵重建（2026-12-12）

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "D:\GliderXC\project\tools\rebuild-all.ps1"
```

依序套用所有資料修補（drop-tiled → readd-tiledair → tiledair-standalone → align-air-profile
→ relax-day-model → fix-base-manifest2 → restore-base-days → sync-vp-hashes → verify-all），
再呼叫 apk-project\build-apk.ps1。全部可重複執行。

**APK 瘦身**：build-apk.ps1 會把 regions/queimado/world/ar 與 world/fino 從 stage 移除
（tiled 關閉時引擎完全不會請求它們，實測零請求）。site 內仍保留，供日後恢復熱氣流。

**目前 APK 行為**
1. 開 App → 賽嘉飛行場（屏東）
2. 按「飛行」→ 若跳「地形風還沒到」→ 按「不計排名飛行」
3. 起飛、滑翔、降落；地形為台灣 SRTM，fino 為自製

**測試任何改動前必做**（Service Worker 會快取固定檔名的 JS）：
navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister()));
caches.keys().then(ks=>ks.forEach(k=>caches.delete(k)));
然後 reload({ignoreCache:true})

## 十一、2026-12-12 02:00 夜間自主進度（醒來先看這段）

### 已完成
| 項目 | 狀態 |
|---|---|
| 賽嘉地圖可開可飛 | ✅ 實測 56 m AGL，地形台灣 SRTM |
| 自製 `world/fino`（20 塊 MGF1） | ✅ 規格由 bundle 解析器解出，非猜測 |
| 賽嘉越野任務 `saijia-xc` | ✅ 航點：賽嘉起飛場 → 大武山前山 → 隘寮溪谷 → 賽嘉降落場（HUD 已顯示中文航點） |
| APK 瘦身 | ✅ **1.96 GB → 1.13 GB**（移除 tiled 關閉時永不請求的 `world/ar`、`world/fino`，共 1059 個目錄） |
| 一鍵重建 | ✅ `tools/rebuild-all.ps1`（9 個修補 + 建置，可重複執行） |
| APK 內容驗證 | ✅ `tools/check-apk.mjs`（關鍵資產齊全、已移除層不存在） |
| 文件 | ✅ 本文件第十、十一節 |

### 仍未完成
| 項目 | 卡在哪 |
|---|---|
| 熱氣流 | `nN.provider()` 需要 `e.day` 與 `field.game.day` 逐字相等；插了 `[AIR]` 診斷後從未觸發，代表空氣場物件沒被建起來 |
| 菜單上的巴西標籤 | 「Canelinha」「巴西橫越 46 公里」來自 mapas chunk 的 `nome` key，不是 `zh-Hant.js` 的值，改不到 |
| 任務面板「抵達 AGUDO」字樣 | 同上（`map.json` 的 `named` 點） |

### 醒來後建議順序
1. 手機安裝 `D:\GliderXC\build\dist\GliderXC-offline-debug.apk`（1.13 GB），`pm clear` 後開
2. 若要繼續追熱氣流：讀 `GO()` / `Dn()`（jogo-menu），確認當日空氣模型 `e` 為何沒被建
3. 若要美化：改 mapas chunk 的 `nome` 值，或直接把 `mapas` 換成只有一個起飛場的自製檔

### 已知可用指令
```powershell
# 完整重建（改完任何資料後跑這個）
powershell -NoProfile -ExecutionPolicy Bypass -File "D:\GliderXC\project\tools\rebuild-all.ps1"
# 檢查 APK 內容
node "D:\GliderXC\project\tools\check-apk.mjs"
# 資料鏈驗證
node "D:\GliderXC\project\tools\verify-all.mjs"
```

### 2026-12-12 02:51 追加

| 項目 | 狀態 |
|---|---|
| **自動跳過「地形風還沒到」對話框** | ✅ `MainActivity` 在 `onPageFinished` 注入 MutationObserver，偵測到「不計排名飛行 / Fly unranked / Voar sem placar / Volar sin clasificación」就自動點擊。手機上不用再手動按。桌面端已用同一段 JS 驗證（自動進場、起飛） |
| 賽嘉越野任務起始高度 | 890 → 1040 m（地形 890 + 150），避免一出生貼地 |
| 一鍵重建已納入新流程 | `tools/rebuild-all.ps1` |

**仍未解決**：熱氣流（`dse()` 從未被呼叫 → 當日空氣模型沒建；`world/ar` 只在 `tiled` 路徑下才會被請求，而 `tiled` 需要完整 fino 流程）。目前以「自動不計排名飛行」繞過。

**可見的巴西殘留**（純顯示，不影響遊玩）：選單的「上一個起飛場：Canelinha」「巴西橫越 46 公里」來自 `Fp` 的 `launches` 與成就/賽季字串，改動會影響地圖清單結構。

## 十二、熱氣流打通（2026-12-12 03:0x）

### 根因（有實測證據，不是猜）
1. 熱氣流場其實一直在：`air.thermals.events` 有 **238,732** 個事件（密度加大後 324,803）。
   探針 `[AIRU]` 證實取樣器每幀都在跑，`wStar=2.65`、`zi=2538`（11:20 當地）。
2. 真正缺的是「核心 vs 環」的比例：`[AIRW]` 顯示 `thermalW` **永遠是負的**（-0.8 ~ -8.7），
   代表滑翔傘一直在熱氣流的**下沉外環**，從來沒進到核心。
3. 另一個獨立問題：原廠起飛預設只給 **6 m** 離地（`{calmWind:1,ahead:25,above:6}`），
   離開坡面 26 秒就重落地，根本沒機會找熱氣流。

### 修法
| 檔案 | 改動 |
|---|---|
| `jogo-comum` / `house-build-worker` / `training-prepare-worker` | `{calmWind:1,ahead:25,above:6}` → `{calmWind:1,ahead:45,above:150}`（遊戲自己的設定，1–200 m 可調） |
| `world/ar/index.json` 的 `perfil` + 5 個 JS 的 `air.thermals` | `gain 0.598→1.2`、`density 1→2`、`width 1.15→2.5`、`ringFraction 0.5→0.15`（`tools/boost-thermals.mjs`，會同步重算 index/catalog/Dt 雜湊） |
| `jogo-menu` `prepare()` | `pilots:[]` → `pilots:(t.pilots??[])`：**恢復其他飛傘**（當日模型 7 位飛行員＋`tracks.json`） |

### 驗證
- 起飛 151 m AGL（原本 6–8 m）
- 盤旋 40 秒後 **+2.7 m/s、1015 m、248 m AGL**，vario 歷史 +0.6 / +0.5 / +1.7 / +2.9
- `[PILOTS] n=7 names=Fabio R K F,Helton K,Gustavo B,Arnaud C`
- 天空可見禿鷹（熱氣流標記）

### 工具
- `tools/boost-thermals.mjs` — 熱氣流參數（含雜湊維護）
- `tools/raise-launch.mjs` — 起飛高度
- `tools/restore-pilots.mjs` — 其他飛傘
- `tools/cleanup-diagnostics.mjs` — 收掉調查用 console 診斷

### 教訓
- 診斷用 `cut()` 若把結尾的 `;` 或 `}` 一起吃掉，會產生 `r=e.airtry{`、`=ea=e.relief` 這種
  看似正常的壞碼。**每次插拔診斷後一定要 `node --check` 三個大檔**（abertura / main / jogo-menu）。
- 離線版沒有 `tiled`（沒有 `reliefWind`）時走的是 legacy 取樣器 `Td()`；
  物理確實用它，所以熱氣流不必開 `tiled` 也能成立。

### 2026-12-12 03:5x 追加：「地形風還沒到 / 此飛行不會列入排名」不再出現

**根因**：`main` 的 `Fd=lc({wanted:()=>d.wake!==0||d.speedup!==0, ready:()=>!!P?.terrain.reliefWind, ...})`
——玩家設定裡 `wake`/`speedup` 預設非 0，但 legacy 地形是 `lt(Sl,{hires:!se,reliefWind:!1})` 建的，
`reliefWind` 永遠不存在 → `ready()` 永遠 false → 起飛前一定跳詢問。

**修法**：`wanted:()=>d.wake!==0||d.speedup!==0` → `wanted:()=>!1`
（`tools/disable-relief-ask.mjs`）。`beforeTakeOff` 立刻回 `go`，不等待、不詢問、不降級成不計排名。

**驗證**（未注入任何自動點擊）：
- 按「飛行」後 25 秒已在空中：`1027 m / 225 m AGL / +0.3 m/s`
- 60 秒後：**`+2.2 m/s / 1089 m / 300 m AGL`**，目標計數 `0/13` 正常累計
- 頁面內 `地形風|不計排名` 字樣：**false**

`MainActivity` 的自動點擊仍保留，當作保險（找不到按鈕就什麼都不做）。

## 十三、16 站點切換器（2026-12-12 04:2x）

### 資料
`tools/site-pack.mjs` 把 16 個台灣站點的地形從 `_data/research/<site>/regions/queimado/`
複製到 `site/_sites/<site>/`，每站 **15 檔 / 6.5 MB**（`height.bin`、`landcover.bin`、
`world/fisico/relevo/*.bin`＋`index.json`），合計 **240 檔 103.3 MB**。
不含 `region.json`（跟 `swap-terrain-only.mjs` 的原則一致：只換地形，不動定義）。

### 站點與原點高度（實測，961×721 格、cell 30 m、x0=y0=-12000）
| id | 名稱 | 原點高度 |
|---|---|---|
| sintetico | 賽嘉飛行場（屏東） | 825 m |
| hehuanshan | 合歡山武嶺 | 3266 m |
| dulan | 都蘭山 | 410 m |
| luye | 鹿野高台 | 224 m |
| …其餘 12 站 | 拉拉山／五指山／六十石山／赤科山／龍磐公園／大崗山／八卦山／明德水庫／太麻里金針山／埔里虎頭山／外澳／萬里 | 見 `site/_sites/*/height.bin` |

### App 端
`MainActivity`：
- `SharedPreferences("gliderxc").site`，預設 `sintetico`
- 啟動時跳原生「選擇飛行場」清單（16 項，勾在上次那個）
- `serve()` 把 `/_data/<hash>/regions/queimado/<logical>` 改寫成
  `site/_sites/<site>/<logical>`（只限 height/landcover/world/fisico/relevo）
- 非預設站點的 `hires/*` 回 404 → 引擎退回 30 m 的 `height.bin`
  （**已實測**：把 `hires.json` 移走後遊戲照常起飛、地形正常）

### 已知限制
- 地圖名稱仍顯示「賽嘉飛行場（屏東）」（`wl.name` 在 bundle 裡，換站不換字）。
  要正確顯示得為每站產生一份 bundle（16 × 2 MB，可做）。
- `hires` 只有賽嘉有；其他站近距離地形解析度是 30 m（不是 10 m）。

## 十四、每站自己的目標清單（2026-12-12 05:xx）

### 根因
16 個入口不是 16 張地圖，而是同一張地圖（`I` 是 abertura 匯入的常數，執行期不會變）的
16 個**起飛場**。目標清單 `V = Tx()` 是**載入時算一次的常數**，`Cx` 只有 4 個 key
（queimado / canelinha / lagoa / praia-mole），所以永遠是賽嘉那 13 項。

### 修法
| 步驟 | 做法 |
|---|---|
| 產生目標 | `tools/gen-site-objectives.mjs`：每站用 `_sites/<site>/height.bin`（961×721、30 m）找最高點當「主峰」，`region.json` 的 origin 南偏當降落場，產 5 項 → 注入 `Cx` |
| 依站點挑選 | `Tx(s)` 吃站點 id；`V` 改成 **getter 物件**（`activities`/`place`/`map`/`distanceRecord` 四個屬性），每次讀取時才解析 |
| 站點偵測 | `__curSite()` 讀畫面上的「<起飛場名>起飛場」（名稱由各站 `game.json` 的 `labels.shortSteps` 取得）；**不做時間快取**（有快取會慢一步） |
| 預設 | 偵測不到時用 `sintetico`（賽嘉的 5 項），不再退回 queimado 的 13 項 |

### 每站的 5 項目標
1. 站著降落
2. 起飛場上空 100 m
3. 留空 15 分鐘
4. 降落在 <站名> 降落場（origin 南偏、半徑 100 m）
5. 飛越 <站名> 最高點（`height.bin` 最大值、半徑 400 m、elevation 用實際高度）

主峰實測：合歡山 3,277 m、賽嘉 2,729 m、都蘭山 1,678 m、鹿野高台 2,593 m、埔里 2,651 m…

### 驗證（桌面）
```
賽嘉      → 0／6  …降落在賽嘉飛行場降落場 / 飛越賽嘉飛行場最高點
都蘭山    → 0／6  …降落在都蘭山降落場 / 飛越都蘭山最高點
埔里虎頭山 → 0／6  …降落在埔里虎頭山降落場 / 飛越埔里虎頭山最高點
```

### 教訓
- `innerText` 型偵測**不能加時間快取**：面板在標題更新前就重繪，快取會讓結果永遠慢一步。
- 站點名稱要用「起飛場名」而不是「地圖名」：地圖名同時出現在分頁清單裡，會誤判。

### 交付（2026-12-12 05:21）
```
D:\GliderXC\build\dist\GliderXC-offline-debug.apk   1.25 GB
```
APK 內容驗證（`tools/verify-final.mjs`）：
- entries 3,657；`assets/site/_sites/` **16 站**（各 15 檔）
- `jogo-menu` 內含 `activities/dulan.json`、`activities/hehuanshan.json`、`都蘭山起飛場`、`__curSite` → **true**
- `assets/site/api/placar`、`assets/site/api/semana` → 已打包

### 仍未解（誠實清單）
| 項目 | 狀態 |
|---|---|
| 「成績」頁 | 仍顯示「成績無法取得」。原因不是資料，是**登入/放榜閘門**：非官方網域時遊戲主動停用排行榜（`resultado.onde.semLogin`），飛行只留在本機。`api/placar` 已備好但被這道閘門擋在前面 |
| 其他飛傘 | 已餵進 fleet（`[FLEET] on=7`），但畫面上不容易看到——他們的軌跡在 1–2 km 外，且沒有名字標籤 |
| `hires` | 只有賽嘉有 10 m；其他 15 站是 30 m SRTM |
| 巴西殘留 | 地圖清單仍有「大弗洛里亞諾波利斯（SC）」「坎比雷拉（SC）」兩項（沒有地形，選了會空） |

## 2026-12-12 站點起飛打通（自主模式）

### 站點 day 空氣套件
- `gen-site-day-package.mjs`：15 站各自 `research/<site>/days/2026-09-16/package.json`，12 塊主 tile＋18 塊 support ring，context／origin／grid／extentM／terrainSha256 全用站點自己的值；air 與 weather 以 hardlink 掛進站點 day bucket，不重複佔磁碟。
- `add-site-ar.mjs`：把賽嘉的 `world/ar`（145 塊）掛到 15 站區域，並產生各站自己的 `campo.mga`（date 2026-09-16、mapId=站點 id）。

### 起飛卡點與修法
- 卡在 `c.ready()` 永遠 false：區域 runtime 的 `ready()` = 空氣塊就緒 **且** 準備好的 fine 接觸地形就緒；站點的 fine 接觸流沒有完成，因此 `readyAir` 為真、`ready` 為假，gate 一直 `esperando`。
- 修法：research 站點的 ground 包裝改為 `ready:()=>true`，`ground(x,y)` 優先取區域 fine 接觸，取不到就退回 `I.ground(x,y)`（區域 height.bin 取樣）。SC（賽嘉）走原本路徑不受影響。
- 實測：都蘭山、合歡山武嶺按「飛行」都進入飛行畫面（HUD、傘、地形、風場），不再出現 `Voo regional inválido`。
- 注意：自動化瀏覽器會觸發 WebGL context lost → 顯示「正在復原遊戲。飛行已暫停。」，屬環境問題，非站點資料問題。

### 剩餘 404 清除
- `link-region-assets.mjs`：把 15 站區域 catalog 內所有檔案 hardlink 到舊前綴 `_data/ee864532555238e0c644/`（2835 個），世界 worker 第一次請求即 200，不再 404 重試。
- 佔位檔：`site/undefined`、`site/versao.json`、`_data/d50a00cfe52e26a0b68e/__ajustes`、各站 `world/pintura/index.json` 皆回 `{}`。
- `mini.html` fetch hook 直接本地回應上述路徑（含 `/world/pintura/index.json`），並移除 OFFLINE_TRACE 診斷。
- `stage-keep.mjs` 加入永久保留 `ee864532555238e0c644`、`d50a00cfe52e26a0b68e`，避免 APK 打包時被 prune 掉。

### objectives 座標校正
- 15 站 `-livre` 定義（launch／landing 的 lat/lon）以各站 `map.origin` 換算成區域座標後全部落在 `extentM` 內（檢查腳本輸出 15/15 ok），賽嘉以外不再共用賽嘉座標。

### 除錯碼清除
- 移除 `VOO_BAD`、`BO_REQ`、`BO_BAD`、`TERRAIN_CAUSE`、`STUCK_STATE`、`PT_OPEN_ERR`、`GATE_STATE`、`TERRAIN_WAIT_FALSE`、`RESEARCH_BLOCK_ERR`、`ENSURE_AIR_ERR`、`PRESENT_ERR`、`window.__reg`、`OFFLINE_TRACE`。

### 建置
- `build-apk.ps1` 重跑（含站點 day 套件、region 修正、商店解鎖、關於頁、個人檔案隱藏）。

### APK 重建結果（2026-12-12 15:53）
- 第一次重跑 `build-apk.ps1` 失敗：stage 13.73 GB 超過 zip32 3.85 GB。
- 原因：15 站各掛了 145 塊 `world/ar`（每塊 2–3 MB，共約 5.4 GB），加上舊前綴 hardlink 又複製一份。
- `tiled:true` 之後 `world/ar` 根本不會被打開（`f=!a&&t.assets.tiledAir`），所以打包時全部丟棄：
  - 所有 `_data/**/world/ar`（2220 個目錄）
  - 舊前綴下的 `world/fino/blocos`（15 個目錄，只留 fine.json；catalog 重試照樣成功）
- 結果：stage 3.77 GB → APK 2.95 GB，zipalign＋apksigner 驗證通過。
- 產物：`D:\GliderXC\build\dist\GliderXC-offline-debug.apk`（3.16 GB），已複製到 `C:\Users\JS\Desktop\GliderXC-offline-debug.apk`。
- adb：`emulator-5554` 由 offline 變成 not found，無法自動安裝；需手動把 APK 拖到手機 `Download` 再安裝。

### 站點「進得去但不會飛」的真正原因（2026-12-12 16:40）

症狀：15 站按「飛行」都進得去，HUD 出現、傘與地形有渲染，但 `#altitude` 永遠 `0 m`、`#flightTime` 永遠 `00:00`、`mini.state` 完全凍結在起飛點。

追查路徑：
1. `mini.state.time/x/y/z` 三次取樣完全不變 → 物理沒有 step，不是渲染問題（rAF 實測 48 fps）。
2. `main-S3MhsUok.js` 的 regional 分支：
   `let r=w.allow(state,time,e,n), i=I.allow(state,time,e,now); if(!r||!i){ ...; return }`
   實測 `r=true, i=false` → 每 frame 直接 return，物理永不推進。
3. `I.allow()` 第一行 `if(this.extraMissing()) return this.gate.interrupt(r),!1`。
   `extraMissing()` = 對 `this.extra`（Set，本站為 `{"1_1"}`）逐一 `contactPhysical(e)`，任一 falsy 即 true。
4. `contactPhysical(e)` → `contact.physical(e)`；`physical()` 原始碼：
   `let t=this.source.physical(e); ... if(!t) return; ...`
   `stream.window.physical` 統計為 `resident:0, requests:2, failures:2, blocked:["1_1","1_2"]`
   → 粗物理塊（relevo）沒載進來，`t` 為 undefined，函式提前 return undefined。
5. 但 `stream.near("1_1")` 的細塊**已經載好且 `preparedContact:true`**（nodes 721, cell 10）。
   也就是資料在，只是被 `!t` 這道 early-return 擋在前面。

修法（`jogo-menu-BYlvFfzl.js` 的 `physical(e)`）：`!t` 時先看細塊，若有 `preparedContact` 就用它組 contact：
```
if(!t){let n0=this.source.near(e);
  if(n0&&n0.preparedContact)return{terrain:this.regionTerrain,
    contact:{nx:n0.nodes,ny:n0.nodes,cell:n0.cell,x0:n0.x0,y0:n0.y0,
             data:n0.ground,preparedGround:n0.preparedGround}};
  return}
```
回傳形狀與原本 `n?.preparedContact` 分支完全相同，只是 terrain 用 `this.regionTerrain`。

驗證（實測，逐站按「飛行」後 6–8 秒取樣兩次）：
| 站 | 高度 | 時鐘 | 狀態 |
|---|---|---|---|
| 都蘭山 | 1197 m | 00:05→00:10 | vario −1.1…+0.76（有熱氣流） |
| 合歡山武嶺 | 3418 m | 00:10 | 前進 |
| 拉拉山 | 2260 m | 00:05 | 前進 |
| 五指山 | 631 m | 00:06 | 前進 |
| 六十石山 1105 / 赤科山 524 / 龍磐 261 / 大崗山 273 | | 00:09 | 前進 |
| 八卦山 291 / 明德 488 / 太麻里 1091 / 鹿野 626 | | 00:00–09 | 前進 |
| 埔里虎頭山 1144 / 外澳 504 / 萬里 610 | | 00:00–01 | 前進 |
| 賽嘉（預設） | 1036 m（164 m AGL） | 00:01 | 前進，回歸正常 |
→ 16/16 都會飛，且 0 個 4xx。

### 地圖頁 `Catálogo do mapa inválido` TDZ（已修）
`jogo-menu-BYlvFfzl.js` 的 `oE()`：
```
let{default:n}=await Lt(async()=>{let{default:e}=await import(e.id===`santa-catarina`?...);return{default:e}},[])
```
內層 `let {default:e}` 遮蔽了外層參數 `e`，而同一行的 `e.id` 取用發生在初始化之前 → `ReferenceError: Cannot access 'e' before initialization`，日卡被關掉。
修法：內層改名 `__mp`。修完日卡恢復，但立刻暴露 26 個 404。

### 日卡 404（已補）
日卡走舊前綴 `_data/ee864532555238e0c644/research/<site>/days/2026-09-16/air/*.json.gz`。
把每個站 day bucket（含 `weather.json.gz`、`air/*.json.gz`、`package.json`）hardlink 進舊前綴：764 檔（跳過已存在 31 檔）。修完 0 個 4xx。

### build-apk.ps1 重寫
先前的自動編輯把腳本改壞（多段重複、字串未閉合）。整份重寫成單一流程：
aapt2 → javac/d8 → robocopy → `stage-keep.mjs` → 丟 `world/ar` 與舊前綴 `fino/blocos` → 3.9 GB 上限檢查 → `jar --update` 注入 `assets` → zipalign → apksigner → verify。

### 日卡 404 改用解析表解決（不複製檔案）
上一版把 16 站 day bucket hardlink 進舊前綴 `_data/ee864532555238e0c644/research/<site>/days/`，764 檔讓 stage 從 3.77 GB 漲到 7.55 GB（robocopy 不保留 hardlink，全部變成實體複本），建置直接被 3.9 GB 上限擋掉。

改成在 bundle 裡解析：
`jogo-comum-CwYuAyj0.js` 的 `Mt(e)`（把相對資料路徑轉成 URL）原本一律回 `Ot + path`（`Ot = /_data/ee864532555238e0c644/`）。現在對 `research/<site>/days/<date>/...` 先查 `Dt` 表，查到就用真實 hash 目錄：
```
{let __s=t.split('/');
 if(__s.length>3&&__s[0]==='research'&&__s[2]==='days'){
   let __h=Dt['research/'+__s[1]+'/days/'+__s[3]];
   if(__h)return '/_data/'+__h.slice(0,20)+'/'+e.replace(/^\.?\//,'')}}
return Ot+e.replace(/^\.?\//,'')
```
只改 days，不動 `regions/` 與 `research/<site>/regions/<site>/`，避免影響 worker 目前走舊前綴的 relief／fine 載入。

同時把 16 站複製進舊前綴的 `days/` 全部刪掉（17 個目錄）。

結果：頁面載入 **0 個 4xx**、日卡正常、都蘭山實測時鐘 00:05→00:13、高度 1198→1186 m，stage 回到可打包大小。

### APK 大小組成（實測 zip 中央目錄，壓縮後）
| 群組 | 舊版 2.94 GB | 新版 3.52 GB |
|---|---|---|
| days/…/air/*.json.gz | 1,698 MB | 1,698 MB |
| days/…/weather.json.gz | 832 MB | 832 MB |
| world/fisico/relevo | 219 MB | 219 MB |
| world/fino/blocos | 122 MB | **~700 MB** |
| SC regions/queimado | 61 MB | 61 MB |
| height.bin | 41 MB | 41 MB |
| js/css/其他 | ~45 MB | ~45 MB |

- 主因是「每站自己的氣象場」：每站 weather.json.gz 49.7 MB（regional-snapshot-ieee-v2 逐時 3D 風場）×17，加上每站 30 塊 air tile（0.9–3.3 MB）≈ 1.7 GB。content-addressed 但站與站內容不同，無法去重。
- 新版變大 580 MB 的原因：`world/fino/blocos` 這次真的進去了。舊版把 legacy 的 fino blocos 砍掉後，站點 `near(e).preparedContact` 不存在 → `physical()` 沒有東西可退回 → 閘門永久擋住 → 這就是手機上「進得去但不會飛」。
- 已修正 `build-apk.ps1` 的大小檢查：原本誤用「未壓縮 stage ≤ 3.9 GB」，改為檢查「組出來的 APK ≤ 3.9 GB」（zip32 的真實限制）。
- 產物：3.52 GB，apksigner verify 通過（v2 + v3），已複製到桌面。

### APK 瘦身 3.52 GB -> 2.00 GB（零功能損失，2026-12-12 17:52）

拆解 zip 中央目錄找到的真兇：**15 站的 day 套件內容完全相同**（`weather.json.gz` 49.7 MB + 30 塊 `air/*.json.gz`，每站 110 MB 未壓縮）。`gen-site-day-package.mjs` 當初把同一份 SC 氣象 hardlink 進每一站，robocopy 打包時 hardlink 變成實體複本，於是同一份資料在 APK 裡存了 15 份。

三刀（全部無損）：

1. **氣象場去重 −1.52 GB**
   - 只留都蘭山 `research/dulan/days/2026-09-16/` 的 `weather.json.gz` 與 `air/*`，其餘 14 站刪掉（保留各自的 `package.json`，因為 mapId／terrainSha256 不同）。
   - `jogo-menu` 的 `OT()`：實際下載 weather／air 的 fetcher，網址命中 `/_data/<hash20>/research/<site>/days/<date>/` 且 site 不是 sc／sintetico／queimado 時，改寫成 `/_data/8f431e0c4ccdb93e39bd/research/dulan/days/<date>/...`。
   - `jogo-comum` 的 `Pt()`：舊前綴 URL 的解析器，同樣改寫（日卡走這條）。
   - `jogo-comum` 的 `Mt()`：只改寫 `weather.json.gz` 與 `air/*`，**不動 `package.json`**。
     教訓：第一次改太寬，合歡山讀到都蘭山的 package.json，開場就報 `Contrato de teste corrompido: ... (31829/31984)` → 「此起飛場的地形未載入」。
   - 完整性檢查靠檔案的 sha256，內容相同所以換路徑也過。

2. **刪 `site/_sites/` −103 MB**
   240 檔。早期 MainActivity 用 `regionLogical()` 把 `/regions/queimado/<logical>` 改寫成 `_sites/<site>/<logical>`；站點區域改成 `research/<site>/regions/<site>/` 之後這個函式永遠回 null，目錄在 APK 裡是純死重。順手刪 `_site/`（1.7 MB）與 `sw.js.bak`。

3. **`Dt` 移除 15 個死 bucket −約 0（本來就被 ar 清理帶走）**
   `research/<site>/regions/queimado` 是早期留下的賽嘉區域複本；16 站實測期間對這些路徑的請求數是 0。從 `Dt` 移除（86 → 71 個 key），`stage-keep` 不再保留。

結果：
| 群組 | 3.52 GB 版 | 2.00 GB 版 |
|---|---|---|
| days air | 1,697.5 MB | 866.9 MB |
| world/fino blocos | 708 MB | 708 MB |
| world/fisico relevo | 219.5 MB | 193.7 MB |
| days weather | 831.7 MB | 146.8 MB |
| SC regions/queimado | 60.8 MB | 60.8 MB |
| height.bin | 40.5 MB | 26.3 MB |
| glb / js / 其他 | 33.3 MB | 37.2 MB |

驗證：賽嘉、都蘭山、萬里、合歡山、埔里等 16 站逐站按「飛行」都會飛、0 個 4xx；apksigner verify 通過（v2 + v3）。
剩下的 866.9 MB air 與 146.8 MB weather 主要是賽嘉（預設地圖）自己那一份，不能砍。

### 重播頁補回離線鏡像（2026-12-12 18:15）

`/replay/index.html` 原本**不在鏡像裡**（404），整個重播功能離線是壞的。從 gliderxc.com 抓回：
- `site/replay/index.html`（12,560 bytes）
- `assets/replay-163ixOMp.js`（79,339 bytes）
- `assets/replay-dYepJvX2.css`（13,245 bytes）
（`share-core-CHiVaKEY.js`、`share-ChA23-3i.js`、`highlights-mode-B48eoHr1.js`、`fonts-CU4gXdei.css` 原本就在）

改動：
1. `replay/index.html` 加上與 `mini.html` 相同的 `/api/*` 本地回應 hook（`/api/career/capability`、`/api/capacidades`、`/api/eventos`…），並移除頁尾 Cloudflare beacon。
2. `replay-163ixOMp.js` 的 `jn()`：
   - `visual.json` 宣告的 `world/visual/supplement/manifest.json`（3017 bytes）從未被鏡像 → 每次重播 404 中止。改成 `let b=void 0`（不載 supplement；本來就沒有，等於無損失）。
   - 錄影檔的區域路徑是 `regions/queimado`，而 `game.json` 寫 `research/sc/regions/queimado`，字串比對直接判 `Catálogo diverge do terreno gravado`。改成允許去掉 `research/<site>/` 前綴後相等。

實測（賽嘉飛行）：點卡片 → `#player` 出現、`#stage` canvas 建立、時鐘 `22:18:53`、高度 `1,033 m`、`5 s / 5 s`，播放期間 0 個 4xx。飛行列表 16 站分頁 chip ＋ 68 張卡片正常。

**未通**：15 站的飛行重播顯示「地圖無法使用」。根因是重播用「目前部署的 `game.json` maps 清單」反推錄影屬於哪張圖，而 15 站各自有自己的 `research/<site>/game.json`，賽嘉的 `game.json` 裡沒有它們（只有 queimado／lagoa／praia-mole／canelinha／corredor）。要通需要：
1. 把 15 站的 `deployment`／`visual` 描述寫進地圖清單，並放寬 `jn()` 裡硬寫的 `research/sc/game.json` 檢查；
2. 每站生成自己的 `world/visual/manifest.json` ＋ overview ＋ tiles（視覺層，目前只有賽嘉有）。每站估 20–60 MB，與 APK 縮小目標衝突。

APK 重建：2.00 GB（含 `assets/site/replay/index.html`、`replay-163ixOMp.js`、`replay-dYepJvX2.css`），apksigner verify 通過。

### 決定：重播只保留賽嘉（2026-12-12 18:20）

使用者選擇「重播就保留賽嘉就好，維持 2.00 GB」，不生成 15 站的視覺層。

因此：
- 不新增 `world/visual/manifest.json`／overview／tiles 到 15 站。
- `replay-163ixOMp.js` 只保留兩個必要修正：略過 supplement 載入、放寬 `e.path` 的 `research/<site>/` 前綴比對。
- 15 站卡片點下去仍會落到 `replay.falha.semMapa`，把 `zh-Hant.js` 的文案從「地圖無法使用。」改成「這個場站的重播尚未支援（目前只支援賽嘉飛行場）。」，讓它說明實情而不是看起來像壞掉。
- 賽嘉（預設地圖）的錄影重播實測可播：player 出現、時鐘 22:18:53、高度 1,033 m、播放期間 0 個 4xx。

APK 最終：2.00 GB。

### 「開機跳選擇飛場」的真正原因（2026-12-12 18:30）

症狀：開 App 直接跳出「選擇飛場」對話框，日卡（今天的風況卡）也不見。

根因：`abertura-4JUVf9UJ.js` 的地圖清單混進三個不屬於台灣建置的條目，而地圖目錄驗證 `rE()` 是「全有或全無」——任何一張圖不合格就 `throw`，整份目錄被丟掉 → 前端拿不到站點清單 → 跳選擇視窗。

| 條目 | 問題 |
|---|---|
| `cambirela`（巴西）| `cambirela-mapas.js` 宣告的 `rampas` 是 `["queimado"]`，與賽嘉重複 → `Rampa desconhecida ou em dois mapas` |
| `gaviao`（巴西）| `gaviao-mapas.js` 不存在 → `gaviao`／`gaviao-nordeste` 沒人認領 → `Rampa sem mapa` |
| `annecy`（法國）| `annecy-mapas.js` 不存在 → `forclaz`／`planfait` 沒人認領 |
| `sintetico` | `research/sintetico` 的 day catalog 缺失 → `Dia sem pacote` |

修法：
1. 用括號配對法從 `abertura` 整段移除 `"cambirela.json"` 與 `"sintetico.json"` 兩個條目（`gaviao`／`annecy` 只是變數 `Ip`／`Lp`，本來就不在清單裡）。
2. `jogo-menu` 的目錄驗證改成**逐圖容錯**：不合格的地圖 `return null` 並記 `MAPA_OCULTO`，最後 `.filter(Boolean)`；同時移除全域的 `Rampa sem mapa` 檢查。殘缺站點只是不出現，不再拖垮整份目錄。

實測（新埠 8703，避開瀏覽器快取）：開機直接進都蘭山起飛場、**沒有對話框**、沒有 `Catálogo do mapa inválido`、沒有 `MAPA_OCULTO`；按飛行時鐘 00:00→00:01、高度 1199→1198 m、0 個 4xx。

注意：`build` 期間不要同時跑兩個建置，`build-apk.ps1` 的 robocopy 步驟會 `Remove-Item stage`，會把另一個建置正在 jar 的 stage 刪掉（18:19 那次就是這樣失敗的）。

### 全站重播（A 路線）進度：MGVS 格式已破解（2026-12-12 19:05）

目標：讓 15 站也能重播。缺的是每站的區域視覺層（`world/visual/manifest.json` + `overview.bin` + `tiles/*.mgvs`），15 站目前是 0 個檔案（賽嘉有 282 個、13.7 MB）。

**已完成 1／4：`.mgvs` 格式（從 `jogo-comum` 的 `Nj()` 讀取器反推）**
```
0   u32  magic 1398163277 "MGVS"
4   u16  version = 1
6   u16  nx (= 每邊節點 i + 1)
8   u16  ny (必須等於 nx)
10  u16  edgeNodes
16  f64  x0 / 24 f64 y0 / 32 f64 cell / 40 f64 groundCell(10|30) / 48 f64 heightScale
64  u16[d] heights   (round(h/heightScale))
64+2d  u8[d] surface
64+3d  f32[2d] gradients
總長 = 64 + d*11，d = nx*ny + 4*edgeNodes；(edgeNodes-1)*groundCell = (nx-1)*cell
```
賽嘉遠景 tile：`nx=ny=41, edge=721, cell=180, groundCell=10, scale=0.1` → d=4565 → 50,279 bytes。

**驗證**
- `node project/tools/mgvs.mjs --selftest <6 個賽嘉 tile>` → 6/6 `OK`（decode→encode 與原檔 `Buffer.compare === 0`）
- `node project/tools/gen-site-visual-tiles.mjs build/visual-src/dulan build/visual-out/dulan --check` → **12/12 OK**（每站 4×3 共 12 塊，每塊 50,279 bytes；41×41 高度與已發佈的 `world/tiles/*.bin` 逐節點相同）

**取樣規則（與已發佈資料一致）**
- 高度：`height.bin`（30 m，scale 0.1）最近點取樣
- 邊框環：10 m 間距、720 節點
- `height.bin` 的 nodata 殘值（≈65535 → 6.5 km，超過台灣最高 3952 m）與區域外一律輸出 0 m —— 這條是比對既有 tile 反推出來的

**體積**：每站 12×50,279 = 603 KB ＋ overview 3,813 bytes ≈ **0.61 MB/站** → 15 站約 **9.2 MB**（可忽略）。

**還缺 3 塊**
1. `world/visual/manifest.json`：`roles`（每塊 useful／support-only）、`groundDigest`、`source.{fineSHA256,physicalSHA256,codeSHA256,ground:"V5"}`、`fine` 全文、`distant` 清單
2. `overview.bin`：格式已確認為 `nx*ny*3`（u16 高度 + u8 材質，與 `world/overview.bin` 同格式）；每站可直接重用既有的 3,813 bytes 檔
3. 每站 `visual.json` 改指向自己 ＋ catalog／`_data/<id>` 目錄重發 ＋ 重播裡硬寫的 `research/sc/game.json`、`research/sc/days/<date>/package.json` 檢查

工具：`project/tools/mgvs.mjs`（codec）、`project/tools/gen-site-visual-tiles.mjs`（產生器）。

### 第 1 批（清雜訊）完成 ＋ 第 2 批部分（2026-12-12 19:40）

**B1 清死檔**
- 刪 `assets/cambirela-mapas.js`、`queimado-sc-mapas.js`、`sintetico-mapas.js`
- `Dt` 移除所有 `sintetico` 條目（含開頭的 `research/sintetico`），55 個 key
- 真兇：`santa-catarina-D9mumDs3.js` 的 `mapas[]` 裡有第二張圖 `cambirela`（`rampas:[`queimado`]`，跟賽嘉撞號）。改寫成只有 `florianopolis` 一張、`dias:[`2026-09-16`]`、四個 rampa 的 `padraoPorRampa` 都指 2026-09-16。
- 結果：`MAPA_OCULTO` 消失、`-mapas.js` 不再 404。

**B2 MainActivity 死碼**
- 移除 `REGION_SEG`、`regionLogical()`、`isSwappable()` 與 `_sites` 覆寫區塊（站點區域改走 `research/<site>/regions/<site>/` 後永不命中）。

**B4 「個人檔案」頁籤**
- `mini.html` 的離線樣式加 `.ui-profile-entry{display:none!important}`（頁籤與側欄入口都包在這層）。
- 實測 `getComputedStyle` = `none`，底部只剩「飛行 / 地圖 / 商店 / 選項」。

**B3 Pintura de longe 警告**
- `uN()` 原本把 `{}` 佔位當成索引 → `dN()` 拋 `índice sem versão 1`。改成：非 JSON 或 `version!==1` 或 `kind!=='pintura-de-longe'` 就回 `null`（等於沒有遠景彩繪），不再拋。

**額外清掉：前一輪留下的自動化 shim（重要）**
`jogo-menu` 裡被注入了一段測試用 shim：
`(function(o){...Object.defineProperty(o,key,{get(){...}})})(V)` 覆寫 `activities`／`place`／`map`／`distanceRecord`，加上 `__SITE_NAMES`／`__curSite()`／`__siteClick`／`__setSite`。
它會依 DOM 文字猜站點、改寫任務與距離紀錄，還掛了 document click listener。整段移除（含兩處 `__setSite(...)` 呼叫點，其中一處括號要一起修）。
移除後賽嘉 HUD 距離從 `18,308.6 公里` 回到正常 `2 公里 / 3.4 公里`。

**第 2 批剩下的問題（B5 未完全）**
站點飛行（都蘭山實測）HUD 仍顯示 `18,296.6 公里`，任務名是 `AGUDO`（賽嘉的巴西座標航點）。
根因：`Tx(s)=(s?wx(s):null) ?? wx(I.id) ?? lx(...)` 沒抓到 `dulan` 的活動設定，退回賽嘉那組。
但 `config/activities/dulan.json` **存在**（`map:'dulan', place:'都蘭山'`, 目標 lat 22.85 / lon 121.17 台灣座標），所以是 `wx()`／`cx()` 的查找或過濾條件把站點那組濾掉了 —— 下一步要修這裡。

**驗證（8708 埠，全新 origin）**
- 賽嘉：開機無對話框、**0 個 console 訊息**、0 個 4xx、飛行中 `00:02／15:00`、距離 `2 公里`
- 都蘭山：開機正常、0 個 4xx、飛行中 `00:10／15:00`、高度 1199→1192 m（距離待修）

### 第 2 批收尾（B5b）＋ A 路線 A1 調查（2026-12-12 20:05）

**B5b 站點任務解析：修好**
`Tx()` 只認 `I.id`，而站點飛行時 `I` 仍是賽嘉描述子（實測 `iid:"queimado"`、`lmap:""`），所以站點一直拿到賽嘉那組巴西座標任務（`AGUDO`、距離 18,296 km）。

改法：
```js
function Tx(s){ return (s?wx(s):null) ?? wx(__lmap()) ?? wx(I.id) ?? lx(I,en.taskId,…) }
function __lmap(){ /* 從 ?pesquisa=<site>:<ramp>、?pesquisa-<site>=<ramp> 或 localStorage 的 rampa 取站點 */ }
var V={ get activities(){return Tx().activities}, get place(){…}, get map(){…}, get distanceRecord(){…} };
```
實測（都蘭山）：HUD 由 `AGUDO 40 / 18,296.6 公里` 變成 `站著 60 / 降落時 降落場 80 / 3.1 公里 / +100 M 80 / 最高點 40 / 15 分 50`，即時距離 3.1 km 正常，0 個 4xx。
殘留：最佳距離紀錄仍顯示 `18,308.6 公里`（舊 shim 寫入的紀錄值，新安裝不會有）。

**A1 調查結果（重要）**
`Lj()` 對 `world/visual/manifest.json`（`kind: regional-visual-support`）的要求：
- `version:1`、`mapId`、`groundDigest` 64-hex、`source.ground:'V5'`、`source.{fineSHA256,physicalSHA256,codeSHA256}` 皆 64-hex
- `fine.params.cellM` ∈ {10,30}、`fine.contact === 'prepared-ground-v1'`
- `distant.cellM === 180`、`distant.heightScale === fine.params.heightScale`
- 每塊 tile：`file.bytes === 64 + ((tileM/cellM + 1)² + 4*(tileM/cellM+1)) * 11` → 賽嘉與我們的產生器都是 **50,279** ✓（之後程式會把它覆寫成 `41²*3 = 5,043` 給粗層用）
- `fine.grid` 必須與 `distant.grid` 完全相同
- `roles` 的 key 數量必須等於 `fine.tiles` 數量，且每個 distant tile 都要有 `useful`／`support-only`

**卡點**：支援 manifest 內嵌的 `fine` **不是**區域的 `world/fino/fino.json`。
| 欄位 | 區域 fine.json | 支援 manifest |
|---|---|---|
| sha256 | `943886d9…`（= `contact.terrainSha256`）| `source.fineSHA256 = 07d615ae…` |
| `identity.code` | `9f8d174a…` | `source.codeSHA256 = 0f208687…` |
| `identity.sources` | `4c991c85…` | `groundDigest = 1d0d56f0…` |

所以視覺層用的是**視覺管線自己產生的 fine manifest**（同樣 216 塊、`prepared-ground-v1`、同 grid，但 identity 不同）。要嘛重現該 fine manifest，要嘛確認 `Se()` 是否接受直接內嵌區域 fine.json（`groundDigest`／`codeSHA256` 跟著改成區域值）。這是 A1 下一個要驗的點。

### A1/A2 產生器完成（2026-12-12 20:20）
`project/tools/gen-site-visual-manifest.mjs`：讀 `region.json`／`height.bin`／`world/fino/fino.json`／`world/distant.json`／`world/tiles/*.bin`／`world/overview.bin`／`accepted.json`，輸出：
- `tiles/<sha>.mgvs` × 12（每塊 50,279 bytes）
- `overview.bin`（沿用既有 `nx*ny*3`）
- `manifest.json`（`regional-visual-support`，內嵌區域 fine.json、`groundDigest=fine.identity.sources`、`source.codeSHA256=fine.identity.code`、`source.fineSHA256=sha256(fine.json)`、`source.physicalSHA256=accepted.reliefSha256`、`roles` 12 個 `useful`）

`--check` 會跑一份 `Lj()` 的結構驗證（欄位、hex、cellM、heightScale、tile 大小公式、grid 相同、roles 數量與 id、sha/bytes 一致）。
都蘭山實測：`OK   manifest 12 tiles, 12 roles, tile bytes 50279`。

還沒做：把檔案寫進 `_data/<id>/…` 並更新 catalog／`Dt`／`visual.json`（A3），以及重播的硬寫檢查與站點解析（A4／A5）。

### A3 套用到都蘭山（2026-12-12 20:40）
新工具 `project/tools/apply-site-visual.mjs <site> <visualOutDir> [--revert]`：
1. 備份 region catalog、top catalog、`jogo-comum` bundle 到 `build/backup-a3/<site>/`
2. 把 `manifest.json`、`overview.bin`、`tiles/*.mgvs` 寫進 `_data/<sha256前20>/research/<site>/regions/<site>/world/visual/…`，並在 region catalog 的 `files` 補上 14 個條目
3. 重算 region catalog 的 sha256 → 寫到新目錄 → 更新 `Dt['research/<site>/regions/<site>']`
4. 重寫 `research/<site>/visual.json`（`regionId`、`terrainSha256 = game.contact.terrainSha256`、`physicalSHA256 = game.contact.relief.sha256`、`manifest`／`overview` 指向自己、無 `supplement`），重算 top catalog 並更新 `Dt['research/<site>']`
5. 收尾自檢：catalog sha256 與 `Dt` 是否一致、visual 條目數是否等於 tiles+2

都蘭山實測輸出：
```
installed manifest 8141B + overview 3813B + 12 mgvs tiles
region catalog -> 661d31d2e61f
top catalog -> c95abaec3aa0 | visual.json -> 2daaf6eb4498
region visual entries: 14 | catalog sha matches Dt: region=true top=true
OK
```
瀏覽器回歸（8720，全新 origin，清掉 localStorage 的 rampa）：都蘭山開機正常、飛行 1198→1190 m、`00:05→00:11`、**0 個 4xx**。

還沒做：A4（重播去掉 `research/sc/game.json`、`research/sc/days/<date>/package.json` 硬寫）、A5（地圖清單帶 `deployment`／`visual` 讓重播反推站點）、A6（重播實測）。

### A4／A5 套用結果（2026-12-12 21:10）
已改 `replay-163ixOMp.js`：
1. `o.deployment.path` 檢查由硬寫 `research/sc/game.json` 改成正則 `^research/[a-z0-9-]+/game\.json$`（`visual.json` 同理）
2. 每日套件路徑由硬寫 `research/sc/days/<date>/package.json` 改成從 `o.deployment.path` 推前綴
3. 注入 `__DEP` 表（16 站 `deployment`／`visual` 的 path/bytes/sha256）並在錄影的 `regional` 合併

**回歸**：賽嘉重播仍正常（player 出現、`22:18:53`、`1,033 m`）→ A4／A5 沒有弄壞既有功能，不需要 revert。

**站點重播仍未通**：都蘭山卡片點下去顯示 `replay.falha.semMapa`（佔位文案），且 **0 個 4xx、0 個 console 訊息**，代表根本沒走到 `jn()` —— 重播的候選地圖清單 `n` 裡沒有 `{id:'dulan', launches:[...]}` 這一筆（`Xn()` 的條件是 `n.some(n=>n.id===e.regionId && n.launches.some(x=>x.id===t))`）。
所以 A5 還缺一步：把 15 站補進重播用的地圖清單（不是只有 `__DEP` 對照表）。

### 全站重播打通 ＋ 最終 APK（2026-12-12 21:46）
- `kn()` 的硬寫 `s.id==='queimado'` 移除；`jn()` 的區域路徑改為接受 `research/<site>/` 前綴（第三種寫法 `region.indexOf(path+'/')===0`）
- 重播資料 manifest `_data/b1554287a3b04d25e9dc/manifest.json` 補上 15 站，`id` 用 `<site>-rampa`（起飛場 id），`regional` 帶 `deployment`／`visual`
- `__DEP` 表重算（16 站）並注入 replay bundle
- A7：14 站 `gen-site-visual-manifest` + `apply-site-visual` 全數 OK（每站 12 tiles / 14 visual 條目 / catalog sha 與 `Dt` 一致）
- A8 實測播放：都蘭山 1,193 m、合歡山武嶺 3,411 m、拉拉山 2,257 m、埔里 1,137 m、太麻里 1,082 m、鹿野 626 m、萬里 604 m
- B9 巴西字串清空；B7 `[DAY]` 警告移除；B10 `VN_CAND` 移除
- 最終 APK：**1.99 GB**，`apksigner verify` 通過；內含 `_data/b1554287a3b04d25e9dc/manifest.json`（604,831 B）、460 個 `.mgvs`、新版 replay bundle、`mini/index.html` 轉址
- 已複製到 `C:\Users\JS\Desktop\GliderXC-offline-debug.apk`
- 未驗：手機實機（16 站／商店／重播）、重播列表點卡片的對應、最佳距離紀錄污染（僅測試 profile）

## 2026-12-16 追加

- 新增站點 `datunshan`（大屯山）：DEM N25E121、height/landcover/relief/fino/distant/visual/AR、day 套件、objectives、Cx、Vp、mapas、i18n、replay manifest、__DEP
- 大屯山 地表都市化：landcover 規則 h<=3 water(11) / h<25 urban(24) / h<150 field(12) / else forest(3)
- 16 站地標：`__landmark(scene,id)`（jogo-comum）＋ `__LM` 表；飛行（main）與重播（replay）都掛
- 重播軌跡線：regional 場景建立 trail 並每幀 update
- 修 15 站 objectives 的 pico 座標（原本是賽嘉/巴西座標）
- 修 replay 的 terrainSha256 比較（5 處）與 manifest 快取（cache:no-store + ?v=timestamp）
- 快取對策：改過的 bundle 換內容雜湊檔名（jogo-comum / main / replay / abertura / mini / i18n / placar-text）
- 刪掉 site 根目錄 18 支死 bundle 與 jogo-comum-*.bak
- README 更新（站點、已完成修正、驗證狀態）

## 2026-12-16 重播修復（取消 101 → 大屯山）

- 取消站點 taipei101（站點定義、i18n、objectives、地標、__DEP、manifest、_data 內 265 檔／396 MB taipei101 bucket 全清）
- 新增站點 datunshan（大屯山）：origin 25.1757,121.5235、起飛場 25.17759,121.52231（1088 m）、landcover 都市化、fino/distant/visual/AR/day 套件、Cx 活動、__LM 三角點石碑（主峰 1105.6 m @ 25.170849,121.553576）
- 重播「這個場站的重播尚未支援」根因 1：重播頁 jogo-comum 的 Ft()/Pt() 用 `_data/8f1ddc7d1f399ac5fb4f/catalog/base.json` 把 `manifest.json` 指到 `b1554287a3b04d25e9dc`，而那份 manifest 的 `regions` 只有 19 筆（沒有 datunshan）。→ `sync-replay-bucket.mjs` 現在會同時寫 base.json 指到的那份 manifest（4 SC + 16 站 = 20）。
- 根因 2：`Ej()` 要求 `visual.physicalSHA256 === game.contact.relief.sha256`；datunshan 的 visual 是在 `fix-site-relief` 改寫 relief index 之前產生的（accepted.json 還是舊 hash）→ 用最新 accepted.json 重跑 gen-site-visual-manifest ＋ apply-site-visual，一致。
- 重播頁過濾已移除站點的飛行（launchId 不在 abertura 的 Vp 就跳過），舊 taipei101 紀錄不再出現在列表。
- 重播 bundle 加輕量診斷 `REPLAY-NOMAP`（ctx／maps ids／failures），方便下次查。
- 驗證：headless 大屯山起飛 hud=true；重播點飛行 failureHidden=true、playerHidden=false、clock 22:18:48、alt 1,238 m。

## 2026-12-16 APK + 種子包 v4

- APK：D:\GliderXC\build\dist\GliderXC-offline-debug.apk 2.49 GB（14:10），已覆蓋桌面；內含 16 站（含 datunshan）、0 個 taipei101、新 bundle（jogo-comum-Cd-_07wP / replay-LP9RpmRu / abertura-4gjVubLe / jogo-menu-uMYaKk92）
- 縮小 APK：gen-site-day-package 不再把 weather/air 連結進各站自己的 day bucket（執行時 Mt()/Pt() 已導到 dulan 共用 bucket 543a3c3d…），站點 day bucket 只留 package.json，stage 6.40 → 4.79 GB
- 種子包 v4：gliderxc-seed-2026-12.tar.gz 1,857.9 MB sha256 4714eaf8b8ad8cd7151bff40b2d4463d4f22eed9f8e4f5960cdb57ba3e933617（含 datunshan catalogs、兩份 20 站 manifest、無 taipei101）

## 2026-12-20 站點選擇器 + 巴西字樣清除

- 新增 `site/assets/site-picker.js`（由 `site/mini.html` 載入）：右上角「站點」按鈕 → 17 個選項（賽嘉 + 16 站），選了之後設定 localStorage `micro-glider.mini.rampa` 並以 `?pesquisa=<site>:<site>-rampa` 重載；飛行中（#hud 顯示）自動隱藏。原本 UI 沒有任何站點切換入口，只有 URL 參數。
- 驗證（headless）：按鈕出現、清單 17 項、點大屯山 → URL `?pesquisa=datunshan:datunshan-rampa`、開始畫面顯示大屯山、起飛 hud=true、飛行中按鈕 display:none。
- 巴西/SC 字樣清除（zh-Hant）：Agudo → 賽嘉東南峰；巴西橫越 → 賽嘉橫越；Lagoa/Canelinha/Praia Mole/Joaquina/Barra da Lagoa/Morro da Lagoa/Galera/Campo da Galera → 賽嘉東坡/賽嘉北嶺/賽嘉南岸…；Hotel Fazenda、巴西利亞時間、Pico do Gavião 一併改掉。
- 起飛場顯示名稱（abertura Fp.launches）：Lagoa da Conceição → 賽嘉東坡起飛場、Canelinha → 賽嘉北嶺起飛場、Praia Mole → 賽嘉南岸起飛場（id 不變）。
- Cx 的 place：canelinha → 賽嘉北嶺、lagoa → 賽嘉東坡、praia-mole → 賽嘉南岸。
- 重播卡片對應驗證：飛大屯山 + 都蘭山各一趟 → 列表 2 張卡，分別點擊各自播對（1,199 m / 1,240 m，failureHidden=true）。
- bundle 換名：abertura-jXT5QeR3 / jogo-menu-AUj1-XpC / zh-Hant-XDKf3Hzw / replay-O2r5nl3x。

## 2026-12-20 APK v5

- APK：D:\GliderXC\build\dist\GliderXC-offline-debug.apk 2.49 GB（02:14），桌面已覆蓋；內含 site-picker.js（mini.html 已引用）、abertura-jXT5QeR3 / jogo-menu-AUj1-XpC / zh-Hant-XDKf3Hzw / replay-O2r5nl3x、datunshan 131 檔、0 個 taipei101
- 乾淨環境重建（verify-clean.ps1 + 種子包 v4）通過：clone 1,266 檔 → restore 2,197 目錄 → build maps → fino/distant ×16 → publish → fix-site-relief → day package → ar → visual-all（16 站）→ publish → fix-visual-terrain-hash → sync-replay-bucket（__DEP 16、連結 1,983 檔）；在 8702 用 site-picker 切大屯山起飛 hud=true、0 個 4xx

## 2026-12-20 收尾（C/D/E）

- 站點按鈕：觸控區 62×44 px（原 52×30）；右上角有其他 UI（全螢幕角按鈕／dia 關閉鈕／選項關閉鈕…）時自動隱藏，起始畫面 0 重疊
- 地標：三角點石碑加高（底座 3.2×0.7×3.2、碑身 1.6×5.2×1.6、紅帽 2.0×0.5×2.0，總高約 6.4 m，帽色 0xc0392b）；用 stub scene 驗證 datunshan 3 個 mesh、hehuanshan 牌樓 3 個、賽嘉看板 2 個，位置正確
- zh-Hant 殘留字串清完（forclaz/planfait 6 條、MapBiomas 1 條）→ zh-Hant 內巴西/Agudo/法國字樣 0 筆
- bundle 換名：abertura-o7pBDO5F / jogo-comum-_YuizaTG / jogo-menu-KMJ-CtTi / replay-axxqVXMg / zh-Hant-UcaAhqU5
- APK v6：2.49 GB（02:57），桌面已覆蓋；site-picker.js 在、0 個 taipei101、datunshan 131 檔
- 乾淨重建（verify-clean.ps1）再跑一次：通過；乾淨 clone（8702）用站點選擇器切大屯山起飛 hud=true、0 個 4xx
- GitHub Release `v1.0-apk`：APK 因單檔 2 GiB 上限切成 .001（1.27 GB）＋ .002（1.22 GB）＋ JOIN-README.txt；整支 APK sha256 477ede40…9327a4

## 2026-12-20 站點按鈕位置修正（APK v7）

- 問題：原本按鈕放右上 top:10 right:10，App 開機完成後 `.sc-corner`（全螢幕鈕）出現在右上 [1207,24,53,44] → 重疊判定把站點按鈕藏起來（起始畫面按鈕消失）。改放左上 top:10 left:10 又壓到品牌 logo（ui-brand [38,40,64,41]）。
- 解法：按鈕改放右上角下方 `top:74px; right:10px`（起始畫面／地圖頁該位置都空），重疊判定框改 {l:vw-100,t:70,r:vw,b:122}；dia／選項頁仍自動隱藏。
- 驗證：起始／地圖頁按鈕可見且 0 重疊、dia／選項頁隱藏；roundtrip 賽嘉→大屯山→都蘭山→賽嘉→合歡山 全部切對、hud=true、0 log，1280×720 與 844×390 都過；小視窗 sheet 高 320、每項 46 px。
- mini.html 的 script src 加 `?v=2` 防舊快取。
- APK v7：2.49 GB（20:02），桌面已覆蓋，sha256 072c2669…bdfc0；release v1.0-apk 分段檔已更新（--clobber）。
