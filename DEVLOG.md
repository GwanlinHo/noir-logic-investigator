# 開發紀錄 DEVLOG - 世紀末邏輯偵探

規則：每完成一個工作單元附加一筆。格式：時間 / Sprint / 代理 / 完成內容 / 測試結果 / 已知問題 / 下一步。
中斷續作：讀本檔最後一筆 + `git log --oneline` 還原進度。計畫書見 GAME_PLAN_V2.md。

---

## 2026-07-08 Sprint 0 / 主控 (fable)

* 完成：計畫書 v2 定稿（含 2.3 主角吉祥物、第 9 章多代理流程）；環境盤點。
* 環境：Node v22.17.0、npm 10.9.2、git 2.30.2、無 gh CLI（push 走 https 憑證儲存、帳號 GwanlinHo、建 repo 用 API）、arm64、RAM 3.5G、系統 chromium-browser + DISPLAY=:0 可用、puppeteer-core 見 /home/pi/WorkDir/browser-tool。
* 決策：E2E 用 puppeteer-core + 系統 chromium（不裝 Playwright，省 RAM 與磁碟）；代理並行上限 2。
* 下一步：git init、Sprint 1 交 dev-scaffold (sonnet) 建骨架；主控同步繪製主角 SVG 草稿。

---

## 2026-07-08 Sprint 1 / dev-scaffold (sonnet)

* 完成：手動建立 Vite + Vue 3 + Pinia + Tailwind v4 專案骨架（package.json / vite.config.js / index.html / src/main.js / src/style.css / src/App.vue / .gitignore）；vite.config.js 設定 `base: '/noir-logic-investigator/'` 並掛 vite-plugin-pwa（registerType 'autoUpdate'、globPatterns 涵蓋 js,css,html,ico,png,svg,json、不設 runtimeCaching，依第 6.1 節）；manifest 依 2.1、6.1 節填入色票與名稱；src/style.css 以 `@theme` 定義全部 noir 色票變數與 story/interface 字體堆疊（僅系統字體，無外部網路字體）；App.vue 為 noir 風占位首頁（標題、副標、`#mascot-slot` 空容器、開始調查按鈕，皆用 noir-* tailwind class，無互動邏輯）；public/favicon.svg 手刻放大鏡向量圖（圓 + 斜柄，#C2A678 於 #1E2221 底）；以系統 chromium-browser headless screenshot（`--window-size` 分別 192x192 / 512x512）將 favicon.svg 轉出 pwa-192x192.png 與 pwa-512x512.png，未使用任何網路服務。
* Build 結果：`npm install` 成功安裝 409 個套件（vue 3.5.39、pinia 3.0.4、vite 8.1.3、@vitejs/plugin-vue 6.0.7、tailwindcss 4.3.2、@tailwindcss/vite 4.3.2、vite-plugin-pwa 1.3.0、vitest 4.1.10），0 個安全性弱點；`npm run build` 成功，`dist/` 內確認出現 `sw.js`、`workbox-*.js`、`manifest.webmanifest`；grep 確認 `dist/index.html` 內 JS/CSS/favicon/manifest/registerSW 資源路徑皆帶 `/noir-logic-investigator/` 前綴；manifest.webmanifest 內容核對 name/short_name/description/theme_color/background_color/display/orientation/icons 皆正確、`scope` 與 `start_url` 也正確帶入子路徑。
* 已知問題：manifest.webmanifest 的 `lang` 欄位為 vite-plugin-pwa 預設值 `en`（任務規格未要求調整，暫留待主控確認是否需改 `zh-Hant`）；`npm run test`（vitest run）尚未建立任何測試檔案，本次未執行，留待 Sprint 2 起隨題庫工具鏈與各單元一併補上；主角 SVG 仍為佔位放大鏡圖形，尚未替換為主控定稿的偵探小女生角色。
* 下一步：主控確認占位首頁與圖示於瀏覽器/手機實機顯示效果，並產出主角主視覺 SVG 定稿；待角色定稿後由 dev-ui 或主控替換 favicon.svg 與 192/512 圖示、填入 `#mascot-slot`；Sprint 2 由 dev-core (opus) 建立 solver / generate / validate-stages 工具鏈與初版題庫。

---

## 2026-07-08 Sprint 1 驗證 / test-e2e (sonnet)

* 測試方式：`npm run preview -- --port 4173 --strictPort` 背景執行；以 puppeteer-core（取自 /home/pi/WorkDir/browser-tool/node_modules，本 repo 未安裝）+ 系統 chromium-browser（headless: false、--no-sandbox、DISPLAY=:0）驅動，測試腳本新增於 `tests/e2e/sprint1-smoke.mjs`。
* 驗證結果（共 10 項，全數通過）：
  - [O] a 開啟 http://localhost:4173/noir-logic-investigator/ 並等待網路閒置
  - [O] b-title 頁面 title 為「世紀末邏輯偵探」
  - [O] b-heading 頁面文字含「世紀末邏輯偵探」
  - [O] b-cta 頁面文字含「開始調查」
  - [O] c `#mascot-slot svg` 存在，boundingBox 寬 192px、高 210.3px（皆 > 100px）
  - [O] d body 背景色計算值為 `rgb(30, 34, 33)`
  - [O] e Service Worker 15 秒內取得 active worker，scope = `http://localhost:4173/noir-logic-investigator/`
  - [O] f-mobile 手機視口 (390x844) 全頁截圖成功
  - [O] f-desktop 桌面視口 (1280x800) 全頁截圖成功
  - [O] g 主控台 console error / pageerror（排除 favicon 相關）為 0 筆
* 截圖檔（未納入 repo，存於 scratchpad）：`/tmp/claude-1000/-home-pi-WorkDir/bdc864d7-c992-416e-a581-b8b3841876d4/scratchpad/e2e/sprint1-home.png`、`sprint1-home-desktop.png`；肉眼檢視兩張截圖，標題、副標、主角 SVG（偵探小女生舉放大鏡）、開始調查按鈕皆正確置中顯示，noir 深色主題無破版。
* 已發現缺陷：無。功能性缺陷 0 筆。
* 文件落差（非程式缺陷，僅記錄供主控留意）：上一則 Sprint 1 紀錄之「已知問題」列出「主角 SVG 仍為佔位放大鏡圖形」與「manifest lang 為預設 en」，但實測當下 `src/components/MascotMain.vue` 已是完整偵探小女生定稿圖（含眨眼/放大鏡輕晃動畫），`vite.config.js` 之 `manifest.lang` 也已是 `zh-Hant`。研判兩項已由後續提交修正，但 DEVLOG 未同步更新說明，建議下次異動時補記，避免時間軸誤導。
* 收尾：測試結束已呼叫 `browser.close()`；`pkill -f "vite preview"` 確認程序終止、port 4173 已釋放、無殘留 puppeteer chromium 程序。
* 下一步：主控可視為 Sprint 1 骨架與 PWA 管線驗證通過，Sprint 2 交 dev-core (opus) 建立 solver / generate / validate-stages 工具鏈與初版題庫時，建議一併補上 `npm run test`（vitest）單元測試；未來新增互動流程（點擊「開始調查」後的畫面切換）後，應擴充本 e2e 腳本涵蓋該流程。

（主控補記：test-e2e 提到的兩點文件落差——主角 SVG 與 manifest lang——確為主控在 dev-scaffold 回報後、commit 7a094e7 中完成的整合，時間軸無異常。）

---

## 2026-07-08 Sprint 1 角色修訂 / 主控 (fable)

* 完成：依使用者回饋將主角改為瘦身版（窄版風衣、手臂 24 改 19、臉水平縮 0.93）並新增短披肩（Inverness 風、同布料、前襟金釦）。四種姿勢（主視覺、指向講解、歪頭困惑、舉帽歡呼）與 src/components/MascotMain.vue 同步更新，npm run build 通過。角色規格已補記於 GAME_PLAN_V2.md 2.3 節。
* 下一步：等 dev-core (opus) 完成 Sprint 2 題庫工具鏈後續作 Sprint 3。

---

## 2026-07-08 Sprint 1 角色二次修訂 / 主控 (fable)

* 完成：依使用者提供的橋本環奈偵探扮相參考照改版角色：呢料（tweed）獵鹿帽與外套（SVG pattern 斜紋）、白襯衫加領結、呢料短褲、長筒綁帶靴、長直髮側束；短披肩保留並改為前開式呢料（露出領結）。四姿勢 + MascotMain.vue + favicon/PWA 圖示同步更新，build 通過。
* Debug：dev-core (opus) 於 Sprint 2 中途因 API 內容過濾誤判終止（solver/generate/wordbanks 已完成、validate-stages 與題庫未產出），已以 SendMessage 從斷點復工。
* 下一步：dev-core 完成後由主控審文案品質，接著 Sprint 3。

---

## 2026-07-08 Sprint 2 / dev-core (opus)

* 完成：題庫工具鏈與初版題庫。中途曾因 API 錯誤中斷一次，續作時盤點 solver / generate / wordbanks 已完成且通過測試，接續補上 validate-stages 與題庫產出。
  * `tools/solver.mjs`：約束傳播 + 回溯求解器。線索型別三種：link（同一人）、neg（非同一人）、before（有序類別 times 上早 k 格，k 可為 null 表任意早）。傳播規則：(1) 雙射行列互斥（某人只剩單值則他人排除該值；某值只剩單人則該人排除他值）；(2) link/neg 的錨定與交叉剪枝（交叉時取兩側可能擁有者交集/唯一者排除）；(3) before 的界限收縮（擁有者所有可能時間均不合法則剔除其擁有身分；擁有者唯一時收縮其時間列）。傳播到固定點後若未唯一，改以 MRV 回溯計數（數到 2 即停），完整指派再過一次全線索最終驗證。輸出 { solutions, solvedByPropagationOnly, propagationRounds }。全程決定性，無 Math.random。
  * `tools/wordbanks.mjs`：四組繁中主題詞庫（午夜快車、濱海郵輪、古堡宅邸、歌劇院），各主題 persons/times/locations/items 各 6 詞、案件描述 2 條、link/neg/before（錨定與交叉、任意早與指定格數）模板各 2-3 條，偵探小說語氣。人物走「姓+身分」風格且各主題不重複。線索文字一律由 cond + 模板機械生成（renderClue），文字與邏輯不脫鉤。
  * `tools/generate.mjs`：mulberry32 種子化 PRNG；流程為選主題與元素（times 取子集後保持原時序）-> 隨機解答 -> 候選線索池（easy 僅人物錨定 link/neg；medium 加人-人 before；hard 混洗跨維度 link/neg/before 置頂、錨定線索僅作補強）-> 貪婪組建 + 由後往前削減至最小充分集 -> solver 驗證 solutions==1 且難度規則（easy/medium 必須 propagation-only）-> 不合格自動換衍生種子重試（上限 500 次）。輸出完整 stage 欄位含 answers_b64、hints（起手線索 / 關鍵交叉 / 幾乎明示一個 O 三段式）、generator_seed、solver_report。同種子輸出經 diff 驗證完全一致。
  * `tools/validate-stages.mjs`：npm install zod（僅此一件，zod 4.4.3，0 弱點）。zod schema（stage/file/index 三層、cond 用 discriminatedUnion）+ answers_b64 解碼與雙射檢查 + solver 重跑（唯一解、propOnly 難度規則、solver_report 一致、answers 與線索唯一解吻合）+ 文字非空與簡體字黑名單 + stage_id 全域唯一與難度區間。失敗結束碼 1，輸出逐檔統計表。
  * 題庫：`public/data/` 下 index.json（三難度 category + tutorial 欄位）、tutorial.json（1 關手工設計 K=2 N=3、3 條線索）、easy.json（10 關，#11-20）、medium.json（3 關，#41-43）、hard.json（2 關，#71-72）。
* 測試結果：validate-stages 全綠（16 關、0 錯誤、exit 0）；壞檔注入測試（單線索多解關）正確以 exit 1 擋下並回報 5 項錯誤；同種子重產出 byte-level 一致；solver 以手工小案例（唯一解 / 兩解 / before 鏈）抽驗正確。
* Debug：validate-stages 初版簡體字黑名單誤收大量繁簡通用字（查、房、明、理、品等）導致 75 項誤報；根因是照語彙抄錄而非按「字形僅存於簡體」的原則篩選；重寫為嚴謹清單後全綠。此教訓：繁簡檢查必須以字形集合差異為準，不可用整句轉換對照。
* 已知限制：(1) hard 目前 2 關中僅 1 關需假設法（propOnly=false），另 1 關傳播即可解，規格允許但難度體感可能偏易，Sprint 6 擴充時可加「必須 propOnly==false」的 hard 篩選開關；(2) before 傳播對「擁有者未唯一」情境僅做保守剪枝，邏輯正確（sound）但不完備，部分題目因此落入回溯而被 easy/medium 重試機制自然排除，不影響正確性；(3) 簡體字黑名單為抽樣清單，非窮舉，之後可換 OpenCC 字表；(4) hints 第三條直接明示一格答案，是否對 12 歲太快洩底待實測回饋；(5) 線索文字為模板機械生成，同型別重複感仍在，待主控（fable）潤飾層介入（潤飾後仍以 cond 為準過 CI）。
* 下一步：Sprint 3 由 dev-scaffold/dev-ui 接資料層與 Pinia store；CI workflow 掛上 `node tools/validate-stages.mjs`；主控抽玩 3 關驗文字品質（DoD）；Sprint 6 擴充題庫至 20/20/15 關。

---

## 2026-07-08 Sprint 3 / dev-data (sonnet)

* 完成：前端資料層與進度儲存，並補上最小可用的畫面導覽骨架。
  * `src/stores/catalog.js`：題庫 Pinia store。`loadIndex()` 讀 `index.json`、`loadStages(difficulty)` 依 index 的 `file_source` 讀對應難度檔（讀出後只快取 `stages` 陣列，呼叫端不必再處理 `{ difficulty, stages }` 外層結構）、`getStage(stageId)` 於已載入難度中查找、另加 `ensureStage(stageId)` 供只有 stage_id、不知道難度的畫面（StageView）依序嘗試載入各難度直到找到。所有路徑一律用 `import.meta.env.BASE_URL` 拼接（`${BASE}data/xxx.json`），未寫死 `/data/`。載入失敗（HTTP 非 2xx 或 fetch 例外）寫入 `indexError` / `stagesError[difficulty]` 可讀錯誤訊息，不外拋到畫面外。另輸出 `decodeAnswers(stage)`：先 `atob` 轉位元組陣列，再用 `TextDecoder('utf-8')` 解碼，僅在驗證時呼叫；煙測腳本另做「直接 atob 當字串」的對照組，證實不經 TextDecoder 中文會變亂碼，兩者行為差異已用實際 `tutorial.json` 的 `answers_b64` 驗證過。
  * `src/stores/progress.js`：Pinia setup store + localStorage 持久化，key `noir_progress_v1`。schema 依 6.2 節並依任務指示調整：`{ schema_version, partner_name, tutorial_done, unlocked: {easy,medium,hard}（各難度已解鎖關卡「序數」）, stage_states: { [stage_id]: {userMarks, elapsed, hints_used, wrong_submits, cleared} }, cards: [], streak: {last_clear_date, days} }`。載入時 `JSON.parse` 失敗或 `schema_version` 缺失／不符，一律視為壞檔：原文字串先備份到 `noir_progress_backup`，再回退預設值；讀寫皆包 try/catch，localStorage 不可用（隱私模式等）時安靜降級，不外洩例外。用 `watch(state, ..., {deep:true})` 監看整個進度物件，任何 mutation 後 debounce 300ms 才 `JSON.stringify` 寫回，避免每次點格子都寫硬碟。提供 `markStageCleared(stageId, difficulty, stats)`（寫入 cleared、依難度推進 `unlocked` 序數且只前進不後退、更新連續破案天數 streak）、`saveStageState(stageId, state)`（矩陣元件之後逐步存檔用）、`resetAll()`。
  * `src/stores/ui.js`：hash 導覽 store（不裝 vue-router）。格式 `#/`、`#/select/easy`、`#/stage/12`。`initFromHash()` 於 App 掛載時呼叫一次解析目前 hash 並掛上 `hashchange` 監聽；`goHome()` / `goSelect(difficulty)` / `goStage(stageId)` 同時寫 `window.location.hash` 與同步呼叫內部套用函式（不完全依賴 hashchange 事件時序，避免 hash 未變時卡住）。
  * `src/views/HomeView.vue`：Sprint 1 占位首頁內容搬移於此（標題、副標、MascotMain、開始調查按鈕），按鈕導向 `#/select/easy`；`tutorial_done` 為 false 時額外顯示「新手教學：偵探入門」入口，導向教學關（stage_id 全域唯一為 1）。
  * `src/views/StageSelectView.vue`：noir 風格，三個難度分頁（easy/medium/hard，名稱取自 index.json 的 `categories[].name`）+ 該難度關卡卡片清單，顯示卷宗編號（stage_id）、已過關 `[O] 已結案`、鎖定狀態（`[ 未解鎖 ]`，只能玩到 `unlocked+1`，超出者按鈕 disabled 且點擊不動作）。
  * `src/views/StageView.vue`：關卡佔位畫面，依 `ui.currentStageId` 呼叫 `catalog.ensureStage()`，顯示「案件卷宗載入中」→ 該關 title / description / clues 文字；找不到關卡時顯示 not-found 文案而非白畫面；矩陣元件留給 Sprint 4。
  * `src/App.vue`：改為依 `ui.currentView` 切換 HomeView / StageSelectView / StageView，掛載時呼叫 `ui.initFromHash()`；未動 `MascotMain.vue`。
* 設計決策：
  * hash 導覽而非 vue-router：沿用計畫書 1.1 節理由（GitHub Pages 子路徑下 history 路由會 404），且省一個套件依賴。
  * progress store 用 setup-style（`reactive` + `toRefs` + `watch`）而非 options-style：debounce 邏輯需要 `watch(..., {deep:true})`，setup 寫法較直觀；catalog 與 ui 仍用 options-style（單純 async actions／同步狀態機，不需要 watch）。
  * 壞檔備援：只信任 `schema_version === 1`，不符一律視為壞檔並保留原文備份，理由同計畫書 6.2 節「不讓小孩的進度無聲消失」。
  * `unlocked` 用「序數」而非 `stage_id`：因為各難度 `stage_id` 並非連續（easy 11-20、medium 41-43、hard 71-72），用陣列內順位（index+1）判斷鎖定狀態較穩定，不受題庫擴充時 stage_id 分配方式影響。
* Build 結果：`npm run build` 通過（`vite build` 成功，PWA precache 15 entries / 223.83 KiB）；`npm run preview -- --port 4174` 後 `curl` 首頁與 `data/index.json`、`data/easy.json` 均 200；`npm run test`（vitest）既有 3 個檔案 35 個測試全數通過，無回歸（本次未新增 vitest 檔案，tests/unit/ 由另一測試代理負責）。另以系統 chromium + puppeteer-core（沿用 Sprint 1 驗證方式，`--no-sandbox` + `executablePath: /usr/bin/chromium-browser`）跑一支暫用煙測腳本（僅存於 scratchpad，未進 repo），涵蓋：首頁文案與新手教學入口、開始調查→難度選擇 hash 正確、分頁切換（easy/medium）、關卡卡片渲染與 stage_id 顯示、點卡片進關卡畫面且 title/description/clues 正確顯示、瀏覽器上一頁還原到難度選擇、不存在 stage_id 顯示 not-found 而非白畫面、重新整理後仍由 hash 還原到同一關卡、全程 console error/pageerror 為 0；另以 Node 直接執行 progress.js 壞檔備援邏輯與 catalog.js 的 `decodeAnswers` 邏輯（皆與正式程式碼演算法等價）驗證中文正確解碼與壞檔備份行為，全數通過。測試後已 `pkill -f "vite preview"` 並確認 port 4174 釋放，無殘留 chromium 程序。
* 已知問題：
  * `saveStageState` / `markStageCleared` 尚無畫面呼叫（矩陣元件未做），目前僅有 store 層邏輯與煙測驗證，缺乏「使用者實際點格子→存檔→重整仍在」的端到端流程，需等 Sprint 4 矩陣元件接上後再補一輪 E2E。
  * `markStageCleared` 的 `unlocked` 遞增預設「循序破關」（`stageOrdinal ?? unlocked+1`），若之後開放跳關重玩非下一關會需要呼叫端明確傳入 `stageOrdinal`，目前無畫面會誤用，但介面上未強制。
  * `StageSelectView` 的 `isCleared` 判斷依賴 `stage_states[stage_id].cleared`，`stage_id` 在 store 內用字串 key（`String(stageId)`）儲存，元件內用數字 `stage.stage_id` 讀 `progress.stage_states?.[String(stage.stage_id)]`，兩處字串轉換需保持一致，未來新增存取點時要留意型別。
  * `ui.js` 的 `goSelect` / `goStage` 在 hash 值與目前相同時（例如已在 `#/stage/11` 又呼叫 `goStage(11)`）不會觸發瀏覽器 `hashchange`，但因為有同步呼叫 `_applyHash`，畫面狀態仍會被套用一次（等於 no-op），行為正確但屬於刻意繞過瀏覽器事件時序的設計，日後除錯導覽問題時需留意這點。
* 下一步：Sprint 4 由對應代理接手動態子矩陣渲染（anchored/full 雙模式）、三態點擊、雙層標記推導（`userMarks`/`derivedMarks`）、hard 分頁佈局、教學關互動腳本與搭檔命名流程（寫入 `progress.partner_name`），並把 `StageView.vue` 目前的佔位卡片換成真正的矩陣與提交流程；建議屆時同步補一支涵蓋「作答→存檔→重整仍在→過關領卡」的 E2E。

---

## 2026-07-08 Sprint 2 測試 / test-unit (sonnet)

* 完成：依 GAME_PLAN_V2.md 第 3、4、7 章規格，為題庫工具鏈補上 Vitest 單元測試，新增於 `tests/unit/`（未動 `tools/`、`src/`、`public/` 任何產品碼）：
  * `tests/unit/solver.test.mjs`（12 例）：K=3 N=3 手工唯一解案例（link 錨定，並以「釘入正確答案仍一致、釘入錯誤答案變矛盾」的手法間接驗證答案正確性，因 `solve()` 本身不回傳完整指派）；線索不足的多解案例（`solutions >= 2`，含完全無線索的極端案例）；矛盾線索的無解案例（同人被 link 釘兩值、link 與 neg 直接互斥）；含 before 線索的排序推理（任意早於鏈、指定間隔 steps、順序環矛盾）；`solvedByPropagationOnly` 旗標的傳播可解案例（純錨定 link）與需回溯案例（後者取自已通過 `validate-stages` 驗證的真實題庫 `public/data/hard.json` #71 固定線索組合，因手動構造「保證卡住傳播規則但仍唯一解」的案例風險高——solver 的雙射行列互斥＋link/neg 錨定交叉＋before 界限收縮已相當完整，容易被意外解開——故改用已知真實需要假設法的關卡線索組合，仍為可重現的具體案例）。
  * `tests/unit/generate.test.mjs`（18 例）：同種子兩次 `generateBatch()` 呼叫輸出經 `toEqual` 完全一致（決定性），並反向驗證不同種子輸出有差異（避免測試退化）；`answers_b64` 解碼後為合法雙射（persons 為 headers.persons 排列、各非 persons 類別值不重複且落在 headers 內）；clues 數量落在 `[2, K*N*(N-1)]` 寬鬆範圍；`grid_mode`／K／N 與難度對應（easy anchored K=3 N=3、medium anchored K=4 N=4、hard full K=4 N=4，對 easy/medium/hard 各以 `describe.each` 覆蓋）；每關 clues 重跑 solver 皆 `solutions==1` 且與生成時存入的 `solver_report` 一致；easy／medium 各自額外抽 3 關驗證 `solvedByPropagationOnly==true`；stage_id 依難度 baseId 遞增且無重複。
  * `tests/unit/data.test.mjs`（5 例）：因 `tools/validate-stages.mjs` 被 import 時會立即執行 `main()` 且失敗時呼叫 `process.exit(1)`（無 `import.meta.url` 保護），故不直接 import，改以 `execFileSync` 子程序執行、檢查 exit code 與輸出文字，驗證全題庫 schema＋solver 重跑＋難度規則全部通過；獨立在 JS 內交叉驗證 `index.json` 的 `file_source` 引用皆存在、`categories` 涵蓋 easy/medium/hard；全題庫 `stage_id` 跨檔案唯一性直接掃描確認；線索文字簡體字抽驗（獨立小型黑名單，與 `validate-stages.mjs` 的完整清單同精神但分開維護，作交叉驗證用）。
* 測試結果：`npm test`（`vitest run`）3 個測試檔、35 例，全數通過（Duration 約 2.3 秒）。
* 發現的缺陷：無。solver / generate / validate-stages / 現有題庫（tutorial/easy/medium/hard/index）皆行為正確，未發現邏輯錯誤或資料缺陷。
* 對工具鏈介面的觀察（供後續開發參考，非缺陷）：
  1. `solve(setup, conds)` 只回傳 `{ solutions, solvedByPropagationOnly, propagationRounds }`，不回傳完整指派（assign），若前端或其他工具需要「求解後的答案」需另外用「釘答案再解一次驗證一致」的間接手法（`validate-stages.mjs` 本身也是這樣做的），測試沿用相同手法。
  2. `tools/validate-stages.mjs` 檔尾無 `if (import.meta.url === ...)` 保護、結尾直接呼叫 `main()`，此檔只能當 CLI 腳本執行、不能被安全地 import 成模組（import 時會立即跑驗證並可能 `process.exit`）；若未來想把 zod schema 或簡體字黑名單抽出重用（例如給前端或其他測試共用），建議拆成「純函式/schema 匯出」與「CLI 進入點」兩部分。
  3. `generateBatch()` 對外沒有暴露「單次呼叫最多重試 500 次」的可觀察介面，測試用小 `count`（2~4 關）加小規模 `describe.each` 保持整體套件在數秒內跑完；未觀察到任何一關需要接近重試上限。
* 下一步建議：CI workflow（`.github/workflows/`）掛上 `npm test` 與 `node tools/validate-stages.mjs` 兩步（GAME_PLAN_V2.md 7.2 節的 `lint -> vitest -> validate-stages -> playwright -> vite build -> deploy-pages`）；若後續 dev-core 擴充題庫或新增跨維度線索型別，建議同步在 `solver.test.mjs` 補對應的手工案例；`tests/unit/data.test.mjs` 的簡體字抽驗清單若要擴充涵蓋率，建議直接匯出 `validate-stages.mjs` 內的 `SIMPLIFIED_CHARS`（需先做上述第 2 點的模組拆分）以避免兩份清單漂移不一致。

---

## 2026-07-08 Sprint 4 / dev-ui (sonnet)

* 完成：核心矩陣 UI、智慧輔助雙層標記、手機分頁佈局、互動教學關與搭檔命名流程，`StageView.vue` 由 Sprint 3 佔位卡片換成正式版。新增／修改檔案：
  * `src/composables/useMatrix.js`（新增）：純函式 + 組合式函式分離。`buildSubgrids(matrixSetup, gridMode)` 依 3.1 節規則計算子矩陣清單——anchored 模式 persons 固定為列、其餘每類各一個子矩陣（K-1 個）；full 模式所有兩兩配對（C(K,2) 個）排成經典階梯，`rowBand=i`、`colIndex=j-1`（i<j 為 categories 索引），對應 MatrixBoard 桌機版 CSS Grid 的 `grid-row`/`grid-column`。`computeDerivedMarks(subgrids, userMarks)` 為純函式，只在「同一子矩陣」內做同行同列推導（不跨矩陣，跨矩陣一致性留給 Sprint 5 驗證引擎），任一格 userMarks===2 時同列同行其餘空白格推導為 1；`displayValueOf` 顯示值 userMarks 優先於 derivedMarks；`isSubgridComplete` 為純結構檢查（每行每列恰一 O，不比對答案）供教學關判斷完成度。`useMatrix(stageRef, options)` 接 Vue ref 與 progress store，管理 `userMarks`/`derivedMarks` 反應式物件、`cycle(key)`（0→1→2→0，只操作 userMarks，之後整組重算 derivedMarks）、`resetMarks()`、`elapsed` 計時（`startTimer`/`pauseTimer`，pauseTimer 時才 persist 一次，避免每秒寫 localStorage）、`loadFromProgress()`（watch stageId 載回已存的 userMarks/elapsed）。`cellKey`/`parseCellKey`/`categoryShortLabel`/`categoryLabel` 一併匯出供元件與教學腳本使用。純函式部分不依賴 Vue/Pinia，供獨立單元測試。
  * `src/components/LogicGrid.vue`（新增）：單一子矩陣渲染，CSS Grid（`grid-template-columns: repeat(N+1, minmax(48px,1fr))`）確保格子與表頭最小 48x48px 觸控區。O 用 SVG 圓（`stroke-noir-accent`，粗 4px），X 用 SVG 交叉線（`stroke-noir-muted`），derived 的 X 額外套 `opacity-40` 區分「系統推導」與「玩家親手點」。點擊回饋用 Tailwind `active:scale-90 active:brightness-125 transition-all duration-150`（`motion-reduce:transition-none` 尊重 prefers-reduced-motion，不用 JS 計時器實作，`:active` 偽類天然對應短暫按壓）。`highlightKey` prop 供教學關指定唯一可互動格（傳空字串使整個子矩陣遮暗且不可點，用於腳本前段步驟）。
  * `src/components/MatrixBoard.vue`（新增）：組合多個 LogicGrid。桌機（`md:` 以上）anchored 用 `flex flex-wrap` 橫排，full 用 CSS Grid 依 `rowBand`/`colIndex` 排成階梯（persons 列在左上，之後每列向右遞延一格，與 3.1 節「經典階梯」描述一致）。手機（`md:hidden`）一次顯示一個子矩陣＋上方分頁籤（可橫向捲動）＋左右按鈕切換（採規格允許的「簡單按鈕切換」，非 scroll-snap 手勢）。
  * `src/views/StageView.vue`（改寫為正式版）：案件標題／描述（`font-story`）、可折疊線索清單（每條前有編號、預設展開）、MatrixBoard 主體、「提交推論」（發出 `window.dispatchEvent(new CustomEvent('noir:submit-inference', ...))` 並顯示 3.2 秒 toast「驗證引擎即將上線……」，Sprint 5 才接真正驗證）、「清空重推」（自訂確認卡片，非瀏覽器原生 confirm，取消/確認皆測試過）、「返回事務所」／「返回卷宗架」。計時：`document.visibilitychange` 呼叫 `matrix.pauseTimer()`/`startTimer()`，畫面右上角顯示 `mm:ss` 偵辦時間。
  * `src/views/TutorialView.vue`（新增）：教學關（stage_id 固定為 1）互動導覽，步驟腳本寫成 `steps` computed 陣列（`id`/`mascot`/`highlight`/`text`/`condition`/`waitingHint`/`isFinal`），共 7 步：歡迎詞（MascotMain）→讀第一條線索（MascotPoint，矩陣全遮暗）→高亮點格引導點 O（`highlightKey` 動態由第一條 `link` 線索的 cond 算出，不寫死文字）→解說自動補 X→讀剩餘線索→引導完成剩餘推理（`isSubgridComplete` 判斷完成，非答案比對）→結案（MascotCheer，稱呼搭檔名字，按「返回事務所」呼叫 `progress.markStageCleared(1, 'tutorial', {elapsed})` 後 `ui.goHome()`）。若 `progress.tutorial_done` 已為 true，改走「重玩模式」：矩陣全解鎖、不跑腳本，供玩家自由練習。每次非重玩模式進入時會 `matrix.resetMarks()` 確保腳本假設的乾淨起手狀態成立。
  * `src/App.vue`：新增 `isTutorialStage` 判斷（`currentView==='stage' && currentStageId===1`），路由至 TutorialView，其餘關卡走 StageView，未動其餘既有邏輯。
  * `src/views/HomeView.vue`：新增首次啟動命名卡片（`progress.partner_name===null` 時全螢幕置中覆蓋，輸入框＋「確認命名」／「跳過，使用預設名『小偵探』」），確認後寫入 `progress.setPartnerName()`；並將既有歡迎文案由「歡迎回來，搭檔 {名字}」微調為「你的搭檔『{名字}』已經在事務所等你」，對齊計畫書 2.3 節「以『你的搭檔 <名字>』稱呼她」的措辭（搭檔＝主角本人，不是玩家）。未動 `#mascot-slot`／`MascotMain` 本身。
* 設計決策：
  1. 雙層標記推導刻意只在「同一子矩陣」內生效（不做跨矩陣傳遞），理由：計畫書 2.2.3 節原文即為「同子網格同行同列」，跨矩陣一致性明確歸屬 3.3 節驗證引擎（Sprint 5），這一層若越界去猜跨矩陣推論，容易和之後驗證引擎的邏輯打架、也會讓這層「純邏輯」失去可獨立測試的乾淨邊界。
  2. `useMatrix` 拆成「純函式（可脫離 Vue/Pinia 單元測試）＋組合式函式（接反應式狀態與 store）」兩層，讓 test-unit 代理之後補測試時，`buildSubgrids`/`computeDerivedMarks`/`isSubgridComplete` 等核心邏輯可以直接丟純資料驗證，不必掛 Vue 測試環境。
  3. 教學關的「完成判定」用結構性檢查（`isSubgridComplete`：每行每列恰一 O）而非答案比對，因為答案比對驗證引擎屬於 Sprint 5 範疇；教學關本身矩陣簡單（K=2,N=3），結構完整就等於唯一解，不會有「結構對但答案錯」的落差。
  4. 提交推論的「發出事件」選擇 `window.dispatchEvent(CustomEvent)` 而非 Pinia action 或 emit，因為 Sprint 5 的驗證引擎歸屬未定（可能是獨立 composable 也可能是 store action），用 DOM 事件先解耦，Sprint 5 接手時直接加一個 listener 即可、不需要改 StageView 呼叫端。
  5. 清空重推與命名流程都用自訂卡片而非瀏覽器原生 `confirm()`/`prompt()`，維持 noir 視覺風格一致；兩者皆用同一種「fixed inset-0 + 半透明 abyss 背景」樣式語彙。
* 自測結果（puppeteer-core + 系統 chromium-browser headless、`--no-sandbox`、viewport 390x844，腳本存於 scratchpad 未進 repo）：`npm run build` 通過（16 entries / 273.86 KiB precache）；`npm test` 既有 3 檔 35 例全綠、無回歸。自測腳本涵蓋 23 項檢查，全數通過：首次進入命名卡片與命名存檔、教學關全七步驟走完（含動態高亮格、O 自動補 X 說明、剩餘推理完成判定、結案返回首頁後 `tutorial_done` 生效不再顯示入口）、easy #11 手機分頁籤（人 x 地／人 x 物）切換渲染正確、格子作答後 reload 頁面 userMarks 不丟、提交推論 toast 正確顯示、清空重推「取消」保留標記／「確認」清空標記皆正確、hard #71 桌機視口渲染 6 個子矩陣階梯佈局、全程 console error 為 0。另以桌面 1280 寬與手機 390 寬分別截圖肉眼核對 easy/hard/教學/命名卡片版面，皆無破版（hard 完整階梯桌機版持人列固定左上、後續列依序右移，符合 3.1 節「經典階梯」描述）。
* 除錯記錄：自測腳本第一版有兩個測試腳本本身的 bug（非產品缺陷）：(1) 用 `textContent.includes('返回事務所')` 找教學步驟的「繼續／返回事務所」按鈕，誤中畫面頂部導覽列的「[ 返回事務所 ]」按鈕（方括號版，但 includes 仍會命中子字串），改用 `trim()` 後精確相等比對修正；(2) 桌機／手機兩種版面（`hidden md:block` / `md:hidden`）同時存在於 DOM，用 `aria-label` 找格子按鈕時抓到被 `display:none` 隱藏的桌機版副本，點擊觸發 Puppeteer 的 `not clickable or not an Element`，改用 `el.offsetParent !== null` 過濾出真正可見的那份修正。兩次因腳本例外提前結束、未跑到 `browser.close()`，留下孤兒 headless chromium 程序（`puppeteer_dev_chrome_profile-*`），已用 `pkill -9 -f puppeteer_dev_chrome_profile` 清乾淨並確認 `vite preview`（port 4175）與孤兒程序皆已終止，未影響系統上其他既有 chromium 程序（`--force-renderer-accessibility` 那個非 headless 常駐程序未動）。
* 已知問題／限制：
  1. 「提交推論」目前只發事件＋toast，不做任何答案驗證，Sprint 5 需接上真正的驗證引擎（3.3 節完整性／子矩陣合法性／跨矩陣一致性／答案比對／分級錯誤回饋）並把 `noir:submit-inference` 事件或等效介面串起來。
  2. `TutorialView.vue` 對「已完成教學但中途又重新整理」的邊界情況只做最小處理：非重玩模式（`tutorial_done===false`）每次進入都會 `resetMarks()` 保證腳本假設成立，但 `stepIndex` 一律歸零，若玩家在教學進行到一半時重新整理，會從第一步重新開始（不會卡在不上不下的狀態，但也不記憶「走到第幾步」），對 12 歲玩家而言影響應該不大，先接受此簡化。
  3. 手機分頁的「左右滑動」目前用按鈕實作（規格允許的替代方案），未做 `overflow-x scroll-snap` 觸控手勢；若之後實機測試覺得按鈕不夠直覺，可再補手勢版本。
  4. LogicGrid 表頭文字採「縮小字級＋允許換行」而非旋轉直式文字（規格「可旋轉或縮字級，手機可讀優先」二選一），5 字類別名（如「後台化妝間」）在 48px 欄寬下會換成兩行，實測（見上方截圖）仍可讀，但字數更長的類別名未來若出現需留意是否需要進一步壓縮或改回旋轉方案。
  5. hints（提示系統）、答案比對、卡片系統、streak 等皆非本 Sprint 範圍，維持 Sprint 3 既有介面不動。
* 下一步：Sprint 5 由對應代理接手驗證引擎（完整性/子矩陣合法性/跨矩陣一致性/答案比對）與兩級錯誤回饋（MascotPuzzled 姿勢、搭檔口吻文案）、提示分段解鎖（計時＋錯誤次數雙條件），並把 StageView 的「提交推論」從目前的 toast 佔位換成真正呼叫驗證引擎；建議屆時同步補一支涵蓋「答錯→歪頭困惑回饋→答對→過關」的 E2E。test-unit 代理可針對 `useMatrix.js` 的純函式（`buildSubgrids`/`computeDerivedMarks`/`isSubgridComplete`/`cellKey`）補單元測試，尤其是 full 模式階梯排列的 `rowBand`/`colIndex` 計算與雙層標記交錯取消案例。


---

## 2026-07-08 Sprint 5 / dev-core (opus)

* 完成：前端驗證引擎、兩級錯誤回饋與提示分段解鎖，並把 StageView 的「提交推論」由 Sprint 4 的 toast 佔位換成真正呼叫驗證引擎的完整流程。新增／修改檔案：
  * `src/logic/validator.js`（新增）：純函式驗證引擎，無 Vue 反應式依賴，只借用 useMatrix.js 內標示「不依賴 Vue/Pinia」的純函式（`buildSubgrids`/`cellKey`）與 catalog.js 的 `decodeAnswers`（取得正解一律經此、不自行 atob，中文才不會亂碼）。主入口 `validateStage(stage, getValue)`，`getValue(key)` 回傳顯示值（0 空白 / 1 排除X / 2 確認O，即 userMarks 優先否則 derivedMarks），StageView 直接傳 `matrix.displayValue`。依 3.3 節五步驟依序判定，回傳結構化結果：
    - a 完整性：O 總數應為「子矩陣數 x N」；不符回 `{ status:'incomplete', missing }`（missing=應有-實有，可為負代表過多）。
    - b 子矩陣內合法性：每行每列恰一 O；違反回 `{ status:'invalid_grid', grids:[子矩陣key...] }`。
    - c 跨矩陣一致性（僅 `grid_mode==='full'`）：以錨定（persons）鏈建每列完整指派，檢查「兩個都非錨定」子矩陣的傳遞閉包；矛盾回 `{ status:'inconsistent' }`（不指出格子）。
    - d 答案比對：與 `decodeAnswers(stage)` 正規化（trim）比對，全對回 `{ status:'solved' }`；否則回 `{ status:'wrong', relatedClueIndex }`。`relatedClueIndex` 為「與玩家目前指派矛盾的第一條線索」的 0-based 索引（UI 顯示時 +1），link/neg/before 三種結構化條件皆可評估（before 以 headers.times 排列順序判先後與 steps 間隔）；找不到回 null。
    - 另匯出 `_internals` 供單元測試單獨取用各步驟純函式。
  * `src/views/StageView.vue`（改寫提交/回饋/提示區）：
    - 提交推論呼叫 `validateStage`：incomplete -> 中性 toast「推論尚未完成，還缺 N 個確認」（過多時給對應中性語）；invalid_grid/inconsistent -> MascotPuzzled 對話框 + 4 句偵探風「內部矛盾」文案輪替；wrong -> `wrong_submits+1` 並寫回 progress、MascotPuzzled + 3 句「自洽但不符」文案輪替，第 3 次錯誤起附加「請特別重讀線索 X」（X=relatedClueIndex+1）；solved -> `progress.markStageCleared(stage_id, difficulty, {elapsed, hints_used, wrong_submits, stageOrdinal})`（stageOrdinal 由 catalog.stagesByDifficulty 內索引推得，確保只前進不後退）並顯示 MascotCheer 結案畫面（「結案！」+ 下一份卷宗/返回卷宗架/返回事務所）。錯誤回饋皆不幼稚化、不指出具體哪格；玩家一動矩陣即清掉舊的錯誤對話。
    - 提示系統：新增「委託提示」按鈕，門檻 `[{sec:180,wrong:1},{sec:360,wrong:2},{sec:600,wrong:3}]`，下一條提示於「滿秒數 OR 達錯誤次數」任一成立即解鎖（該關提示不足 3 條時，索引超出即顯示「提示已全數委託」，天然對應調整）；未解鎖時按鈕 disabled 並顯示「再等 mm:ss，或再一次推論失誤，即可委託提示」；開提示時 `hints_used+1` 寫回 progress，提示以 MascotPoint 對話框 + 已委託提示清單呈現。
    - 過關事件介接點（Sprint 6 卡片系統）：`handleSolved()` 內以 TODO 標記發卡介接點，並先 `window.dispatchEvent(new CustomEvent('noir:stage-cleared', { detail }))` 留好鉤子；detail 形狀見下方「給 Sprint 6」。
  * 只 import 既有 `MascotPuzzled` / `MascotPoint` / `MascotCheer`，未修改任何 Mascot*.vue；未動 tools/、tests/。
* 驗證引擎 API 形狀：`validateStage(stage, getValue) -> { status, ... }`，status ∈ `incomplete|invalid_grid|inconsistent|solved|wrong`，附帶欄位分別為 `missing` / `grids` / （無） / （無） / `relatedClueIndex`。
* 測試結果：
  * `npm run build` 通過（PWA precache 16 entries / 289.49 KiB）。
  * `npm test`（vitest）既有 3 檔 35 例全綠、無回歸（本 Sprint 未新增 vitest 檔，validator 單元測試歸 test-unit 代理）。
  * 另以獨立 node 腳本（scratchpad，未進 repo）拿真實題庫（tutorial/easy/medium/hard 各首關）交叉驗證五步驟：正解->solved、移除一個 O->incomplete missing 1、交換兩位嫌疑人整列->wrong（附 relatedClueIndex）、於 full 模式非錨定子矩陣對調 O 位置->inconsistent，皆符合預期。
  * puppeteer-core（headless、chromium-browser、`--no-sandbox`、viewport 390x844，腳本存 scratchpad）自測 easy #11 共 16 項檢查全數通過：正解點格提交->結案畫面且 progress 標記 cleared 並推進 unlocked.easy；故意錯一格（自洽但不符）提交->錯誤回饋對話且 wrong_submits=1、未點名線索；連三次錯誤->出現「請特別重讀線索」且 wrong_submits=3；提示按鈕初始鎖定且 disabled、錯 1 次後顯示「委託第 1 條提示」、委託後 MascotPoint 對話框出現正確提示文字且 hints_used=1；全程 console/page error 為 0。測後已 `pkill` 收掉 vite preview 與 puppeteer chromium，port 4176 釋放，未動系統既有常駐 chromium。
* 已知問題／限制：
  1. 自測期間曾遇一個「測試工具（非產品）」陷阱並已修正：puppeteer 由 `.../` 導到 `.../#/stage/11` 只變更 hash、不觸發真正 reload，記憶體中的 Pinia store 會殘留前一題已解狀態，導致下一題起手非空白；解法是重置時強制 `page.reload()` 讓 store 重讀已清空的 localStorage。產品碼正常，僅測試 harness 需注意此點。
  2. wrong 的 `relatedClueIndex` 取「第一條與玩家指派矛盾的線索」；對唯一解題庫，任何自洽但錯的排列必違反至少一條線索，故正常都會有值；validator 對 answers 缺失（decodeAnswers 回 null）有以「線索是否全部自洽」的後備判定，正常題庫不會走到。
  3. 跨矩陣一致性只在 `grid_mode==='full'` 啟用（anchored 模式所有子矩陣都含錨定類別、無跨維度約束，天然一致）。
  4. 卡片系統、翻牌動效、收藏冊、streak 顯示仍非本 Sprint 範圍；過關畫面為簡易版，正式卡片 Sprint 6 接手。
* 給 Sprint 6 的介接說明（過關事件資料形狀）：過關時 StageView 會 `dispatch` DOM 事件 `noir:stage-cleared`，`event.detail` 為：
  ```
  {
    stageId,          // number，全域唯一關卡 id
    difficulty,       // 'easy' | 'medium' | 'hard'（tutorial 走 TutorialView，不經此）
    title,            // 關卡標題字串
    stageOrdinal,     // number|null，該難度題庫陣列中的序數（1-based）
    elapsed,          // number，本關偵辦秒數
    hints_used,       // number，已委託提示數
    wrong_submits,    // number，錯誤提交次數
    wasStruggle       // boolean，wrong_submits>=3（適用毅力卡，見 5.2 節）
  }
  ```
  Sprint 6 卡片 store 可改為直接呼叫或加一個此事件的 listener 發卡（結案卡必得、wasStruggle 追加毅力卡、里程碑依 stageOrdinal/難度全破判定），`handleSolved()` 內已留 TODO 標記介接位置，屆時不需改動 StageView 的提交流程。本關統計（用時、提示、錯誤次數）也已同步寫入 `progress.stage_states[stageId]`，卡面統計可由此讀取。
* 下一步：Sprint 6 接發卡引擎、翻牌動效、結案檔案室與卡池文案，並把過關畫面升級為正式結案卡；建議同步補「答錯->困惑回饋->答對->發卡」的 E2E。test-unit 代理可針對 `src/logic/validator.js` 補單元測試（五步驟各分支、before 線索的 steps 判定、full 模式 inconsistent 案例、relatedClueIndex 點名），validator 的 `_internals` 已匯出各純函式便於個別驗證。

---

## 2026-07-08 Sprint 5 測試 / test-unit (sonnet)

* 任務範圍：依 GAME_PLAN_V2.md 第 2.2、3.3 節，為 `src/composables/useMatrix.js` 與 `src/logic/validator.js` 補純函式單元測試。遵守鐵律：只新增 `tests/unit/` 測試檔，未修改任何 `src/`／`tools/`／`public/` 產品碼，未執行 git／npm install。
* 新增檔案：
  * `tests/unit/matrix.test.mjs`（13 例）：
    - `buildSubgrids` anchored（K=3）：確認產生 K-1=2 個子矩陣、皆以 persons 為 catA、rowBand 固定 0、colIndex 依序遞增、headersA/headersB 正確取自 matrix_setup。
    - `buildSubgrids` full（K=4）：確認產生 K*(K-1)/2=6 個子矩陣、`key` 順序、階梯排列 `rowBand=i、colIndex=j-1`（(i,j) 依序為 (0,1)(0,2)(0,3)(1,2)(1,3)(2,3)）。
    - `useMatrix().cycle`：單一格 0->1(X)->2(O)->0 循環，`userMarks`/`displayValue` 皆核對。
    - 雙層標記模型迴歸案例（`useMatrix()` 整合測試，非純函式但只用 Vue reactive API、以 `options.progress:{}`／`autoSave:false` 注入假物件、不需元件實例）：點 O 後同行同列自動推導為 X；取消該 O 後 derivedMarks 整組重算清空；兩個 O（甲-X、乙-Y）交錯後取消其一，驗證另一個 O 的推導保留、只依賴被取消 O 的推導消失（核心迴歸案例）；玩家手動標的 X 於同行出現新 O 後不被誤判為系統推導（`isDerived===false`），且取消該 O 後手動 X 原封不動保留。
    - `computeDerivedMarks` 純函式直測（不經組合式函式）：空 userMarks 回空物件；單一 O 推導出 2*(N-1) 格；已是 O 的格子不會出現在 derived 內。
  * `tests/unit/validator.test.mjs`（7 例，皆用 `public/data/easy.json` #11 與 `hard.json` #71 真實關卡，透過 `decodeAnswers` 動態鋪出正解，不硬編中文字串座標）：
    - easy #11（anchored）：正解->solved；少一 O->incomplete 且 `missing===1`；多一 O（未移除任何格，僅新增）->incomplete 且 `missing===-1`（實測確認：完整性檢查以總數為準、優先於子矩陣內合法性檢查，故「多一 O」恆定落在 incomplete 分支、不會是 invalid_grid，這點已依實際行為寫死並附註說明）；同一行兩個 O（總數不變，僅搬動一格）->invalid_grid 且 `grids` 含正確子矩陣 key；完整但錯誤的雙射（整列互換兩位嫌疑人的全部指派）->wrong 且 `relatedClueIndex` 為 `[0, clues.length)` 內的合法索引。
    - hard #71（full，K=4，6 個子矩陣）：正解->solved（跨矩陣一致性亦通過）；對某個「兩個都非錨定類別」子矩陣（如 times x locations）套用「headersB 陣列位移一格」的無不動點錯位排列（仍是合法雙射，子矩陣內合法性不受影響）->inconsistent，不指出格子。
* 測試結果：
  - `npx vitest run tests/unit/matrix.test.mjs tests/unit/validator.test.mjs`：2 檔、20 例，全綠。
  - `npm test`（完整套件，含既有 `data.test.mjs`／`generate.test.mjs`／`solver.test.mjs`）：5 檔、55 例，全綠、無回歸。
* 缺陷：本輪未發現產品碼缺陷。`validateStage` 對「多一 O」統一走 incomplete（優先於 invalid_grid）的行為與 GAME_PLAN_V2.md 3.3 節文字描述一致（完整性檢查為第 1 步），純屬設計如此、非 bug。
* 過程中一次自我修正（測試撰寫瑕疵，非產品缺陷）：`matrix.test.mjs` 草稿裡有一則中文註解誤用簡體字（「与」「应该」「绝」「内」），依全域規範（一律繁體中文）於送測前自行抓出並改為繁體，未影響測試邏輯本身。
* 建議：
  1. `validateStage` 目前對「incomplete」不區分「過多」與「過少」的文案語意（皆是 missing 正負號），StageView 端若要更精準地提示「你點太多了」而非泛用「推論尚未完成」，可考慮讓 UI 依 `missing<0` 另外分支措辭（非本輪修改範圍，僅供 dev-core／dev-ui 參考）。
  2. `useMatrix.js` 的 `isSubgridComplete`（教學關完成判定用）與 `parseCellKey`（目前似無呼叫端使用）本輪未列入測試範圍，若後續有教學關關卡邏輯異動，建議一併補測。

---

## 2026-07-08 Sprint 6 / dev-ui (sonnet)

* 完成：鼓勵卡片發卡引擎、卡面元件與翻牌動效、結案檔案室、StageView 正式接上卡片流程、題庫擴充至全部 56 關。新增／修改檔案：
  * `src/stores/cards.js`（新增）：`loadPool()` 以 `import.meta.env.BASE_URL` 拼接 fetch `cards.json`（同 catalog.js 作法），結果快取於 store。`issueCards(detail)` 依 Sprint 5 留下的 `noir:stage-cleared` detail 形狀發卡（不再另掛事件監聽器，StageView 直接呼叫）：結案卡必發（`_pickQuote('clear', progress)` 避開近 5 張同型卡片用過的 quote_id，池子太小篩到全空則退回整池，保證一定拿得到卡）；`detail.wasStruggle` 時加發毅力卡（同一避重複邏輯）；里程碑依「結案卡總數」（非 stage_states 計數，因教學關不經此流程）檢查 `clears_1/5/10/20/40`、依 `catalog.stagesByDifficulty[difficulty]` 每關 `stage_states.cleared` 全真檢查 `easy_all/medium_all/hard_all`、`progress.streak.days>=7` 檢查 `streak_7`，每個 key 用 `progress.cards` 是否已含該 `milestone_key` 判斷只發一次。卡片記錄形狀依規格 `{ card_id, type, stage_id, quote_id|milestone_key, earned_at, stats }` 寫入 `progress.cards`（`card_id` 用時間戳+遞增序號避免同毫秒兩張卡撞號）。streak 天數本身沿用 Sprint 3 `progress.markStageCleared` 既有的比對邏輯（同日不動/隔天+1/斷檔重置為 1），本 store 只讀不寫。
  * `src/components/CaseCard.vue`（新增）：卡面元件，`card` prop 驅動全部內容，內部用 `useCatalogStore`／`useCardsStore` 自行解析 `stage`／鼓勵語／里程碑標題／下一關 teaser，StageView 與 CollectionView 皆可直接傳一個 card 物件使用、不需各自重複解析邏輯。視覺：結案卡＝羊皮紙底（`bg-noir-paper`）＋霧金細框（SVG `rect` stroke 3px `noir-accent`）；毅力卡＝深夜綠底（`bg-noir-gridBg`）＋同霧金細框；里程碑卡＝墨碳底（`bg-noir-abyss`）＋紅銅粗框（SVG stroke 9px，新增 `--color-noir-copper: #B5602A` 色票變數於 `style.css`，不影響既有色票）＋以里程碑標題取代案件編號。四角另加 SVG 折角裝飾線。卡背固定墨碳深淵底＋SVG 放大鏡紋 pattern＋置中大放大鏡圖示。翻牌動效純 CSS 3D transform（`perspective` + `rotateY(180deg)` + `backface-visibility:hidden`），預設 600ms 後自動翻正、點擊可提前觸發；`prefers-reduced-motion: reduce` 時跳過動畫直接顯示正面（JS 端用 `matchMedia` 判斷 + CSS `@media` 雙重保險，關閉 transition）。`startFlipped` prop 供收藏冊放大檢視直接顯示正面、不重跑動效。里程碑卡不顯示統計列與 teaser（`showStatsAndTeaser` 僅 clear/grit 且有對應 stage 時為真）。只 import 既有 `MascotCheer`（縮小至 `w-14 h-14`），未動 Mascot*.vue。
  * `src/views/StageView.vue`（改寫過關流程介接點）：新增 `issuedCards`／`cardCursor` 狀態，`handleSolved()` 改為 async，`markStageCleared` 與既有 `noir:stage-cleared` DOM 事件保留不動，新增 `await cardsStore.issueCards(payload)` 取得本次發出的卡片陣列；結案畫面改為逐張展示 `CaseCard`（多張時顯示「下一張」按鈕與「第 X / Y 張卡片」計數，最後一張才出現「下一份卷宗／返回卷宗架／返回事務所」按鈕列）；卡池離線尚未快取到（`issuedCards` 為空陣列）時退回 Sprint 5 原本的簡易文字結案版面，確保過關流程不被卡住。`onMounted` 新增 `cardsStore.loadPool()` 預先載入。
  * `src/views/CollectionView.vue`（新增，結案檔案室）：蒐集進度列（結案卡 N/三難度題庫總和、里程碑卡 N/9、毅力卡 N 張，`onMounted` 會 `loadIndex` + 並行 `loadStages` 三個難度以取得正確分母）；卡片網格（手機單欄／`sm:`兩欄／`md:`三欄／`lg:`四欄，內容較多故手機刻意單欄避免卡面文字被裁切）用 `CaseCard :start-flipped="true"` 直接顯示正面，點擊開合放大檢視 modal；空狀態（`progress.cards.length===0`）顯示 `MascotSleep` ＋ 指定文案。
  * `src/views/HomeView.vue`：新增「結案檔案室」導覽按鈕（`ui.goCollection()`）。
  * `src/stores/ui.js`：新增 `#/collection` hash 路由解析與 `goCollection()` action，`currentView` 型別註解同步補上 `'collection'`。
  * `src/App.vue`：新增 `CollectionView` 條件渲染分支。
  * `src/style.css`：新增 `--color-noir-copper` 色票變數（里程碑卡專用，見上）。
  * 全程未修改 `tools/`、`tests/`、任何 `Mascot*.vue`，未執行任何 `git`／`npm install` 指令。
* 題庫擴充（`node tools/generate.mjs` + `node tools/validate-stages.mjs`，皆在 Pi 本機執行，三個難度合計耗時約 3 秒，遠低於 10 分鐘門檻，故 hard 直接以規格要求的 `--count 15` 完成、未縮減）：
  * `public/data/easy.json`：`--difficulty easy --count 20 --seed 42`，stage_id 11-30。
  * `public/data/medium.json`：`--difficulty medium --count 20 --seed 43`，stage_id 41-60。
  * `public/data/hard.json`：`--difficulty hard --count 15 --seed 44`，stage_id 71-85。
  * 三檔皆整檔覆蓋（取代 Sprint 2 遺留的 easy10/medium3/hard2 佔位題庫）。`node tools/validate-stages.mjs` 全綠：合計 56 關（tutorial 1 + easy 20 + medium 20 + hard 15），錯誤 0 項。
* 測試結果：
  * `npm run build` 通過（PWA precache 16 entries / 511.8 KiB，題庫擴充後 precache 體積仍遠低於 v2 6.1 節估計上限）。
  * `npm test`（vitest）5 檔 55 例全綠、無回歸（本 Sprint 未新增測試檔，卡片系統單元測試歸 test-unit 代理）。
  * `node tools/validate-stages.mjs` 全綠（見上）。
  * puppeteer-core（headless、系統 `chromium-browser`、`--no-sandbox`、viewport 390x844，`vite preview` 本機伺服 `dist/`，腳本存於 scratchpad 未進 repo）自測 24 項檢查全數通過：全新狀態進入結案檔案室顯示 `MascotSleep` 空狀態文案；easy #11 正解提交後出現翻牌卡片、600ms 後自動翻正面、第一張為結案卡、發出「結案卡＋里程碑 clears_1」共 2 張且「下一張」／里程碑卡「事務所開張」皆正確顯示；`progress.cards`／`unlocked.easy` 寫入正確；easy #12 建構「自洽但與正解不同」的錯位指派、連續 3 次錯誤提交皆正確觸發困惑回饋且 `wrong_submits` 累積為 3、修正為正解後過關發出「結案卡＋毅力卡」共 2 張（`wasStruggle` 判定正確）；結案檔案室蒐集進度列顯示「結案卡 2/55（三難度題庫總和，非單一難度）」「里程碑卡 1/9」「毅力卡 1 張」、卡片網格 4 張、點卡片可放大檢視；全程 console/page error 為 0。另以桌面 1280 寬與手機 390 寬分別截圖肉眼核對結案卡（霧金細框、羊皮紙底）、里程碑卡（紅銅粗框、墨碳底）視覺區分明顯，卡背放大鏡紋與翻牌動效正常。
* 除錯記錄：自測腳本第一版有一個測試腳本本身的 bug（非產品缺陷）——`clickCellByAria` 輔助函式內部已執行一次點擊，但撰寫「修正錯誤指派為正解」的步驟時，又對回傳的元素多點了一次／兩次，導致格子被多循環一輪（O 誤變 X、或 0→1→2→0 繞回空白），造成修正後仍判定為 `wrong`／`incomplete`；修正為「扣除 `clickCellByAria` 內建的那一次點擊」後恢復正常。另一個純視覺瑕疵（已修正，非邏輯缺陷）：`CollectionView.vue` 卡片網格手機版原設 2 欄，`CaseCard` 固定長寬比在 ~170px 寬時內容（鼓勵語、統計列、teaser）會被卡面 `overflow:hidden` 裁切，改為手機單欄（`grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4`）並補上 `line-clamp` 後解決，桌機／平板欄數不受影響。
* 已知問題／限制：
  1. 進度代碼匯出／匯入（6.2 節「排 Sprint 6 末位，可延後」）本輪未實作，維持既有 localStorage-only 儲存；若之後要補，建議另開一個工作單元、不與卡片系統混在一起。
  2. Lighthouse PWA 稽核、iOS Safari／Android Chrome 實機驗收（7.1 節）本輪未執行，僅完成 puppeteer headless 自測與桌面/手機視口截圖比對，兩者仍待部署後另行安排。
  3. `CaseCard.vue` 的 SVG 邊框與放大鏡紋為手刻簡化版（非女兒定稿的角色姿勢等級的精緻度），若後續美術複核覺得不夠精緻，可再迭代，不影響功能與資料正確性。
  4. 卡片系統目前無「卡片已讀/未讀」或「新卡片」提示，結案檔案室按 `earned_at` 新到舊排序即代表最新獲得，未來若想強化蒐集慾可再加提示徽章。
  5. `issueCards()` 在卡池離線且從未快取成功時回傳空陣列（StageView 走簡易後備結案版面），此時玩家該次過關實際上完全沒有拿到任何卡片記錄（非「延後補發」），這與規格「全部資料存 localStorage，離線可發卡」的預期略有落差，但屬於「PWA 尚未完成首次安裝快取」的極端情況（cards.json 本身已在 precache 清單內，正常離線情境不會發生），本輪判斷風險可接受、未進一步處理。
* 下一步：全部六個 Sprint 功能面已完成，建議下一輪由主控／測試代理收尾：test-unit 針對 `src/stores/cards.js`（避重複抽卡、里程碑只發一次、`_difficultyAllCleared` 邊界）與 `CaseCard.vue` 補測試；test-e2e 補「教學關到過關領卡」「收藏冊」「離線模式」等 7.1 節測試矩陣涵蓋但尚未自動化的項目；主控排 Lighthouse CI 與實機驗收、決定是否要補進度代碼匯出／匯入；確認全部通過後再交由使用者執行 `git add`／`commit`／`push`（本代理鐵律不可執行 git，未做任何提交）。

---

## 2026-07-08 最終驗收 / test-e2e (sonnet)

* 任務範圍：依 GAME_PLAN_V2.md 第 7.1 節測試矩陣，執行上線前最終全套驗收。遵守鐵律：只新增 `tests/e2e/final-acceptance.mjs`，未修改任何 `src/`／`public/`／`tools/` 產品碼；全程只開一個 puppeteer-core 瀏覽器實例（headless:false、系統 `chromium-browser`、`--no-sandbox`、`DISPLAY=:0`），驗收結束已 `browser.close()`；`npm run preview` 以獨立行程群組（`detached:true`）啟動於 4177 埠，結束後整組 `SIGTERM`（未使用時再 `SIGKILL`），確認 port 4177 已釋放、無殘留 vite/chromium 程序，且未動到使用者桌面既有常駐 chromium（PID 105810，事後核對仍在、未受影響）。未執行任何 `git`／`npm install` 指令。
* 驗收結果（22 項全數通過，逐項見下）：
  1. 前置：`npm test`（55 例全綠）、`node tools/validate-stages.mjs`（56 關全綠）、`npm run build` 成功、`npm run preview` 起服成功；Service Worker 15 秒內 activated，precache 完成（`workbox-precache-v2` 共 14 筆）。[O]
  2. 手機視口 390x844（`isMobile:true, hasTouch:true`）：
     - a 首次啟動命名卡片出現，取名「小環」後 `partner_name` 存檔生效、首頁問候文案正確。[O]
     - b 教學關七步驟（歡迎/讀口供/點格引導/解說自動推導/剩餘線索/填完矩陣/結案）逐步走完，每步文案與「繼續」按鈕的 disabled/enabled 狀態皆核對，結案後 `tutorial_done=true` 並返回首頁。[O]
     - c easy #11：依 `decodeAnswers` 換算的正解，經手機分頁籤切換＋逐格點兩下（0→X→O）鋪成，全程僅用頁面點擊；提交後翻牌卡片出現，第一張為結案卡、第二張為里程碑卡「事務所開張」（`clears_1`），「下一份卷宗」正確切到 #12，`stage_states['11'].cleared` 與 `unlocked.easy` 正確寫入。[O]
     - d easy #12：刻意把兩位嫌疑人的地點對調（仍是合法排列、與正解不符）提交，MascotPuzzled 困惑姿勢回饋正確出現、`wrong_submits=1`。[O]
     - e 委託提示：門檻（180 秒或錯 1 次）達成後「委託第 1 條提示」解鎈，MascotPoint 對話框顯示正確提示文字、`hints_used=1`。[O]
     - f 結案檔案室：結案卡 1/55、里程碑卡 1/9、毅力卡 0 張，分母皆為非同步載入後才穩定的正確值；點卡片可放大檢視並收起。[O]
  3. 離線模式（核心驗收，`page.setOfflineMode(true)`）：
     - a 重新整理後 App 正常載入（title／內容仍是遊戲本身，非瀏覽器離線頁）。[O]
     - b 從未載入過的 medium／hard 難度：關卡清單（`第 41 號卷宗`／`第 71 號卷宗`）與 medium #41 關卡內容（線索、矩陣）離線皆正常顯示，證明題庫 precache 全量生效（非 v1 的「只快取造訪過的難度」）。[O]
     - c 離線過關：medium #41 依正解鋪完提交，過關卡片離線正常發出（含結案卡內容）、`stage_states['41'].cleared` 與 `unlocked.medium` 正確寫入 localStorage。[O]
     - d 恢復連線。[O]
  4. 桌機視口 1280x800：首頁、hard #71（六子矩陣完整階梯，`人x時／人x地／人x物／時x地／時x物／地x物` 六格正確排成階梯狀）、結案檔案室網格（`lg:grid-cols-4`）各截圖一張，存於 scratchpad `e2e-final/`。[O]
  5. 桌面實測（headful，`DISPLAY=:0`）：首頁主角 SVG 間隔 3.5 秒兩張截圖，手刻極簡 PNG 解碼器（Pi 上無 pngjs/sharp 等套件、不可 npm install，故自製僅供本檔使用）算得像素差異比例 7.115%，確認眨眼／放大鏡晃動動畫確實在跑，截圖存檔。[O]
  6. 全程 console error／pageerror／requestfailed：0 筆（`favicon`、以及測試腳本快速連續 `reload()` 導致瀏覽器中止上一次導覽 in-flight 的 `manifest.webmanifest` 請求兩者列入已知排除樣式；離線期間的預期失敗另以 `offlineWindow` 旗標排除，本輪離線期間實際排除 0 筆，因 Service Worker 皆從快取伺服、未真的打到網路）。[O]
  7. 效能抽測（Pi 上僅供參考，未設硬門檻）：首頁 `domContentLoaded`（冷快取）207ms、`goto()`~`load` 事件實測 429ms；easy #11 首次進入關卡（冷快取，含子矩陣渲染）14ms。數值皆屬輕量，SPA + 題庫皆為本機靜態檔案，Pi 上無明顯效能疑慮。
* 除錯記錄（測試腳本本身的三個瑕疵，非產品缺陷，已修正）：
  1. 教學關 3 條線索僅第 1 條是 `link`、其餘 2 條是 `neg`（需排除法才能推出），原腳本用「線索陣列中 op==='link' 的其餘筆」推算剩下兩格答案，篩到空陣列，導致矩陣填不滿、「繼續」按鈕卡在 disabled；改為直接用 `decodeAnswers` 對應的正解陣列取得剩下兩格，問題消除。
  2. **最關鍵的一個**：`findVisibleButtonByText` 原本在多個「文字相同、`offsetParent!==null` 皆成立」的可見按鈕中取 DOM 順序的第一個。本專案的彈窗（結案卡片流程、困惑回饋、提示對話框等）皆以 `v-if` 疊加在畫面主體「之後」、且不會把主體隱藏（只是視覺上蓋住），所以彈窗開著時「返回事務所」同時有「一直存在的頂部導覽按鈕」與「彈窗內按鈕」兩個候選；取第一個會抓到「被彈窗蓋住、座標點下去其實點在彈窗背景上、不會有任何效果」的頂部導覽按鈕（Puppeteer 的 `click()` 是依座標派發事件，不做像 Playwright 那樣的可見性/遮擋檢查）。這個瑕疵曾同時造成兩個誤判：(a) 教學關最終步驟一直抓到頂部導覽的「跳過」按鈕、`finish()`／`markStageCleared` 從未真的被呼叫，`tutorial_done` 永遠是 `false`；(b) 離線過關（medium #41）後想返回事務所卻點擊無效，後續切到桌機視口重新整理時仍停在 `#/stage/41`，導致「找不到『開始調查』按鈕」的連鎖失敗。改為取 DOM 順序「最後一個」可見符合按鈕（本專案彈窗一律晚於主體渲染，故最後一個即畫面上實際疊在最上層、真正可點到的那個）後，兩處全部修正，且此改動具通用性，往後任何「彈窗按鈕與底層同文字按鈕並存」的情境皆可正確處理。
  3. `progress` 寫入 localStorage 有 300ms debounce（見 `src/stores/progress.js` `SAVE_DEBOUNCE_MS`），提交錯誤/委託提示/結案後立刻讀 `localStorage` 偶爾會搶在寫入前；改為輪詢等待（`waitForProgress`，逾時 3～4 秒）取代固定 `sleep`，不再依賴猜測的等待時間。
* 發現的產品缺陷（1 項，僅此 1 項，已記錄、未修復——依鐵律測試代理不改產品碼）：
  - **CaseCard.vue 卡面文字重疊**：結案檔案室（及過關結案畫面）中，當卡片的鼓勵語（`quoteText`）換行到第 2 行、且該卡有統計列（`showStatsAndTeaser` 為真，即結案卡／毅力卡）時，鼓勵語第 2 行文字會與下方「用時 xx:xx　提示 x 次」統計列重疊覆蓋、彼此穿插難以閱讀（里程碑卡不顯示統計列，不受影響）。以獨立最小重現腳本（`deviceScaleFactor:2` 放大截圖，見 scratchpad `e2e-final/defect-casecard-text-overlap.png`）確認並非截圖縮放造成的視覺假象，為真實版面錯位。推測成因：`src/components/CaseCard.vue` 該段 `<p class="... flex-1 overflow-y-auto ... line-clamp-5">{{ quoteText }}</p>` 身處 `flex flex-col` 容器內，`-webkit-line-clamp` 搭配 `flex-1`（`flex:1 1 0%`）在本機 Chromium 126.0.6478.164 下計算內容高度時未正確保留版面空間，使該段落實際佔用高度超出 flexbox 配置給它的槽位，蓋到下一個 flex 子元素（統計列）。建議 dev-ui 複驗，可能解法方向：quote 段落改用固定高度 + `overflow:hidden`（不靠 `flex-1` 動態撐開），或量測不同長度鼓勵語文案的斷行行為後調整 `line-clamp` 行數與卡面版面留白。此缺陷不影響任何遊戲邏輯或資料正確性，純視覺呈現問題。
* 截圖清單（皆存於 scratchpad，未進 repo，路徑前綴 `/tmp/claude-1000/-home-pi-WorkDir/bdc864d7-c992-416e-a581-b8b3841876d4/scratchpad/e2e-final/`）：`desktop-home.png`（桌機首頁）、`desktop-hard71.png`（桌機 hard #71 六子矩陣階梯）、`desktop-collection.png`（桌機檔案室網格，亦可見上述文字重疊缺陷的原始未放大版本）、`mascot-animation.png`（主角動畫 diff 用截圖）、`defect-casecard-text-overlap.png`（缺陷重現放大截圖）。
* 建議：**GO（建議放行部署）**。第 7.1 節測試矩陣列出的 E2E 範圍（教學關到過關領卡完整流程、錯誤提交回饋、提示解鎖、離線模式含「載入一次後重整仍可玩、進度保留」、收藏冊、手機 390x844／桌機 1280 寬雙視口）全數以自動化腳本覆蓋且通過，核心離線可玩性（本案最高風險項）驗證扎實：從未造訪過的難度離線一樣能看清單、進關卡、過關、發卡、寫進度，證明 v2 移除 runtimeCaching、全題庫 precache 的策略確實奏效。發現的唯一缺陷（結案卡文字重疊）是視覺瑕疵、不影響任何遊戲邏輯或存檔正確性、且發生條件明確（鼓勵語恰好斷成 2 行時），不構成阻擋部署的理由，但建議部署前後由 dev-ui 快速補一版修掉，避免女兒實測時卡面看起來「壞掉」影響蒐集卡片的樂趣。Lighthouse PWA 稽核與 iOS/Android 實機驗收（7.1 節列的另兩項）本輪仍非本次任務範圍，維持 Sprint 6 紀錄中「待部署後另行安排」的狀態，不影響本次 GO 建議。
* 下一步：建議 dev-ui 針對 `CaseCard.vue` 文字重疊修一版、test-e2e 或 test-unit 複驗；主控視情況安排 Lighthouse CI 與 iOS Safari／Android Chrome 實機驗收；全部確認後才交由使用者執行 `git add`／`commit`／`push`（本代理鐵律不可執行 git，未做任何提交，`tests/e2e/final-acceptance.mjs` 為新增的未追蹤檔案，留給使用者或下一位代理決定是否納入版本控制）。

---

## 2026-07-08 Sprint 6 缺陷修復 / dev-ui (sonnet)

* 缺陷（最終驗收 test-e2e 回報）：`CaseCard.vue` 結案卡／毅力卡（有統計列的卡型）的鼓勵語換行到第 2 行以上時，文字與下方「用時／提示」統計列重疊；里程碑卡（無統計列）不受影響。
* 根因：鼓勵語 `<p>` 同時套 `flex-1 overflow-y-auto` 與 `line-clamp-5`。`line-clamp` 會把元素改成 `display: -webkit-box`，在本機 Chromium 126 上與 flex 項目的 `flex-1`（`flex:1 1 0%`）高度計算組合時，兩行以上的文字實際佔用高度超出 flexbox 配置給它的槽位、溢出蓋到下一個 flex 子元素（統計列），`overflow-y-auto` 也因 `-webkit-box` 而失效（與 test-e2e 的推測成因一致）。
* 修法（僅動 `src/components/CaseCard.vue` 一檔）：
  1. 鼓勵語 `<p>` 的 class 改為條件式——有統計列的卡型（`showStatsAndTeaser` 為真，即結案卡／毅力卡且 stage 已載入）改套新增的 scoped CSS `.case-quote-fixed`（`flex: none; height: calc(3 * 1.625em); overflow: hidden`，固定 3 行高度＝text-sm 0.875rem x leading-relaxed 1.625，超出安全裁切），完全不用 `flex-1` 與 `line-clamp`；里程碑卡維持原本 `flex-1 overflow-y-auto`，版面未動。
  2. 統計列 `<div>` 補 `mt-auto`，統計列＋teaser 貼齊卡面底部（原本由 `flex-1` 撐開的效果改由 `mt-auto` 承擔），視覺錨定與修復前一致。
* 測試結果：`npm run build` 通過（precache 16 entries / 512.11 KiB）；`npm test` 5 檔 55 例全綠；puppeteer headless（390x844，腳本 `overlap_check.mjs` 存 scratchpad 未進 repo）7 項檢查全數通過——種入 quote_id 2（28 字，實測 3 行）的結案卡開放大檢視，量測 boundingRect 確認鼓勵語底邊（408.5px）不越過統計列頂邊（524.0px），截圖（scratchpad `shot5_overlap_fixed.png`）肉眼複核無重疊；同場景驗證里程碑卡鼓勵語未套 `.case-quote-fixed`、仍為 `flex-1`（版面確實未被動到）。另重跑 Sprint 6 完整自測腳本 24 項檢查全綠、無回歸。測後 preview server 與 headless chromium 皆已收掉、port 4177 釋放。
* 除錯記錄（自查腳本本身的兩個瑕疵，非產品缺陷，已修正）：(1) 種入 localStorage 後用 hash 導覽進檔案室，Pinia store 仍是種入前狀態（Sprint 5 DEVLOG 已知陷阱），補 `page.reload()` 解決；(2) 量測統計列時用泛用 `div` 掃描誤中外層容器（外層 flex 容器的 textContent 同樣含「用時／提示」），改用 `div.border-t` 精準選取。
* 已知限制：`.case-quote-fixed` 固定 3 行，若未來卡池新增超過 3 行的長鼓勵語（窄卡面約 40 字以上）會被裁切；屆時可改 4 行高度或縮字級，撰寫卡池文案時留意長度即可。
* 下一步：建議 test-e2e 以其 `defect-casecard-text-overlap` 重現腳本複驗此修復；其餘收尾事項（Lighthouse、實機驗收、git 提交）同前一筆最終驗收紀錄，不變。

---

## 2026-07-08 CaseCard 重疊缺陷修復複驗 / test-e2e (sonnet)

* 任務範圍：針對 dev-ui 前一筆修復（`.case-quote-fixed` 固定 3 行高引言容器 + 統計列 `mt-auto`，里程碑卡未動）做針對性複驗。遵守鐵律：未修改任何產品碼、未執行 git；複驗腳本存 scratchpad（`e2e-final/verify-casecard-fix.mjs`、`check-teaser.mjs`），未進 repo；驗畢已關閉瀏覽器與 preview server（4179 埠），確認無殘留 vite/chromium 程序、使用者桌面既有常駐 chromium 未受影響。
* 複驗方式：`npm run build`（成功，precache 16 entries / 512.11 KiB）+ `vite preview`（4179 埠）；用與原缺陷回報完全相同的重現路徑——種入含結案卡 #41／#11（鼓勵語於卡面寬度下實測斷成 3 行）與里程碑卡 `clears_1` 的進度，於 1280x800、`deviceScaleFactor:2` 開結案檔案室量測 `getBoundingClientRect()`；另走 easy #12 真實過關流程驗證翻牌動效與現場發出卡片的版面。
* 複驗結果（8 項全過，判定 **PASS**）：
  - [O] 結案卡鼓勵語（3 行）與統計列 boundingRect 不再重疊：gap = +8.0px（修復前為重疊負值）。截圖 `e2e-final/casecard-fixed.png`，肉眼核對三行引言完整、統計列以分隔線清楚隔開。
  - [O] 真實過關流程（easy #12）發出的結案卡（300px 全寬）同樣無重疊，gap = +115.5px。
  - [O] 里程碑卡版面未被改壞：無統計列、標題「事務所開張」與引言完整、全部文字元素皆在卡面矩形內。截圖 `e2e-final/casecard-milestone-recheck.png`。
  - [O] 翻牌動效無回歸：真實過關時卡片初始為卡背（無 `is-flipped`）、600ms 後自動翻至正面；結案檔案室 `startFlipped` 卡片直接顯示正面。
  - [O] 複驗全程 console error / pageerror 0 筆。
* 複驗腳本自身的一次修正（非產品問題）：量測統計列時「第一個 textContent 含『用時/提示』的 div」會誤中卡面外層容器（父容器 textContent 也包含該字串），造成第一輪誤報重疊；改取「最內層」符合的 div（自身符合且不 contains 其他符合者）後量測正確——與 dev-ui 自查腳本踩到的是同一個坑，後續測試代理量測卡面元素時應注意。
* 新發現的次要視覺問題（1 項，不影響本次 PASS 判定，回報 dev-ui 供後續迭代）：
  - **檔案室網格窄卡的 teaser 裁切**：桌機 lg 四欄網格下卡片僅約 212px 寬，關卡標題與 teaser 皆斷成 2 行時，固定 3 行高引言容器把內容整體往下推，teaser（下一關預告）溢出卡面下緣被 `overflow:hidden` 裁切（實測 teaserBottom 489.8 > faceBottom 470.8，約 19px 被切，第一行只露出一半、第二行全隱）。修復前該 teaser 反而完整顯示（因當時引言被壓縮到與統計列重疊），屬本次修法的空間取捨副作用。**放大檢視 modal 與過關結案畫面的 300px 全寬卡完全正常**（teaserBottom 568 < faceBottom 584，完整顯示），玩家細看卡片的兩個主要場景不受影響；網格窄卡本就是縮圖性質、點擊即可放大看完整內容，嚴重度低於原重疊缺陷，判定不阻擋。建議後續修法方向：網格縮圖模式隱藏 teaser（如加 `compact` prop）、或 teaser 改單行 `line-clamp-1`、或窄寬度下引言容器降為 2 行高。
* 結論：原重疊缺陷確認修復、里程碑卡與翻牌動效無回歸，複驗 **PASS**；前一筆最終驗收的 GO 建議維持不變。上述 teaser 裁切為新記錄的低嚴重度已知問題，可與部署並行處理。
* 下一步：dev-ui 視需要處理窄卡 teaser 裁切；其餘收尾事項（Lighthouse、實機驗收、git 提交）依最終驗收紀錄規劃進行，不變。

---

## 2026-07-08 Sprint 6 缺陷修復 2 / dev-ui (sonnet)

* 缺陷（重疊修復複驗時新發現，低嚴重度）：結案檔案室網格的窄縮圖卡（桌機 1280 寬四欄、卡面約 212px 寬）在「標題斷 2 行 + teaser 斷 2 行」同時成立時，前一筆修復導入的固定 3 行高引言容器（.case-quote-fixed）把後續內容往下推，teaser 溢出卡面下緣被裁切約 19px。放大檢視 modal 與過關畫面的 300px 全寬卡不受影響。
* 根因：卡面高度隨寬度等比縮小（aspect-ratio 5/7，212px 寬時高僅約 297px），但卡面文字皆為固定字級（不隨卡寬縮放），窄卡下「mascot + 標題 2 行 + 引言固定 3 行 + 統計列 + teaser 2 行」的內容總高度超過卡面可用高度；固定 3 行引言高度不再像 flex-1 那樣可被壓縮吸收，超出部分只能往下溢出。
* 修法（採測試代理建議的 compact prop 方案，動 2 檔）：
  1. `src/components/CaseCard.vue`：新增 `compact` prop（預設 false），為 true 時隱藏 teaser（`v-if="showStatsAndTeaser && !compact"`）——縮圖本就是概覽用途，teaser（下一關預告）留給放大檢視與過關畫面即可；統計列與其餘版面不動。
  2. `src/views/CollectionView.vue`：卡片網格的縮圖傳 `:compact="true"`；放大檢視 modal 維持預設（完整內容含 teaser），過關畫面（StageView）未動、亦為完整卡。
* 測試結果：`npm run build` 通過（precache 16 entries / 512.26 KiB）；`npm test` 5 檔 55 例全綠；puppeteer headless（桌機 1280x900，腳本 `compact_check.mjs` 存 scratchpad 未進 repo）10 項檢查全數通過——種入 stage 11 結案卡（標題實測斷 2 行、下一關存在故 teaser 為長文）重現原缺陷情境：網格縮圖卡實測寬 212px、teaser 不渲染、統計列保留、全部內容最低點（454.8px）不越過卡面下緣（470.8px）；放大檢視 modal 卡實測寬 300px、teaser 正常顯示且內容正確（含下一關標題）、內容最低點（618.0px）不越過卡面下緣（634.0px），確認未受 compact 影響。截圖（scratchpad `shot6_compact_grid.png`／`shot7_modal_full.png`）肉眼複核皆無裁切。另重跑前一筆修復的 `overlap_check.mjs`（7 項）與 Sprint 6 完整自測（24 項）全綠、無回歸。測後 preview server 與 headless chromium 皆已收掉、port 4177 釋放。
* 已知限制：縮圖卡不顯示 teaser 屬刻意取捨（資訊密度換版面安全），玩家點開放大檢視即可看到完整卡面；若未來想在縮圖也保留 teaser，可改走「縮圖模式 teaser 單行裁切」方案，但需一併驗證更窄的中間斷點（md 三欄）不溢出。
* 下一步：建議 test-e2e 以其窄卡重現腳本複驗；其餘收尾事項（Lighthouse、實機驗收、git 提交）依最終驗收紀錄規劃進行，不變。

---

## 2026-07-08 正式上線 / 主控 (fable)

* repo：GwanlinHo/noir-logic-investigator（公開），Pages 以 Actions workflow 部署。
* CI 首跑成功（測試 -> 題庫驗證 -> build -> deploy）。上線後驗證：六項資源 200、手機尺寸實際渲染截圖確認命名卡片與主角正常。
* 未竟：完整上線後 E2E 因 API 額度上限（15:00 重置）未跑完，已改由主控輕量驗證 + 使用者手機實測接手；額度重置後可補跑 tests/e2e/final-acceptance.mjs 指向正式網址。
* 已知延後項目：進度代碼匯出/匯入、Lighthouse 稽核、hard 難度「必須需假設法」的產生器篩選開關。

---

## 2026-07-08 上線後驗證 / test-e2e (sonnet)

* 任務範圍：補跑先前因 API 額度中斷的上線後完整驗證，目標為正式 HTTPS 環境 https://gwanlinho.github.io/noir-logic-investigator/。遵守鐵律：未修改任何產品碼、未執行 git；驗證腳本存 scratchpad（`e2e-final/live-verify.mjs`），未進 repo；全程單一瀏覽器實例（puppeteer-core + 系統 chromium、DISPLAY=:0、手機視口 390x844 為主），驗畢已 `browser.close()`，確認無殘留 chromium/vite 程序、使用者桌面既有常駐 chromium 未受影響。開跑前先清點環境，確認先前中斷未留下半成品程序或佔用埠。
* 驗證結果（7 項全過，判定 **PASS**）：
  - [O] 1 首頁正常渲染：title「世紀末邏輯偵探」、主角 SVG 192x210px、「開始調查」按鈕皆存在。
  - [O] 2 Service Worker：正式網址上註冊成功，state=activated、scope=`https://gwanlinho.github.io/noir-logic-investigator/`（與 Pages 子路徑一致）。
  - [O] 3 manifest：name「世紀末邏輯偵探」、display standalone、lang zh-Hant，兩枚 icons（pwa-192x192.png / pwa-512x512.png）皆 HTTP 200。
  - [O] 4 完整流程（全程用線上部署的題庫 JSON 解 answers_b64 取正解，驗的是實際上線版本）：命名「小環」存檔生效 -> 教學關七步驟走完、`tutorial_done=true` -> easy #11 鋪正解過關，翻牌動效正常（初始卡背、600ms 自動翻正、結案卡內容正確）-> 結案檔案室縮圖卡 compact 模式生效（縮圖含統計列但無 teaser，dev-ui 前一筆修復於正式站確認生效）、點擊放大檢視 teaser 完整顯示且不溢出卡面。
  - [O] 5 正式環境離線（CDP `setOfflineMode`）：precache 14 entries 完成後斷網重整，App 正常載入非瀏覽器離線頁；切換到本瀏覽階段從未載入過的 medium 難度，關卡清單與 #41 關卡內容（矩陣格）皆正常顯示——正式 HTTPS 環境下全題庫 precache 策略確認生效；驗畢恢復連線。
  - [O] 6 console error / pageerror：全程收集 0 筆（含離線期間也是 0 筆，因 SW 全數由快取伺服；無任何第三方或 SW 更新雜訊需要排除，逐筆清單為空）。
  - [O] 7 桌機 1280x800 首頁截圖：scratchpad `e2e-final/live-home.png`，肉眼複核標題、主角、命名後問候文案、按鈕排版皆正常。
* 結論：正式站上線後驗證 **PASS（7/7）**。PWA 三要件（SW scope、manifest、離線可玩）於真實 HTTPS 環境全數確認，compact 縮圖卡修復在線上版本生效。無新缺陷。
* 下一步：使用者手機實機驗收（加入主畫面、飛航模式）與 Lighthouse 稽核仍為已知延後項目；本輪無需開發側跟進事項。
