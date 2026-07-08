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
