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
