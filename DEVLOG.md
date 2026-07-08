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
