# Glider XC 前端資產解析（2026-12-10）

目標站：`https://gliderxc.com/mini/`（可玩版）與 `https://gliderxc.com/ja/`（首頁）
抓取方式：公開 HTTP，不需要登入。**Cloudflare 只擋首頁 HTML 的快取，`/assets/*` 全部是靜態檔，直接 GET 就給。**

## 抓下來什麼

```
D:\Work\Glider XC\
  index.html / headers.txt / ja_home.md / ja_help.md     首頁
  mini.html / mini_headers.txt                           可玩版入口（Vite SPA）
  img\                                                  首頁五張主視覺
  site\                                                 應用程式 bundle
    mini.js                                             Vite 入口（含 chunk 依賴表）
    main-*.js  jogo-comum-*.js  jogo-menu-*.js           遊戲主體（2.1 MB / 1.8 MB）
    engine-*.js  placar-text-*.js  pilot-meshy-load-*.js 引擎、記分文字、角色載入
    assets.manifest.json                                角色資產清單（見下）
    assets\                                             293 個資產，30.8 MB
```

`site\assets\` 內容：

| 類型 | 數量 | 大小 | 是什麼 |
|---|---|---|---|
| `.glb` | 37 | 27.0 MB | 角色（pilot）、安全帽、吊帶、背包 |
| `.webp` | 209 | 2.8 MB | **36 款真實傘**的 128／256 px 正面圖、場景參考照 |
| `.png` | 35 | 0.2 MB | 安全帽／吊帶的 128／256 px 縮圖 |
| `.m4a` | 8 | 0.15 MB | 鳥叫（熱氣流線索） |
| `.json` | 4 | 0.7 MB | 資產清單 |

## 人物：一個 GLB 就是一整組「人＋傘＋吊帶」

`a-piloto-leve-QR_bHnfw.glb`（2.3 MB，LOD75）與 `a-piloto-C5DifP4g.glb`（14.9 MB，母檔）結構相同：

- **21 meshes / 90 nodes / 11 materials / 1 skin / 8 animations**
- 材質名稱直接說明分工：`Vela_Intradorso`（傘下表面）、`Vela_Extradorso`（傘上表面）、`Linhas`（傘繩）、`Selete_Fivela`／`Selete_Fita`（吊帶扣／帶）、`Casulo`／`Casulo_Faixa`（豆莢）、`Mosquetao_Laranja`、`Batoque`
- 八個動作，全部是**飛行流程節點**，不是通用 locomotion：

| 動作 | 用途 |
|---|---|
| `idle_respirar` | 地面待機（呼吸） |
| `inflar_vela` | 地面充氣（起傘） |
| `correr_decolar` | 跑起飛 |
| `sentar_casulo` | 坐進豆莢 |
| `curva_termica_esq` / `curva_termica_dir` | **熱氣流左／右盤旋** |
| `frear_pousar` | 拉煞車落地 |
| `comemorar` | 落地慶祝 |

- 產生流程（`assets.manifest.json` 自己寫的）：**Meshy AI 生成 → Blender 綁定 → LOD75 匯出**。
  `provenance: .../.local/meshy-a-20261022/...`、`source.path: .../rig-a-blender-20261022/direcao/glb/lotes/L4-pousar-comemorar-20261022/a-piloto.glb`、`lod75.glb`。
- 清單裡還留著內部狀態字串 `"status": "local integration asset; director-approved for capture/validation only; not approved by Lucca"`——公開檔忘了拿掉。
- `a-piloto-maos`：只有 1 mesh／69 nodes／0 anim，是**手掌單獨模型**（握煞車／操縱用的近景）。
- `piloto-BhzNcBcX.glb`：3 mesh／28 nodes／**18 animations**，動作是 `assento-banana`、`assento-bloco`、`assento-caixote`、`assento-carenagem`、`assento-corcova`、`assento-cross-aberta`、`assento-cunha`、`assento-duplo`、`assento-escola`、`assento-jogo-cross`、`assento-passageiro`、`assento-reversivel`、`assento-torpedo`、`assento-tubo` ＋ `comemora`、`corrida`、`corrida-selete`、`parado`。
  → **一個骨架 ＋ 每個吊帶一個「坐姿」動作**，不是每個吊帶一個角色。這是他們 14 種吊帶卻只有一個人的做法。
- 安全帽：`capacete-aberto`（開放式）、`capacete-aero`、`capacete-integral`（全罩），各有 128／256 px 縮圖。
- 背包：`mochila-cross`；吊帶另有 `-pe` 變體（同款第二版）。

## 傘：3D 是「人身上的 Vela」，選單是「正面圖」

- 遊戲中：傘就是角色 GLB 裡的 `Vela` mesh，上下表面各自一個材質，`Linhas` 是傘繩。**沒有獨立傘模型**。
- 選單中：`vela-<品牌>-<型號>[-<配色>]-128/256.webp`，例如 `vela-flow-spectra-2--red-256`、`vela-gin-boomerang-13--laranja-256`、`vela-ozone-...`。
  這些是**正面平視的傘體渲染圖**（藍底、cell 縫線、翼端深色、黃色吊帶標記），固定 256×96 左右的橫幅比例，一眼可比較。
- 36 款傘、6 級別，每款有自己一條極曲線（首頁寫的），配色用後綴 `--red`／`--white`／`--laranja`／`--fire`／`--spectra`。

## 氣流與聲音：鳥叫當熱氣流指示

- 8 個 `.m4a`：`bemtevi`、`gralha`、`lapwingAlarm`、`lapwingCalm`、`merle`、`pinson`、`sabia`、`ticotico`。
  `lapwingAlarm`（緊張）／`lapwingCalm`（平靜）成對——**同一隻鳥的兩種狀態**，用來表示「熱氣流強／弱或有人在裡面」。
- bundle 裡的音訊模組名：`ar.termicas`、`ar.termicas.gain`、`ar.vento`、`cabine-vario`、`fm-vario`、`navigation-wind`、`assistente-termica-quadro`／`-desenho`／`-verdade`、`tag.vario`。
  → 三層：**環境（鳥、風）／座艙（升降儀音）／輔助（熱氣流助手）**，跟我們 V2 的三軌（主／音效與風／升降儀）幾乎同構。
- 熱氣流資料模型：`Ae.model.thermals.options`、`.model.thermals.t0`（時間起點）、`ar.termicas.gain`（音量隨熱氣流強度）。
- 地形：`bater-o-cambirela--queimado-{falso-cume,morro-agudo,morro-dos-quadros}.webp` 是**真實地點的照片參考**；`config/activities/{queimado,lagoa,canelinha,praia-mole}.json` 在 bundle 裡被引用，但伺服器**不回傳**（回 SPA 的 HTML），要另外找。

## 對我們的專案可以怎麼用

| 他們的作法 | 我們的現況 | 建議 |
|---|---|---|
| 一個 GLB 含人＋傘＋繩，8 個流程動作 | `PilotRig` ＋ `CanopyMeshBuilder` 是分開的程序化幾何 | 不必改成 GLB；但**動作清單可以直接照抄**：待機／充氣／跑起飛／坐豆莢／左盤／右盤／拉平落地／慶祝 |
| 一個骨架，每個吊帶一個 `assento-*` | 只有一種吊帶 | Q3 裝備 UI 時，用「一個角色＋N 個坐姿」而不是 N 個角色 |
| 傘是角色的一部分（`Vela_Intradorso`／`Extradorso`／`Linhas`） | 已經是同一組 mesh builder，但只有兩色 | 借他們的**材質分工**：上下表面分開、繩子獨立材質（我們已分開，只缺顏色） |
| 選單用正面平視 256 px 圖比較 36 款傘 | 還沒有選傘畫面 | 傘庫用**固定構圖的正面圖**，不要用 3D 預覽（成本低、可比較、手機友善） |
| 鳥叫成對（calm／alarm）當熱氣流線索 | V2 只有風聲＋升降儀＋五個事件音 | 加 2～3 個鳥叫 clip，`ar.termicas.gain` 的做法：音量隨柱心強度 |
| LOD75：14.9 MB → 2.3 MB | 程序化幾何，無此問題 | 若之後匯入 GLB，先做 LOD 再上手機 |
| 用 Meshy 生成 → Blender 綁定 | 無 | 這是他們人物的來源；我們若要真人比例角色，這是可複製的流程 |

**不要直接用**：他們的 `.glb`／`.webp`／`.m4a`／品牌名（Flow、Gin、Ozone、Niviuk、BGD、MacPara、Advance、Davison…）。上面的表是**做法**，素材要自己做。鳥叫若要用，找 CC0 的錄音（ADR-221 的授權規則）。

---

## 移植清單（2026-12-10，判定＝抄概念／移植／重寫／不要）

| # | 項目 | 判定 | 落地方式 | 成本 |
|---|---|---|---|---|
| 1 | 8 個流程動作（待機／充氣／跑起飛／坐豆莢／左盤／右盤／拉平／慶祝） | **移植** | 我們沒有骨架動畫，`PilotPose` 是參數（`HarnessSwayRad`／`HarnessPitchRad`）。加 `PilotPoseKind` 八值 ＋ 每個值一組 pose 參數，`PilotPoseDriver` 依 `FlowState` 選 | S |
| 2 | 一個角色＋每個吊帶一個 `assento-*` | **移植（概念）** | `PilotPose` 加 `HarnessKind` → 坐姿偏移表；一個 `PilotRig` 不動 | S（Q3 再做） |
| 3 | 傘的三材質分工（上表面／下表面／線） | **移植** | `CanopyMeshBuilder.BuildCanopy` 目前只有 `inflatedColor`／`collapsedColor`；加 `CanopyLivery { Upper, Lower, Line, Accent }`，線色不再寫死 `taut/slack` | S |
| 4 | 傘庫正面平視圖（36 款 128/256） | **重寫** | 我們沒有選傘 UI。用正交相機對 `CanopyMeshBuilder` 出圖（固定構圖、去背）比手繪便宜，也是 Q3 的素材管線 | M（Q3） |
| 5 | 鳥叫當熱氣流線索（`calm`／`alarm` 成對） | **移植** | `FlightAudio` 加第四層 bird loop（音量 ∝ 柱心 `ThermalLiftMps`），`FlightAudioEventMap` 加「進柱心／離開」；素材找 CC0 | S |
| 6 | 熱氣流助手（`assistente-termica`） | **已經有** | 我們是 HUD thermal assist（A），只缺實機驗（adb 無法盤旋） | — |
| 7 | 三層音訊（環境／座艙／輔助） | **已經有** | V2 三軌（主／音效與風／升降儀），只缺環境層（鳥） | — |
| 8 | LOD75、Meshy → Blender → GLB | **不要** | 我們是程序化幾何；只有換成 GLB 角色時才需要這條流程 | — |
| 9 | 真實地點照片、品牌名、36 款極曲線 | **不要** | 他們的內容；多傘（Q1）用自己的表 | — |
| 10 | 低多邊形地形＋色塊雜訊＋霧收邊 | **抄概念** | 我們的地形已經是程序化；可借「色塊雜訊」的著色想法，不改幾何 | XS |

**順序建議**：#3 → #1 → #5（都落在已完成的切片上，各半天到一天）→ #4／#2 等 Q3。
