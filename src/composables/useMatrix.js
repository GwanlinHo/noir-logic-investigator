// 矩陣狀態邏輯（GAME_PLAN_V2.md 2.2、3.1 節）。
// 刻意寫成一組「純函式 + 一個組合式函式」，純函式（buildSubgrids /
// computeDerivedMarks / cellKey / isSubgridComplete 等）不依賴 Vue 或
// Pinia，方便獨立單元測試；useMatrix() 才是接 Vue 反應式狀態與 progress
// store 的組合式函式，供元件使用。

import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import { useProgressStore } from '../stores/progress'

// 類別 id 對應的中文標籤（子矩陣角落格、手機分頁籤用短標）。
const CATEGORY_LABELS = {
  persons: { short: '人', full: '人物' },
  times: { short: '時', full: '時間' },
  locations: { short: '地', full: '地點' },
  items: { short: '物', full: '物品' },
}

export function categoryShortLabel(cat) {
  return CATEGORY_LABELS[cat]?.short ?? cat
}

export function categoryLabel(cat) {
  return CATEGORY_LABELS[cat]?.full ?? cat
}

// cellKey 格式固定為 "catA:valA|catB:valB"（見任務規格）。呼叫端需自行
// 保持 catA/catB 順序與該子矩陣的 subgrid.catA/catB 一致，否則同一格會
// 產生兩把不同的 key。
export function cellKey(catA, valA, catB, valB) {
  return `${catA}:${valA}|${catB}:${valB}`
}

export function parseCellKey(key) {
  const [partA, partB] = key.split('|')
  const sepA = partA.indexOf(':')
  const sepB = partB.indexOf(':')
  return {
    catA: partA.slice(0, sepA),
    valA: partA.slice(sepA + 1),
    catB: partB.slice(0, sepB),
    valB: partB.slice(sepB + 1),
  }
}

// 依 stage 的 matrix_setup 與 grid_mode 計算子矩陣清單（3.1 節）。
// anchored：persons 固定為列（catA），其餘每個類別各自成一個子矩陣（K-1 個）。
// full：所有兩兩配對排成經典階梯，persons 列固定在最左上，之後每一列往右遞延
// 一格（rowBand=i、colIndex=j-1，i<j 為類別在 categories 陣列中的索引）。
export function buildSubgrids(matrixSetup, gridMode) {
  const categories = matrixSetup?.dimensions?.categories ?? []
  const headers = matrixSetup?.headers ?? {}
  const K = categories.length
  const subgrids = []

  if (gridMode === 'full') {
    for (let i = 0; i < K - 1; i++) {
      for (let j = i + 1; j < K; j++) {
        const catA = categories[i]
        const catB = categories[j]
        subgrids.push({
          key: `${catA}:${catB}`,
          catA,
          catB,
          headersA: headers[catA] ?? [],
          headersB: headers[catB] ?? [],
          rowBand: i,
          colIndex: j - 1,
        })
      }
    }
    return subgrids
  }

  // anchored（含教學關的單矩陣、K=2 時只會產生 1 個子矩陣）
  const anchor = categories[0]
  for (let j = 1; j < K; j++) {
    const catB = categories[j]
    subgrids.push({
      key: `${anchor}:${catB}`,
      catA: anchor,
      catB,
      headersA: headers[anchor] ?? [],
      headersB: headers[catB] ?? [],
      rowBand: 0,
      colIndex: j - 1,
    })
  }
  return subgrids
}

// 雙層標記模型（2.2.3 節）：任一格為 2（O）時，同一子矩陣內同行同列的
// 空白格推導為 1（X）。純函式，輸入目前的 subgrids 與 userMarks，回傳全新
// 的 derivedMarks 物件（只包含值為 1 的 key，因此呼叫端可直接整組覆蓋）。
// 只在「同一子矩陣」內推導，不做跨矩陣傳遞（跨矩陣一致性是 Sprint 5 驗證
// 引擎的職責，不屬於這一層）。
export function computeDerivedMarks(subgrids, userMarks) {
  const derived = {}
  for (const sg of subgrids) {
    for (const valA of sg.headersA) {
      for (const valB of sg.headersB) {
        const key = cellKey(sg.catA, valA, sg.catB, valB)
        if (userMarks[key] !== 2) continue

        for (const otherB of sg.headersB) {
          if (otherB === valB) continue
          const k = cellKey(sg.catA, valA, sg.catB, otherB)
          if (userMarks[k] !== 2) derived[k] = 1
        }
        for (const otherA of sg.headersA) {
          if (otherA === valA) continue
          const k = cellKey(sg.catA, otherA, sg.catB, valB)
          if (userMarks[k] !== 2) derived[k] = 1
        }
      }
    }
  }
  return derived
}

// 顯示值 = userMarks 優先，否則 derivedMarks，否則 0（空白）。
export function displayValueOf(userMarks, derivedMarks, key) {
  if (userMarks[key]) return userMarks[key]
  return derivedMarks[key] ?? 0
}

// 判斷某格目前顯示的 X 是否為「系統推導」而非玩家親手點的（畫面上要用較淡
// 的顏色區分，見 2.2.3 節）。
export function isDerivedCellValue(userMarks, derivedMarks, key) {
  return !userMarks[key] && derivedMarks[key] === 1
}

// 純結構性檢查：子矩陣內每行每列是否恰好一個 O。不做答案比對（那是 Sprint 5
// 驗證引擎的職責），僅供教學關判斷「玩家是否已經把矩陣填滿成一個合法排列」。
export function isSubgridComplete(subgrid, getValue) {
  for (const valA of subgrid.headersA) {
    const count = subgrid.headersB.filter(
      (valB) => getValue(cellKey(subgrid.catA, valA, subgrid.catB, valB)) === 2,
    ).length
    if (count !== 1) return false
  }
  for (const valB of subgrid.headersB) {
    const count = subgrid.headersA.filter(
      (valA) => getValue(cellKey(subgrid.catA, valA, subgrid.catB, valB)) === 2,
    ).length
    if (count !== 1) return false
  }
  return true
}

// 組合式函式：接一個 Vue ref/computed 的 stage 物件，管理 userMarks /
// derivedMarks 反應式狀態，並與 progress store 介接自動存檔。
//
// options:
//   progress  - 指定 progress store 實例（測試時可注入假物件，預設用
//               useProgressStore()，需在 Vue 元件 setup 內呼叫）。
//   autoSave  - 是否自動呼叫 progress.saveStageState（預設 true，純邏輯
//               測試可關閉）。
export function useMatrix(stageRef, options = {}) {
  const progress = options.progress ?? useProgressStore()
  const autoSave = options.autoSave !== false

  const stageId = computed(() => stageRef.value?.stage_id ?? null)

  const subgrids = computed(() => {
    const stage = stageRef.value
    if (!stage?.matrix_setup) return []
    return buildSubgrids(stage.matrix_setup, stage.grid_mode)
  })

  const userMarks = reactive({})
  const derivedMarks = reactive({})
  const elapsed = ref(0)

  let timerHandle = null
  let running = false

  function recomputeDerived() {
    const next = computeDerivedMarks(subgrids.value, userMarks)
    for (const k of Object.keys(derivedMarks)) {
      if (!(k in next)) delete derivedMarks[k]
    }
    Object.assign(derivedMarks, next)
  }

  function displayValue(key) {
    return displayValueOf(userMarks, derivedMarks, key)
  }

  function isDerived(key) {
    return isDerivedCellValue(userMarks, derivedMarks, key)
  }

  function persist() {
    if (!autoSave || stageId.value == null) return
    progress.saveStageState(stageId.value, {
      userMarks: { ...userMarks },
      elapsed: elapsed.value,
    })
  }

  // 0 -> 1 -> 2 -> 0 循環，只操作 userMarks（玩家親手點的狀態），
  // 之後整組重算 derivedMarks（見 2.2.3 節，取消/交錯皆天然正確）。
  function cycle(key) {
    const cur = userMarks[key] ?? 0
    const next = (cur + 1) % 3
    if (next === 0) {
      delete userMarks[key]
    } else {
      userMarks[key] = next
    }
    recomputeDerived()
    persist()
  }

  function resetMarks() {
    for (const k of Object.keys(userMarks)) delete userMarks[k]
    recomputeDerived()
    persist()
  }

  function loadFromProgress() {
    for (const k of Object.keys(userMarks)) delete userMarks[k]
    const key = stageId.value != null ? String(stageId.value) : null
    const saved = key ? progress.stage_states?.[key] : null
    if (saved?.userMarks) {
      Object.assign(userMarks, saved.userMarks)
    }
    elapsed.value = saved?.elapsed ?? 0
    recomputeDerived()
  }

  function startTimer() {
    if (running) return
    running = true
    timerHandle = setInterval(() => {
      elapsed.value += 1
    }, 1000)
  }

  function pauseTimer() {
    if (!running) return
    running = false
    if (timerHandle) {
      clearInterval(timerHandle)
      timerHandle = null
    }
    persist()
  }

  watch(stageId, loadFromProgress, { immediate: true })

  onUnmounted(() => {
    pauseTimer()
  })

  return {
    subgrids,
    userMarks,
    derivedMarks,
    displayValue,
    isDerived,
    cycle,
    resetMarks,
    loadFromProgress,
    elapsed,
    startTimer,
    pauseTimer,
  }
}
