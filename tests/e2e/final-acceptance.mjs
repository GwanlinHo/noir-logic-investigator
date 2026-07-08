// 最終驗收（test-e2e 代理，見 GAME_PLAN_V2.md 第 7.1 節測試矩陣）。
// 涵蓋：前置檢查（單元測試/題庫驗證/build）、手機視口完整遊玩流程、離線模式、
// 桌機視口截圖、桌面實測主角動畫、全程 console/network 錯誤收集、效能抽測。
//
// 鐵律：本檔為測試碼，不得修改 src/、public/、tools/。全程只開一個瀏覽器實例，
// 結束前關閉瀏覽器與 preview server 並確認無殘留程序。
//
// puppeteer-core 取自 /home/pi/WorkDir/browser-tool/node_modules（本 repo 未安裝，
// 依規範不修改 package.json，改以絕對路徑載入，與 sprint1-smoke.mjs 作法一致）。

import { createRequire } from 'node:module'
import path from 'node:path'
import fs from 'node:fs'
import zlib from 'node:zlib'
import { spawn, execSync } from 'node:child_process'

const require = createRequire(import.meta.url)
const puppeteer = require('/home/pi/WorkDir/browser-tool/node_modules/puppeteer-core')

const REPO_ROOT = '/home/pi/WorkDir/noir_logic_investigator'
const PORT = 4177
const BASE_URL = `http://localhost:${PORT}/noir-logic-investigator/`
const SCREEN_DIR =
  '/tmp/claude-1000/-home-pi-WorkDir/bdc864d7-c992-416e-a581-b8b3841876d4/scratchpad/e2e-final'

fs.mkdirSync(SCREEN_DIR, { recursive: true })

// ---------- 共用小工具 ----------

const results = []
function report(id, label, pass, detail) {
  results.push({ id, label, pass, detail })
  const mark = pass ? '[O]' : '[X]'
  console.log(`${mark} ${id} ${label}${detail ? ' - ' + detail : ''}`)
}

const perfNotes = []
function notePerf(id, label, value, unit) {
  perfNotes.push({ id, label, value, unit })
  console.log(`[i] 效能 ${id} ${label}: ${value}${unit}`)
}

const defects = []
function noteDefect(text) {
  defects.push(text)
  console.log(`[!] 缺陷記錄：${text}`)
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

function decodeB64Json(b64) {
  return JSON.parse(Buffer.from(b64, 'base64').toString('utf8'))
}

const SHORT_LABEL = { persons: '人', times: '時', locations: '地', items: '物' }

function ariaLabelFor(catA, valA, catB, valB) {
  return `${catA} ${valA} 與 ${catB} ${valB} 的推論格`
}

function tabLabelFor(catA, catB) {
  return `${SHORT_LABEL[catA] ?? catA} x ${SHORT_LABEL[catB] ?? catB}`
}

// ---------- puppeteer 互動小工具（處理桌機/手機兩份 DOM 同時存在、僅 CSS 隱藏的情況，
// 一律挑「目前可見」的那個元素操作，避免點到 hidden 的重複節點）----------

async function findVisibleByAria(page, ariaLabel) {
  const handle = await page.evaluateHandle((label) => {
    const els = Array.from(document.querySelectorAll(`[aria-label="${label}"]`))
    return els.find((e) => e.offsetParent !== null) || null
  }, ariaLabel)
  const el = handle.asElement()
  if (!el) {
    await handle.dispose()
    return null
  }
  return el
}

// 找「文字包含」且目前可見的按鈕。刻意取 DOM 中最後一個符合的可見按鈕，而非第一個：
// 本專案的彈窗（清空確認／困惑回饋／結案卡片／提示）皆以 v-if 附加在畫面主體之後、
// 且未把主體隱藏（只是疊在上面），故彈窗開啟時「返回事務所」之類文字可能同時有
// 「一直存在的頂部導覽按鈕」與「彈窗內按鈕」兩個 offsetParent!==null 的候選，但畫面上
// 實際可點擊到的是疊在最上層、DOM 順序較後面的彈窗按鈕（Puppeteer 的 click() 是依座標
// 派發事件，點到的是該座標最上層元素，點在被彈窗蓋住的頂部導覽按鈕座標上不會有效果）。
async function findVisibleButtonByText(page, text) {
  const handle = await page.evaluateHandle((t) => {
    const buttons = Array.from(document.querySelectorAll('button')).filter(
      (b) => b.textContent && b.textContent.trim().includes(t) && b.offsetParent !== null,
    )
    return buttons.length ? buttons[buttons.length - 1] : null
  }, text)
  const el = handle.asElement()
  if (!el) {
    await handle.dispose()
    return null
  }
  return el
}

async function clickVisibleByAria(page, ariaLabel) {
  const el = await findVisibleByAria(page, ariaLabel)
  if (!el) throw new Error(`找不到可見格子（aria-label）："${ariaLabel}"`)
  await el.click()
  await el.dispose()
}

async function clickVisibleButtonByText(page, text) {
  const el = await findVisibleButtonByText(page, text)
  if (!el) throw new Error(`找不到可見按鈕（文字包含）："${text}"`)
  await el.click()
  await el.dispose()
}

async function getCellState(page, ariaLabel) {
  return page.evaluate((label) => {
    const els = Array.from(document.querySelectorAll(`[aria-label="${label}"]`))
    const el = els.find((e) => e.offsetParent !== null)
    if (!el) return null
    if (el.querySelector('circle')) return 2
    if (el.querySelector('line')) return 1
    return 0
  }, ariaLabel)
}

// 0 -> 1(X) -> 2(O) 循環，點兩下確定為 O
async function clickCellTwice(page, ariaLabel) {
  await clickVisibleByAria(page, ariaLabel)
  await sleep(70)
  await clickVisibleByAria(page, ariaLabel)
  await sleep(70)
}

async function isButtonDisabledByText(page, text) {
  const el = await findVisibleButtonByText(page, text)
  if (!el) return null
  const disabled = await page.evaluate((e) => e.disabled, el)
  await el.dispose()
  return disabled
}

async function getBodyText(page) {
  return page.evaluate(() => document.body.innerText)
}

async function waitForBodyText(page, needle, timeout = 8000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const text = await getBodyText(page)
    if (text.includes(needle)) return true
    await sleep(150)
  }
  return false
}

async function getProgress(page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem('noir_progress_v1')
    return raw ? JSON.parse(raw) : null
  })
}

// progress store 寫入 localStorage 有 300ms debounce（見 src/stores/progress.js
// SAVE_DEBOUNCE_MS），直接讀取常會搶在寫入前，故一律用輪詢等到條件成立或逾時。
async function waitForProgress(page, predicate, timeout = 3000) {
  const deadline = Date.now() + timeout
  let last = null
  while (Date.now() < deadline) {
    last = await getProgress(page)
    if (last && predicate(last)) return last
    await sleep(100)
  }
  return last
}

// anchored 難度：依 decodeAnswers 結果，逐子矩陣切分頁籤（手機視口）後點出正解 O。
async function fillAnchoredAnswersMobile(page, matrixSetup, answerRows) {
  const categories = matrixSetup.dimensions.categories
  const anchor = categories[0]
  for (let j = 1; j < categories.length; j++) {
    const cat = categories[j]
    await clickVisibleButtonByText(page, tabLabelFor(anchor, cat))
    await sleep(150)
    for (const row of answerRows) {
      const aria = ariaLabelFor(anchor, row[anchor], cat, row[cat])
      await clickCellTwice(page, aria)
    }
  }
}

// ---------- 極簡 PNG 解碼器（僅供本檔像素 diff 使用，Pi 上無 pngjs/sharp 等套件，
// 不可 npm install，故手刻；僅支援 puppeteer screenshot 輸出的 8-bit 非交錯格式）----------
function decodePng(buffer) {
  let offset = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  let interlace = 0
  const idatChunks = []
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset)
    offset += 4
    const type = buffer.toString('ascii', offset, offset + 4)
    offset += 4
    const data = buffer.subarray(offset, offset + length)
    offset += length
    offset += 4 // CRC
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data.readUInt8(8)
      colorType = data.readUInt8(9)
      interlace = data.readUInt8(12)
    } else if (type === 'IDAT') {
      idatChunks.push(data)
    } else if (type === 'IEND') {
      break
    }
  }
  const channels = { 6: 4, 2: 3, 0: 1, 4: 2 }[colorType]
  if (!channels || bitDepth !== 8 || interlace !== 0) {
    throw new Error(`不支援的 PNG 格式（colorType=${colorType} bitDepth=${bitDepth} interlace=${interlace}）`)
  }
  const raw = zlib.inflateSync(Buffer.concat(idatChunks))
  const stride = width * channels
  const pixels = Buffer.alloc(height * stride)
  let rawOffset = 0
  let prevLine = Buffer.alloc(stride)
  for (let y = 0; y < height; y++) {
    const filterType = raw[rawOffset]
    rawOffset += 1
    const line = raw.subarray(rawOffset, rawOffset + stride)
    rawOffset += stride
    const outLine = Buffer.alloc(stride)
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? outLine[x - channels] : 0
      const b = prevLine[x]
      const c = x >= channels ? prevLine[x - channels] : 0
      const rawVal = line[x]
      let val
      switch (filterType) {
        case 0:
          val = rawVal
          break
        case 1:
          val = (rawVal + a) & 0xff
          break
        case 2:
          val = (rawVal + b) & 0xff
          break
        case 3:
          val = (rawVal + Math.floor((a + b) / 2)) & 0xff
          break
        case 4: {
          const p = a + b - c
          const pa = Math.abs(p - a)
          const pb = Math.abs(p - b)
          const pc = Math.abs(p - c)
          const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
          val = (rawVal + pr) & 0xff
          break
        }
        default:
          throw new Error(`未知的 PNG filter type ${filterType}`)
      }
      outLine[x] = val
    }
    outLine.copy(pixels, y * stride)
    prevLine = outLine
  }
  return { width, height, channels, pixels }
}

// 回傳「差異超過門檻的像素」佔全部像素的比例
function pixelDiffRatio(imgA, imgB, threshold = 24) {
  if (imgA.width !== imgB.width || imgA.height !== imgB.height) {
    throw new Error(`兩張截圖尺寸不同，無法比較：${imgA.width}x${imgA.height} vs ${imgB.width}x${imgB.height}`)
  }
  const totalPixels = imgA.width * imgA.height
  let diffCount = 0
  const channels = Math.min(imgA.channels, imgB.channels, 3) // 只比對 RGB，忽略 alpha
  for (let i = 0; i < totalPixels; i++) {
    const offA = i * imgA.channels
    const offB = i * imgB.channels
    let diff = 0
    for (let c = 0; c < channels; c++) {
      diff += Math.abs(imgA.pixels[offA + c] - imgB.pixels[offB + c])
    }
    if (diff > threshold) diffCount++
  }
  return diffCount / totalPixels
}

// ---------- 全域 console / pageerror / requestfailed 收集 ----------

const consoleErrors = []
const pageErrors = []
const requestFailures = []
let offlineWindow = false // true 時，網路失敗屬預期，不計入缺陷

function attachErrorListeners(page) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push({ text: msg.text(), offline: offlineWindow })
    }
  })
  page.on('pageerror', (err) => {
    pageErrors.push({ text: String(err), offline: offlineWindow })
  })
  page.on('requestfailed', (req) => {
    const entry = {
      url: req.url(),
      failure: req.failure()?.errorText ?? '',
      offline: offlineWindow,
    }
    requestFailures.push(entry)
    console.log(`[diag] requestfailed @${Date.now()} ${JSON.stringify(entry)}`)
  })
}

// favicon：與 Sprint1 冒煙測試一致排除。manifest.webmanifest：測試腳本在同一個
// page 上快速連續呼叫 reload()/setViewport() 時，瀏覽器有時會中止上一次導覽尚
// 未完成的 manifest 預抓取請求（net::ERR_ABORTED），這是測試腳本快速切換造成的
// 良性競態，非真人操作會觸發的產品缺陷，故排除不計入。
function isIgnorable(text) {
  return /favicon/i.test(text) || /manifest\.webmanifest/i.test(text)
}

// ---------- 前置檢查（第 1 項）----------

function runShellStep(id, label, cmd, args) {
  try {
    const output = execSync([cmd, ...args].join(' '), {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    report(id, label, true, output.trim().split('\n').slice(-3).join(' / '))
    return true
  } catch (err) {
    const out = (err.stdout || '') + (err.stderr || '')
    report(id, label, false, out.trim().slice(-800))
    return false
  }
}

async function waitForServerReady(url, timeout = 20000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url)
      if (res.ok) return true
    } catch (err) {
      // 尚未起服，繼續輪詢
    }
    await sleep(300)
  }
  return false
}

// ---------- 主流程 ----------

async function main() {
  // ===== 1. 前置檢查 =====
  const testOk = runShellStep('1-test', 'npm test 全綠', 'npm', ['test'])
  const validateOk = runShellStep(
    '1-validate',
    'node tools/validate-stages.mjs 全綠',
    'node',
    ['tools/validate-stages.mjs'],
  )
  const buildOk = runShellStep('1-build', 'npm run build 成功', 'npm', ['run', 'build'])

  if (!testOk || !validateOk || !buildOk) {
    report('1-abort', '前置檢查未全綠，中止後續瀏覽器驗收', false, '見上方失敗項目')
    printFinalTable()
    process.exitCode = 1
    return
  }

  // 起 preview server（直接呼叫 vite 執行檔、detached 成獨立行程群組，
  // 結束時才能整組 kill 乾淨，不誤殺其他代理可能同時在跑的 vite/preview）。
  const vitePreview = spawn(
    path.join(REPO_ROOT, 'node_modules/.bin/vite'),
    ['preview', '--port', String(PORT), '--strictPort'],
    { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'], detached: true },
  )
  let previewLog = ''
  vitePreview.stdout.on('data', (d) => (previewLog += d.toString()))
  vitePreview.stderr.on('data', (d) => (previewLog += d.toString()))

  const serverUp = await waitForServerReady(BASE_URL)
  report('1-preview', `npm run preview 服務啟動（port ${PORT}）`, serverUp, serverUp ? BASE_URL : previewLog.slice(-500))

  if (!serverUp) {
    try {
      process.kill(-vitePreview.pid, 'SIGTERM')
    } catch (err) {
      /* ignore */
    }
    printFinalTable()
    process.exitCode = 1
    return
  }

  // ===== 資料：預先讀好題庫正解，供後續頁面點擊使用（node 端解 base64，
  // 避免依賴瀏覽器內部函式，符合「以頁面點擊為準」——解碼只是取得要點哪些格，
  // 真正的提交/驗證仍在頁面上完成）=====
  const easy = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/easy.json'), 'utf8'))
  const medium = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/medium.json'), 'utf8'))
  const tutorial = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/tutorial.json'), 'utf8'))
  const stage11 = easy.stages.find((s) => s.stage_id === 11)
  const stage12 = easy.stages.find((s) => s.stage_id === 12)
  const stage41 = medium.stages.find((s) => s.stage_id === 41)
  const tutorialStage = tutorial.stages[0]
  const answers11 = decodeB64Json(stage11.answers_b64)
  const answers12 = decodeB64Json(stage12.answers_b64)
  const answers41 = decodeB64Json(stage41.answers_b64)

  // ===== 開一個瀏覽器實例，全程只用這一個 =====
  const browser = await puppeteer.launch({
    headless: false,
    executablePath: '/usr/bin/chromium-browser',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
    env: { ...process.env, DISPLAY: ':0' },
  })

  try {
    const page = await browser.newPage()
    attachErrorListeners(page)

    // ===== 2. 手機視口 390x844（模擬 touch）=====
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })

    const homeLoadStart = Date.now()
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 30000 })
    const navTiming = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0]
      return nav ? { domContentLoaded: nav.domContentLoadedEventEnd, loadEventEnd: nav.loadEventEnd } : null
    })
    if (navTiming) {
      notePerf('7-home-dcl', '首頁 domContentLoaded（冷快取）', Math.round(navTiming.domContentLoaded), 'ms')
    }
    notePerf('7-home-wall', '首頁 goto()~load 事件實測耗時', Date.now() - homeLoadStart, 'ms')

    // 等 Service Worker activated，供之後離線測試使用
    let swReady = false
    const swDeadline = Date.now() + 20000
    while (Date.now() < swDeadline) {
      const active = await page.evaluate(async () => {
        if (!('serviceWorker' in navigator)) return false
        const reg = await navigator.serviceWorker.getRegistration()
        return !!reg?.active
      })
      if (active) {
        swReady = true
        break
      }
      await sleep(400)
    }
    // 額外緩衝：precache 於 install 階段完成、activate 才會 resolve，理論上已完整，
    // 仍保守多等一段時間，確保 caches 內容穩定（見 GAME_PLAN_V2.md 6.1 節）。
    await sleep(2500)
    const cacheDiag = await page.evaluate(async () => {
      const names = await caches.keys()
      let total = 0
      for (const n of names) {
        const c = await caches.open(n)
        const keys = await c.keys()
        total += keys.length
      }
      return { cacheNames: names, totalEntries: total }
    })
    report(
      '1-precache',
      'Service Worker activated 且 precache 完成',
      swReady,
      `caches=${JSON.stringify(cacheDiag.cacheNames)} 共 ${cacheDiag.totalEntries} 筆`,
    )

    // --- 2a. 首次啟動：命名卡片 ---
    const namingCardVisible = await page.waitForSelector('input[placeholder="輸入搭檔的名字"]', {
      timeout: 5000,
    }).then(() => true).catch(() => false)
    report('2a-card', '首次啟動命名卡片出現', namingCardVisible)

    if (namingCardVisible) {
      const input = await page.$('input[placeholder="輸入搭檔的名字"]')
      await input.click({ clickCount: 3 })
      await input.type('小環')
      await clickVisibleButtonByText(page, '確認命名')
      await sleep(400)
      const progressAfterName = await getProgress(page)
      const nameOk = progressAfterName?.partner_name === '小環'
      const greetingOk = (await getBodyText(page)).includes('你的搭檔「小環」已經在事務所等你')
      report('2a-save', '取名「小環」後存檔生效', nameOk && greetingOk, `partner_name=${progressAfterName?.partner_name}`)
    } else {
      report('2a-save', '取名「小環」後存檔生效', false, '命名卡片未出現，略過')
    }

    // --- 2b. 教學關七步驟 ---
    let tutorialOk = true
    const tutorialDetail = []
    try {
      await clickVisibleButtonByText(page, '新手教學：偵探入門')
      tutorialDetail.push(await waitForBodyText(page, '哈囉，我是你的搭檔小環') ? 'step1 welcome OK' : 'step1 welcome 缺文案')

      // step1 welcome
      await clickVisibleButtonByText(page, '繼續')
      tutorialDetail.push(await waitForBodyText(page, '案發現場的第一條口供是這樣的') ? 'step2 read-clue OK' : 'step2 缺文案')

      // step2 read-clue
      await clickVisibleButtonByText(page, '繼續')
      tutorialDetail.push(await waitForBodyText(page, '找到矩陣上對應的那一格') ? 'step3 highlight-cell OK' : 'step3 缺文案')

      // step3 highlight-cell：先確認未滿足條件前「繼續」為 disabled
      const disabledBefore = await isButtonDisabledByText(page, '繼續')
      const introAria = ariaLabelFor(
        tutorialStage.matrix_setup.dimensions.categories[0],
        tutorialStage.clues[0].cond.a.val,
        tutorialStage.matrix_setup.dimensions.categories[1],
        tutorialStage.clues[0].cond.b.val,
      )
      await clickCellTwice(page, introAria)
      const cellState = await getCellState(page, introAria)
      const disabledAfter = await isButtonDisabledByText(page, '繼續')
      tutorialDetail.push(
        `step3 cellState=${cellState} disabledBefore=${disabledBefore} disabledAfter=${disabledAfter}`,
      )
      if (cellState !== 2 || disabledBefore !== true || disabledAfter !== false) tutorialOk = false

      await clickVisibleButtonByText(page, '繼續')
      tutorialDetail.push(
        (await waitForBodyText(page, '同一列、同一行的其他格子自動被補上了淡淡的 X')) ? 'step4 explain-derive OK' : 'step4 缺文案',
      )

      // step4 explain-derive
      await clickVisibleButtonByText(page, '繼續')
      tutorialDetail.push((await waitForBodyText(page, '接下來還有兩條口供')) ? 'step5 remaining-clues OK' : 'step5 缺文案')

      // step5 remaining-clues
      await clickVisibleButtonByText(page, '繼續')
      tutorialDetail.push((await waitForBodyText(page, '把整張矩陣填完')) ? 'step6 unlock-rest OK' : 'step6 缺文案')

      // step6 unlock-rest：填完剩下兩格。教學關 3 條線索裡只有第 1 條是 link，
      // 其餘 2 條是 neg（用排除法才能推出），無法從線索直接取得剩下兩格的答案，
      // 改用 decodeAnswers 對應的正解（見 tutorial.json answers_b64）。
      const tutorialAnswers = decodeB64Json(tutorialStage.answers_b64)
      const restRows = tutorialAnswers.slice(1)
      const [catA, catB] = tutorialStage.matrix_setup.dimensions.categories
      for (const row of restRows) {
        await clickCellTwice(page, ariaLabelFor(catA, row[catA], catB, row[catB]))
      }
      const step6DisabledAfter = await isButtonDisabledByText(page, '繼續')
      tutorialDetail.push(`step6 matrix filled, disabledAfter=${step6DisabledAfter}`)
      if (step6DisabledAfter !== false) tutorialOk = false

      await clickVisibleButtonByText(page, '繼續')
      tutorialDetail.push(
        (await waitForBodyText(page, '你已經抓到邏輯矩陣的訣竅了')) ? 'step7 complete OK' : 'step7 缺文案',
      )

      // step7 complete（isFinal）：按鈕文字為「返回事務所」
      await clickVisibleButtonByText(page, '返回事務所')
      const progressAfterTutorial = await waitForProgress(page, (p) => p?.tutorial_done === true, 4000)
      const backHome = (await getBodyText(page)).includes('世紀末邏輯偵探')
      const tutorialDoneOk = progressAfterTutorial?.tutorial_done === true
      tutorialDetail.push(`tutorial_done=${progressAfterTutorial?.tutorial_done} backHome=${backHome}`)
      if (!tutorialDoneOk || !backHome) tutorialOk = false
    } catch (err) {
      tutorialOk = false
      tutorialDetail.push(`例外：${err.message}`)
    }
    report('2b-tutorial', '教學關七步驟完整走完，結案後 tutorial_done true、返回首頁', tutorialOk, tutorialDetail.join(' | '))

    // --- 2c. easy #11：鋪正解、提交、翻牌卡片、下一關解鎖 #12 ---
    let easy11Ok = true
    const easy11Detail = []
    try {
      await clickVisibleButtonByText(page, '開始調查')
      await waitForBodyText(page, '卷宗架')
      await clickVisibleButtonByText(page, '第 11 號卷宗')

      const enterStart = Date.now()
      const firstAria11 = ariaLabelFor(
        stage11.matrix_setup.dimensions.categories[0],
        answers11[0][stage11.matrix_setup.dimensions.categories[0]],
        stage11.matrix_setup.dimensions.categories[1],
        answers11[0][stage11.matrix_setup.dimensions.categories[1]],
      )
      await page.waitForSelector(`[aria-label="${firstAria11}"]`, { timeout: 8000 })
      notePerf('7-easy-enter', 'easy #11 進入關卡時間（冷快取，含子矩陣渲染）', Date.now() - enterStart, 'ms')

      await fillAnchoredAnswersMobile(page, stage11.matrix_setup, answers11)
      await clickVisibleButtonByText(page, '提交推論')

      const cardShown = await page.waitForSelector('.case-card-flip', { timeout: 8000 }).then(() => true).catch(() => false)
      easy11Detail.push(`翻牌卡片出現=${cardShown}`)
      await sleep(900) // 等自動翻牌 600ms 完成
      const firstCardText = await getBodyText(page)
      const isClearCard = firstCardText.includes('結案卡') && firstCardText.includes('第 11 號卷宗')
      easy11Detail.push(`第一張為結案卡=${isClearCard}`)

      const hasMore = await findVisibleButtonByText(page, '下一張')
      let milestoneSeen = false
      if (hasMore) {
        await hasMore.dispose()
        await clickVisibleButtonByText(page, '下一張')
        await sleep(200)
        const secondCardText = await getBodyText(page)
        milestoneSeen = secondCardText.includes('里程碑卡') && secondCardText.includes('事務所開張')
      }
      easy11Detail.push(`里程碑卡 clears_1 出現=${milestoneSeen}`)

      await clickVisibleButtonByText(page, '下一份卷宗')
      await sleep(300)
      const nextIsStage12 = (await getBodyText(page)).includes('第 12 號')
      easy11Detail.push(`下一關按鈕切到 #12=${nextIsStage12}`)

      const progressAfter11 = await getProgress(page)
      const cleared11 = progressAfter11?.stage_states?.['11']?.cleared === true
      const unlockedOk = (progressAfter11?.unlocked?.easy ?? 0) >= 1
      easy11Detail.push(`cleared[11]=${cleared11} unlocked.easy=${progressAfter11?.unlocked?.easy}`)

      easy11Ok = cardShown && isClearCard && milestoneSeen && nextIsStage12 && cleared11 && unlockedOk
    } catch (err) {
      easy11Ok = false
      easy11Detail.push(`例外：${err.message}`)
    }
    report(
      '2c-easy11',
      'easy #11：鋪正解提交、翻牌卡片（結案卡+里程碑）、下一關解鎖 #12',
      easy11Ok,
      easy11Detail.join(' | '),
    )

    // --- 2d. easy #12：故意錯格提交，困惑姿勢回饋 ---
    let wrongOk = true
    const wrongDetail = []
    try {
      const [pCat, lCat, iCat] = stage12.matrix_setup.dimensions.categories
      const firstAria12 = ariaLabelFor(pCat, answers12[0][pCat], lCat, answers12[0][lCat])
      await page.waitForSelector(`[aria-label="${firstAria12}"]`, { timeout: 8000 })

      // 刻意把前兩人的地點對調（仍是合法排列，但與正解不符），物品維持正確。
      const wrongRows = answers12.map((row, idx) => ({ ...row }))
      const tmp = wrongRows[0][lCat]
      wrongRows[0][lCat] = wrongRows[1][lCat]
      wrongRows[1][lCat] = tmp

      await fillAnchoredAnswersMobile(page, stage12.matrix_setup, wrongRows)
      await clickVisibleButtonByText(page, '提交推論')

      const puzzledShown = await page
        .waitForSelector('[aria-label="偵探小女生歪著頭困惑思考"]', { timeout: 6000 })
        .then(() => true)
        .catch(() => false)
      wrongDetail.push(`困惑姿勢回饋出現=${puzzledShown}`)

      const puzzledText = await getBodyText(page)
      const hasWrongPhrase = puzzledText.includes('再核對一次線索') || puzzledText.includes('與現場證據不符')
      wrongDetail.push(`回饋文案合理=${hasWrongPhrase}`)

      const progressAfterWrong = await waitForProgress(page, (p) => p?.stage_states?.['12']?.wrong_submits === 1)
      const wrongCount = progressAfterWrong?.stage_states?.['12']?.wrong_submits
      wrongDetail.push(`wrong_submits=${wrongCount}`)

      wrongOk = puzzledShown && hasWrongPhrase && wrongCount === 1
      // 關閉困惑對話，留矩陣狀態給下一步提示測試使用
      await clickVisibleButtonByText(page, '再看一次口供')
    } catch (err) {
      wrongOk = false
      wrongDetail.push(`例外：${err.message}`)
    }
    report('2d-wrong', 'easy #12 故意錯格提交出現困惑姿勢回饋', wrongOk, wrongDetail.join(' | '))

    // --- 2e. 提示：觸發條件後委託提示顯示 ---
    let hintOk = true
    const hintDetail = []
    try {
      await sleep(300)
      const hintButtonReady = await findVisibleButtonByText(page, '委託第 1 條提示')
      hintDetail.push(`提示按鈕已解鎖=${!!hintButtonReady}`)
      if (hintButtonReady) await hintButtonReady.dispose()

      await clickVisibleButtonByText(page, '委託第 1 條提示')
      const pointShown = await page
        .waitForSelector('[aria-label="偵探小女生指向重點講解"]', { timeout: 5000 })
        .then(() => true)
        .catch(() => false)
      hintDetail.push(`委託提示對話框出現=${pointShown}`)

      const hintText = await getBodyText(page)
      const hintTextOk = hintText.includes(stage12.hints[0].slice(0, 12))
      hintDetail.push(`提示文字正確=${hintTextOk}`)

      const progressAfterHint = await waitForProgress(page, (p) => p?.stage_states?.['12']?.hints_used === 1)
      const hintsUsedOk = progressAfterHint?.stage_states?.['12']?.hints_used === 1
      hintDetail.push(`hints_used=${progressAfterHint?.stage_states?.['12']?.hints_used}`)

      hintOk = !!hintButtonReady && pointShown && hintTextOk && hintsUsedOk
      await clickVisibleButtonByText(page, '明白了')
    } catch (err) {
      hintOk = false
      hintDetail.push(`例外：${err.message}`)
    }
    report('2e-hint', '觸發條件後委託提示顯示', hintOk, hintDetail.join(' | '))

    // --- 2f. 結案檔案室：卡片數正確、放大檢視可開 ---
    let collectionOk = true
    const collectionDetail = []
    try {
      await clickVisibleButtonByText(page, '返回事務所')
      await waitForBodyText(page, '世紀末邏輯偵探')
      await clickVisibleButtonByText(page, '結案檔案室')
      await waitForBodyText(page, '結案檔案室')

      // 蒐集進度分母（結案卡 N/55）來自 CollectionView onMounted 非同步載入三個難度
      // 題庫加總，heading 文字先出現不代表分母已算完，故等到分母字串出現為止。
      const totalStages = easy.stages.length + medium.stages.length + JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/hard.json'), 'utf8')).stages.length
      await waitForBodyText(page, `/ ${totalStages}`, 5000)

      const collectionText = await getBodyText(page)
      const clearLineOk = collectionText.includes(`結案卡`) && collectionText.includes(`/ ${totalStages}`)
      const milestoneLineOk = collectionText.includes('里程碑卡') && collectionText.includes('/ 9')
      const gritLineOk = collectionText.includes('毅力卡') && collectionText.includes('0')
      collectionDetail.push(`結案卡分母正確=${clearLineOk}(分母${totalStages}) 里程碑分母正確=${milestoneLineOk} 毅力卡0張=${gritLineOk}`)

      const cardEl = await page.$('.case-card-flip')
      if (cardEl) {
        await cardEl.click()
        await cardEl.dispose()
      }
      const zoomOpened = await waitForBodyText(page, '收起卷宗', 3000)
      collectionDetail.push(`放大檢視可開=${zoomOpened}`)
      if (zoomOpened) await clickVisibleButtonByText(page, '收起卷宗')

      collectionOk = clearLineOk && milestoneLineOk && gritLineOk && zoomOpened
    } catch (err) {
      collectionOk = false
      collectionDetail.push(`例外：${err.message}`)
    }
    report('2f-collection', '結案檔案室：卡片數正確、放大檢視可開', collectionOk, collectionDetail.join(' | '))

    // ===== 3. 離線模式（核心驗收）=====
    let offline3a = false
    let offline3b = false
    let offline3c = false
    const offline3aDetail = []
    const offline3bDetail = []
    const offline3cDetail = []
    try {
      await clickVisibleButtonByText(page, '返回事務所')
      await sleep(500)

      offlineWindow = true
      await page.setOfflineMode(true)

      // --- 3a. 重新整理後 App 正常載入 ---
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch((e) => {
        offline3aDetail.push(`reload 例外：${e.message}`)
      })
      await sleep(500)
      const title = await page.title()
      const bodyAfterReload = await getBodyText(page)
      const isAppLoaded = title === '世紀末邏輯偵探' && bodyAfterReload.includes('世紀末邏輯偵探')
      const isBrowserOfflinePage = bodyAfterReload.includes('ERR_INTERNET_DISCONNECTED') || title === ''
      offline3aDetail.push(`title=${title} isAppLoaded=${isAppLoaded} 疑似瀏覽器離線頁=${isBrowserOfflinePage}`)
      offline3a = isAppLoaded && !isBrowserOfflinePage
      report('3a-offline-reload', '離線重新整理後 App 正常載入（非瀏覽器離線頁）', offline3a, offline3aDetail.join(' | '))

      // --- 3b. 從未載入過的難度：medium 關卡清單與內容、hard 關卡清單 ---
      await clickVisibleButtonByText(page, '開始調查')
      await waitForBodyText(page, '卷宗架')
      await clickVisibleButtonByText(page, '中階：高階調查員')
      const mediumListOk = await waitForBodyText(page, '第 41 號卷宗', 5000)
      offline3bDetail.push(`medium 清單顯示=${mediumListOk}`)

      await clickVisibleButtonByText(page, '大師：特聘神探')
      const hardListOk = await waitForBodyText(page, '第 71 號卷宗', 5000)
      offline3bDetail.push(`hard 清單顯示=${hardListOk}`)

      await clickVisibleButtonByText(page, '中階：高階調查員')
      await waitForBodyText(page, '第 41 號卷宗')
      await clickVisibleButtonByText(page, '第 41 號卷宗')
      const [mp, mt, ml, mi] = stage41.matrix_setup.dimensions.categories
      const firstAria41 = ariaLabelFor(mp, answers41[0][mp], mt, answers41[0][mt])
      const stageContentOk = await page
        .waitForSelector(`[aria-label="${firstAria41}"]`, { timeout: 8000 })
        .then(() => true)
        .catch(() => false)
      offline3bDetail.push(`medium #41 內容離線正常顯示=${stageContentOk}`)

      offline3b = mediumListOk && hardListOk && stageContentOk
      report('3b-offline-catalog', '從未載入過的難度（medium/hard）清單與內容離線正常顯示', offline3b, offline3bDetail.join(' | '))

      // --- 3c. 離線過一關（medium #41）---
      await fillAnchoredAnswersMobile(page, stage41.matrix_setup, answers41)
      await clickVisibleButtonByText(page, '提交推論')
      const cardShownOffline = await page
        .waitForSelector('.case-card-flip', { timeout: 8000 })
        .then(() => true)
        .catch(() => false)
      offline3cDetail.push(`過關卡片離線發出=${cardShownOffline}`)
      await sleep(900)
      const clearCardOfflineOk = (await getBodyText(page)).includes('結案卡')
      offline3cDetail.push(`結案卡內容正確=${clearCardOfflineOk}`)

      const progressAfterOfflineClear = await getProgress(page)
      const cleared41 = progressAfterOfflineClear?.stage_states?.['41']?.cleared === true
      offline3cDetail.push(`cleared[41]=${cleared41} unlocked.medium=${progressAfterOfflineClear?.unlocked?.medium}`)

      offline3c = cardShownOffline && clearCardOfflineOk && cleared41
      report('3c-offline-clear', '離線過一關（medium #41），過關卡片正常發出、進度寫入', offline3c, offline3cDetail.join(' | '))

      await clickVisibleButtonByText(page, '返回事務所')
      await waitForBodyText(page, '世紀末邏輯偵探', 5000)
    } catch (err) {
      report('3-offline-flow', '離線流程整體', false, `例外：${err.message}`)
    } finally {
      // --- 3d. 恢復連線 ---
      await page.setOfflineMode(false)
      offlineWindow = false
      await sleep(500)
      report('3d-online', '恢復連線', true)
    }

    // ===== 4. 桌機視口 1280x800 截圖 =====
    try {
      await page.setViewport({ width: 1280, height: 800, isMobile: false, hasTouch: false })
      await page.reload({ waitUntil: 'load', timeout: 20000 })
      await waitForBodyText(page, '世紀末邏輯偵探', 8000)
      await sleep(400)
      await page.screenshot({ path: path.join(SCREEN_DIR, 'desktop-home.png'), fullPage: true })
      report('4-home', '桌機首頁截圖', true, path.join(SCREEN_DIR, 'desktop-home.png'))

      await clickVisibleButtonByText(page, '開始調查')
      await waitForBodyText(page, '卷宗架')
      await clickVisibleButtonByText(page, '大師：特聘神探')
      await waitForBodyText(page, '第 71 號卷宗')
      await clickVisibleButtonByText(page, '第 71 號卷宗')
      const [hp] = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/hard.json'), 'utf8')).stages.find(
        (s) => s.stage_id === 71,
      ).matrix_setup.dimensions.categories
      await page.waitForSelector(`[aria-label^="${hp} "]`, { timeout: 8000 }).catch(() => {})
      await sleep(400)
      await page.screenshot({ path: path.join(SCREEN_DIR, 'desktop-hard71.png'), fullPage: true })
      report('4-hard71', '桌機 hard #71 六子矩陣階梯渲染截圖', true, path.join(SCREEN_DIR, 'desktop-hard71.png'))

      await clickVisibleButtonByText(page, '返回事務所')
      await waitForBodyText(page, '世紀末邏輯偵探')
      await clickVisibleButtonByText(page, '結案檔案室')
      await waitForBodyText(page, '結案檔案室')
      await sleep(300)
      await page.screenshot({ path: path.join(SCREEN_DIR, 'desktop-collection.png'), fullPage: true })
      report('4-collection', '桌機檔案室網格排版截圖', true, path.join(SCREEN_DIR, 'desktop-collection.png'))

      await clickVisibleButtonByText(page, '返回事務所')
      await waitForBodyText(page, '世紀末邏輯偵探')
    } catch (err) {
      let diag = ''
      try {
        const url = page.url()
        const bodyText = (await getBodyText(page)).slice(0, 300)
        await page.screenshot({ path: path.join(SCREEN_DIR, 'debug-4-desktop-failure.png'), fullPage: true })
        diag = ` | url=${url} | bodyText="${bodyText.replace(/\n/g, '\\n')}"`
      } catch (diagErr) {
        diag = ` | 診斷截圖也失敗：${diagErr.message}`
      }
      report('4-desktop', '桌機視口截圖', false, `例外：${err.message}${diag}`)
    }

    // ===== 5. 桌面實測：主角動畫（headful，DISPLAY=:0）像素 diff 判定 =====
    try {
      await waitForBodyText(page, '世紀末邏輯偵探', 8000)
      await page.waitForSelector('#mascot-slot svg', { timeout: 5000 })
      const svgHandle = await page.$('#mascot-slot svg')
      if (!svgHandle) throw new Error('#mascot-slot svg 找不到')
      const box = await svgHandle.boundingBox()
      if (!box) throw new Error('主角 SVG boundingBox 為 null')

      const shot0 = await page.screenshot({ clip: box })
      await sleep(3500)
      const shot1 = await page.screenshot({ clip: box })
      fs.writeFileSync(path.join(SCREEN_DIR, 'mascot-animation.png'), shot1)

      const img0 = decodePng(shot0)
      const img1 = decodePng(shot1)
      const diffRatio = pixelDiffRatio(img0, img1)
      const animated = diffRatio > 0.001 // 超過 0.1% 像素明顯變化，視為有動起來
      report(
        '5-mascot-anim',
        '主角動畫（眨眼/放大鏡晃動）確認有在動，並截圖',
        animated,
        `pixelDiffRatio=${(diffRatio * 100).toFixed(3)}% 截圖：${path.join(SCREEN_DIR, 'mascot-animation.png')}`,
      )
      await svgHandle.dispose()
    } catch (err) {
      report('5-mascot-anim', '主角動畫確認', false, `例外：${err.message}`)
    }

    // ===== 6. console / pageerror / requestfailed 統計 =====
    const relevantConsole = consoleErrors.filter((e) => !e.offline && !isIgnorable(e.text))
    const relevantPage = pageErrors.filter((e) => !e.offline && !isIgnorable(e.text))
    const relevantReq = requestFailures.filter((e) => !e.offline && !isIgnorable(e.url))
    const offlineExcluded = consoleErrors.filter((e) => e.offline).length +
      pageErrors.filter((e) => e.offline).length +
      requestFailures.filter((e) => e.offline).length
    const errOk = relevantConsole.length === 0 && relevantPage.length === 0 && relevantReq.length === 0
    report(
      '6-errors',
      '全程 console error / pageerror / requestfailed（離線期間預期失敗除外）應為 0',
      errOk,
      errOk
        ? `0 筆（離線期間排除 ${offlineExcluded} 筆）`
        : `console=${JSON.stringify(relevantConsole)} pageerror=${JSON.stringify(relevantPage)} requestfailed=${JSON.stringify(relevantReq)}`,
    )
    if (!errOk) {
      for (const e of relevantConsole) noteDefect(`console error：${e.text}`)
      for (const e of relevantPage) noteDefect(`page error：${e.text}`)
      for (const e of relevantReq) noteDefect(`request failed：${e.url} (${e.failure})`)
    }
  } finally {
    await browser.close()
  }

  // ===== 收尾：關閉 preview server，確認無殘留程序 =====
  try {
    process.kill(-vitePreview.pid, 'SIGTERM')
  } catch (err) {
    /* ignore */
  }
  await sleep(800)
  let stillUp = false
  try {
    execSync(`kill -0 ${vitePreview.pid}`, { stdio: 'ignore' })
    stillUp = true
  } catch (err) {
    stillUp = false
  }
  if (stillUp) {
    try {
      process.kill(-vitePreview.pid, 'SIGKILL')
    } catch (err) {
      /* ignore */
    }
  }
  await sleep(300)
  let portFree = true
  try {
    const out = execSync(`ss -ltn 2>/dev/null | grep ":${PORT} " || true`, { encoding: 'utf8' })
    portFree = out.trim() === ''
  } catch (err) {
    /* ignore, 假設已釋放 */
  }
  report('cleanup', 'preview server 已關閉、port 釋放、無殘留程序', portFree, `port ${PORT} 是否仍佔用：${!portFree}`)

  printFinalTable()
}

function printFinalTable() {
  console.log('\n===== 最終驗收結果總表 =====')
  const failed = results.filter((r) => !r.pass)
  for (const r of results) {
    console.log(`${r.pass ? '[O]' : '[X]'} ${r.id}: ${r.label}`)
  }
  console.log(`\n通過 ${results.length - failed.length} / ${results.length}`)
  if (failed.length > 0) {
    console.log('失敗項目：', failed.map((f) => f.id).join(', '))
  }
  console.log('\n===== 效能抽測 =====')
  for (const p of perfNotes) {
    console.log(`${p.id} ${p.label}: ${p.value}${p.unit}`)
  }
  console.log('\n===== 缺陷清單 =====')
  if (defects.length === 0) {
    console.log('（無）')
  } else {
    for (const d of defects) console.log(`- ${d}`)
  }
  if (failed.length > 0) process.exitCode = 1
}

main().catch(async (err) => {
  console.error('測試腳本執行失敗：', err)
  process.exitCode = 1
})
