// Sprint 1 冒煙測試（test-e2e 代理）。
// 目的：驗證世紀末邏輯偵探骨架首頁在系統 chromium 下正確渲染、PWA Service Worker 註冊成功。
// 執行前提：`npm run preview -- --port 4173` 已在背景執行，且該埠可存取。
//
// puppeteer-core 取自 /home/pi/WorkDir/browser-tool/node_modules（本 repo 未安裝 puppeteer，
// 依規範不修改 package.json，改以絕對路徑載入）。

import { createRequire } from 'node:module'
import path from 'node:path'

const require = createRequire(import.meta.url)
const puppeteerCorePath = path.join(
  '/home/pi/WorkDir/browser-tool/node_modules/puppeteer-core'
)
const puppeteer = require(puppeteerCorePath)

const BASE_URL = process.env.SMOKE_BASE_URL || 'http://localhost:4173/noir-logic-investigator/'
const SCREENSHOT_DIR =
  '/tmp/claude-1000/-home-pi-WorkDir/bdc864d7-c992-416e-a581-b8b3841876d4/scratchpad/e2e'

const results = []
function report(id, label, pass, detail) {
  results.push({ id, label, pass, detail })
  const mark = pass ? '[O]' : '[X]'
  console.log(`${mark} ${id} ${label}${detail ? ' - ' + detail : ''}`)
}

async function main() {
  const browser = await puppeteer.launch({
    headless: false,
    executablePath: '/usr/bin/chromium-browser',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
    env: { ...process.env, DISPLAY: ':0' },
  })

  const consoleErrors = []
  const pageErrors = []

  try {
    const page = await browser.newPage()

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })
    page.on('pageerror', (err) => {
      pageErrors.push(String(err))
    })

    // a. 開啟頁面，等待網路閒置
    await page.setViewport({ width: 390, height: 844 })
    let gotoOk = true
    let gotoDetail = ''
    try {
      await page.goto(BASE_URL, { waitUntil: 'networkidle0', timeout: 20000 })
    } catch (e) {
      gotoOk = false
      gotoDetail = String(e)
    }
    report('a', `開啟 ${BASE_URL} 並等待網路閒置`, gotoOk, gotoDetail)

    // b. title 與文字內容
    const title = await page.title()
    const bodyText = await page.evaluate(() => document.body.innerText)
    const titleOk = title === '世紀末邏輯偵探'
    report('b-title', `頁面 title 為「世紀末邏輯偵探」`, titleOk, `實際值："${title}"`)
    const hasHeading = bodyText.includes('世紀末邏輯偵探')
    const hasCta = bodyText.includes('開始調查')
    report('b-heading', '頁面文字含「世紀末邏輯偵探」', hasHeading)
    report('b-cta', '頁面文字含「開始調查」', hasCta)

    // c. 主角 SVG 存在且尺寸合理
    const svgHandle = await page.$('#mascot-slot svg')
    let svgOk = false
    let svgDetail = ''
    if (svgHandle) {
      const box = await svgHandle.boundingBox()
      if (box && box.width > 100 && box.height > 100) {
        svgOk = true
        svgDetail = `width=${box.width.toFixed(1)} height=${box.height.toFixed(1)}`
      } else {
        svgDetail = box
          ? `尺寸過小 width=${box.width} height=${box.height}`
          : 'boundingBox 為 null（可能不可見）'
      }
    } else {
      svgDetail = '#mascot-slot svg 找不到'
    }
    report('c', '#mascot-slot svg 存在且寬高皆 > 100px', svgOk, svgDetail)

    // d. body 背景色
    const bgColor = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    const bgOk = bgColor === 'rgb(30, 34, 33)'
    report('d', 'body 背景色為 rgb(30, 34, 33)', bgOk, `實際值：${bgColor}`)

    // e. Service Worker 註冊
    let swOk = false
    let swDetail = ''
    const swDeadline = Date.now() + 15000
    while (Date.now() < swDeadline) {
      const reg = await page.evaluate(async () => {
        if (!('serviceWorker' in navigator)) return null
        const registration = await navigator.serviceWorker.getRegistration()
        if (!registration) return null
        return {
          scope: registration.scope,
          hasActive: !!registration.active,
        }
      })
      if (reg && reg.hasActive) {
        swOk = true
        swDetail = `scope=${reg.scope}`
        break
      }
      await new Promise((r) => setTimeout(r, 500))
    }
    if (!swOk && !swDetail) swDetail = '15 秒內未偵測到 active service worker'
    report('e', 'Service Worker 註冊成功且有 active worker', swOk, swDetail)

    // f. 截圖（手機視口，viewport 已是 390x844）
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'sprint1-home.png'),
      fullPage: true,
    })
    report('f-mobile', '手機視口截圖 (390x844)', true, path.join(SCREENSHOT_DIR, 'sprint1-home.png'))

    await page.setViewport({ width: 1280, height: 800 })
    // 視口切換後等一小段時間讓版面重排穩定
    await new Promise((r) => setTimeout(r, 300))
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'sprint1-home-desktop.png'),
      fullPage: true,
    })
    report(
      'f-desktop',
      '桌面視口截圖 (1280x800)',
      true,
      path.join(SCREENSHOT_DIR, 'sprint1-home-desktop.png')
    )

    // g. 主控台錯誤（排除 favicon 404）
    const relevantConsoleErrors = consoleErrors.filter((t) => !/favicon/i.test(t))
    const relevantPageErrors = pageErrors.filter((t) => !/favicon/i.test(t))
    const gOk = relevantConsoleErrors.length === 0 && relevantPageErrors.length === 0
    report(
      'g',
      '主控台錯誤（排除 favicon 404）應為 0 筆',
      gOk,
      gOk
        ? '0 筆'
        : `console error: ${JSON.stringify(relevantConsoleErrors)}; pageerror: ${JSON.stringify(
            relevantPageErrors
          )}`
    )
    if (consoleErrors.some((t) => /favicon/i.test(t))) {
      console.log('   （備註：偵測到 favicon 相關 console error，已依規則排除，不計入失敗）')
    }
  } finally {
    await browser.close()
  }

  console.log('\n===== 測試結果總表 =====')
  const failed = results.filter((r) => !r.pass)
  for (const r of results) {
    console.log(`${r.pass ? '[O]' : '[X]'} ${r.id}: ${r.label}`)
  }
  console.log(`\n通過 ${results.length - failed.length} / ${results.length}`)
  if (failed.length > 0) {
    console.log('失敗項目：', failed.map((f) => f.id).join(', '))
    process.exitCode = 1
  }
}

main().catch((err) => {
  console.error('測試腳本執行失敗：', err)
  process.exitCode = 1
})
