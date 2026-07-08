import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// 部署於 GitHub Pages 子路徑 /noir-logic-investigator/，base 必須與 repo 名一致，
// 否則子路徑下所有資源會 404（見 GAME_PLAN_V2.md 第 1.1 節）。
export default defineConfig({
  base: '/noir-logic-investigator/',
  plugins: [
    vue(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // 題庫與卡池 JSON 全部納入 precache，離線可玩任何難度（見第 6.1 節）。
      // 不設定 runtimeCaching：避免 precache 與運行時快取策略重疊矛盾。
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
      },
      manifest: {
        lang: 'zh-Hant',
        name: '世紀末邏輯偵探',
        short_name: '邏輯偵探',
        description: '高質感復古風邏輯矩陣推導解謎遊戲',
        theme_color: '#1E2221',
        background_color: '#1E2221',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
    }),
  ],
})
