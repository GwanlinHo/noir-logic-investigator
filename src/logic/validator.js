// 驗證引擎（GAME_PLAN_V2.md 3.3 節，修訂版五步驟）。
//
// 設計原則：純函式、回傳結構化結果，供 StageView（UI）與單元測試共用。
// 本模組不使用任何 Vue 反應式 API（不 import { ref, reactive... }），只借用
// useMatrix.js 內明確標示「不依賴 Vue / Pinia」的純函式（buildSubgrids /
// cellKey），以及 catalog.js 的 decodeAnswers（取得正確答案務必經此，不可自行
// atob，見 1.3 節防劇透與中文 UTF-8 解碼說明）。
//
// 主入口 validateStage(stage, getValue) 回傳下列其中一種形狀：
//   { status: 'incomplete',   missing }            // O 總數與應有數不符（missing 可為負，代表過多）
//   { status: 'invalid_grid', grids: [subgridKey] }// 某些子矩陣每行每列非恰一個 O
//   { status: 'inconsistent' }                     // 跨矩陣傳遞閉包矛盾（僅 full 模式，不指出格子）
//   { status: 'solved' }                           // 與正解一致
//   { status: 'wrong',        relatedClueIndex }   // 自洽但與正解不符；relatedClueIndex 為與玩家答案
//                                                  //   矛盾的第一條線索的「0-based 索引」（UI 顯示時 +1），
//                                                  //   找不到時為 null
//
// getValue(key) 必須回傳該格目前的「顯示值」（0 空白 / 1 排除X / 2 確認O），
// 即 userMarks 優先、否則 derivedMarks（見 2.2.3 節）。StageView 直接傳入
// matrix.displayValue。

import { buildSubgrids, cellKey } from '../composables/useMatrix'
import { decodeAnswers } from '../stores/catalog'

// 排序維度固定為 times（時間），before 線索的先後以 headers.times 的排列順序為準。
const TIME_CATEGORY = 'times'

function getCategories(stage) {
  return stage?.matrix_setup?.dimensions?.categories ?? []
}

function getHeaders(stage) {
  return stage?.matrix_setup?.headers ?? {}
}

function getN(stage) {
  const dims = stage?.matrix_setup?.dimensions
  if (dims?.elementCount) return dims.elementCount
  // 後備：以第一個類別的 header 長度推算
  const categories = getCategories(stage)
  const headers = getHeaders(stage)
  return headers[categories[0]]?.length ?? 0
}

// 統計所有子矩陣格子中「顯示值為 2（O）」的總數。
function countOs(subgrids, getValue) {
  let total = 0
  for (const sg of subgrids) {
    for (const valA of sg.headersA) {
      for (const valB of sg.headersB) {
        if (getValue(cellKey(sg.catA, valA, sg.catB, valB)) === 2) total += 1
      }
    }
  }
  return total
}

// 子矩陣內合法性：每行（每個 valA）與每列（每個 valB）都必須恰好一個 O。
function findInvalidGrids(subgrids, getValue) {
  const bad = []
  for (const sg of subgrids) {
    let ok = true
    for (const valA of sg.headersA) {
      const rowCount = sg.headersB.filter(
        (valB) => getValue(cellKey(sg.catA, valA, sg.catB, valB)) === 2,
      ).length
      if (rowCount !== 1) {
        ok = false
        break
      }
    }
    if (ok) {
      for (const valB of sg.headersB) {
        const colCount = sg.headersA.filter(
          (valA) => getValue(cellKey(sg.catA, valA, sg.catB, valB)) === 2,
        ).length
        if (colCount !== 1) {
          ok = false
          break
        }
      }
    }
    if (!ok) bad.push(sg.key)
  }
  return bad
}

// 以錨定類別（categories[0]，即 persons）為軸，從「錨定 x 其他類別」的子矩陣讀出
// 每位嫌疑人在各類別的指派值，組成完整的每列指派（rows）。
// step a/b 通過後，每個錨定子矩陣都是一個合法排列，故每位嫌疑人在各類別皆有唯一 O。
function buildRows(stage, subgrids, getValue) {
  const categories = getCategories(stage)
  const headers = getHeaders(stage)
  const anchor = categories[0]
  const rows = headers[anchor].map((personVal) => ({ [anchor]: personVal }))
  const rowByPerson = new Map(rows.map((r) => [r[anchor], r]))

  for (const sg of subgrids) {
    if (sg.catA !== anchor) continue
    for (const personVal of sg.headersA) {
      const row = rowByPerson.get(personVal)
      if (!row) continue
      for (const valB of sg.headersB) {
        if (getValue(cellKey(sg.catA, personVal, sg.catB, valB)) === 2) {
          row[sg.catB] = valB
          break
        }
      }
    }
  }
  return rows
}

// 跨矩陣一致性（僅 full 模式）：以嫌疑人鏈檢查傳遞閉包。
// 對每個「兩個都非錨定類別」的子矩陣（例：時間 x 地點），每位嫌疑人的
// (該類別指派值 X, 另一類別指派值 Y) 這一格都必須是 O；否則代表
// 「A-X、A-Y 皆成立卻 X-Y 不成立」的傳遞矛盾。回傳 true 表示一致。
function isCrossConsistent(stage, subgrids, rows, getValue) {
  const categories = getCategories(stage)
  const anchor = categories[0]
  for (const sg of subgrids) {
    if (sg.catA === anchor || sg.catB === anchor) continue
    for (const row of rows) {
      const valX = row[sg.catA]
      const valY = row[sg.catB]
      if (valX == null || valY == null) continue
      if (getValue(cellKey(sg.catA, valX, sg.catB, valY)) !== 2) return false
    }
  }
  return true
}

function normalizeVal(v) {
  return v == null ? '' : String(v).trim()
}

// 將玩家的 rows 與解碼後的 answers 正規化比對，全部一致回傳 true。
function matchesAnswers(stage, rows) {
  const answers = decodeAnswers(stage)
  if (!Array.isArray(answers)) return null // 無正解可比對，交由呼叫端後備處理
  const categories = getCategories(stage)
  const anchor = categories[0]

  const answerByPerson = new Map(answers.map((a) => [normalizeVal(a[anchor]), a]))
  for (const row of rows) {
    const ans = answerByPerson.get(normalizeVal(row[anchor]))
    if (!ans) return false
    for (const cat of categories) {
      if (normalizeVal(row[cat]) !== normalizeVal(ans[cat])) return false
    }
  }
  return true
}

// 判斷某條線索的結構化條件是否「與玩家目前的 rows 指派矛盾（被違反）」。
// 回傳 true 表示違反。無法評估（缺欄位、缺時間維度）時保守回傳 false。
function findRow(rows, cat, val) {
  return rows.find((r) => normalizeVal(r[cat]) === normalizeVal(val))
}

function clueViolated(cond, stage, rows) {
  if (!cond) return false
  const headers = getHeaders(stage)

  if (cond.op === 'link') {
    const row = findRow(rows, cond.a.cat, cond.a.val)
    if (!row) return false
    return normalizeVal(row[cond.b.cat]) !== normalizeVal(cond.b.val)
  }

  if (cond.op === 'neg') {
    const row = findRow(rows, cond.a.cat, cond.a.val)
    if (!row) return false
    return normalizeVal(row[cond.b.cat]) === normalizeVal(cond.b.val)
  }

  if (cond.op === 'before') {
    const order = headers[TIME_CATEGORY]
    if (!Array.isArray(order)) return false
    const rowA = findRow(rows, cond.a.cat, cond.a.val)
    const rowB = findRow(rows, cond.b.cat, cond.b.val)
    if (!rowA || !rowB) return false
    const idxA = order.indexOf(rowA[TIME_CATEGORY])
    const idxB = order.indexOf(rowB[TIME_CATEGORY])
    if (idxA < 0 || idxB < 0) return false
    let satisfied = idxA < idxB
    if (cond.steps != null) satisfied = satisfied && idxB - idxA === cond.steps
    return !satisfied
  }

  return false
}

// 找出與玩家答案矛盾的第一條線索索引（0-based），供第 3 次錯誤後點名。找不到回 null。
function firstViolatedClueIndex(stage, rows) {
  const clues = stage?.clues ?? []
  for (let i = 0; i < clues.length; i++) {
    if (clueViolated(clues[i].cond, stage, rows)) return i
  }
  return null
}

// 主入口。依 3.3 節五步驟依序檢查，任一步不過即回傳對應結構，不再往下。
export function validateStage(stage, getValue) {
  if (!stage?.matrix_setup) {
    return { status: 'incomplete', missing: 0 }
  }

  const subgrids = buildSubgrids(stage.matrix_setup, stage.grid_mode)
  const N = getN(stage)
  const expectedO = subgrids.length * N

  // a. 完整性：O 總數必須等於「子矩陣數 x N」。
  const actualO = countOs(subgrids, getValue)
  if (actualO !== expectedO) {
    return { status: 'incomplete', missing: expectedO - actualO }
  }

  // b. 子矩陣內合法性：每行每列恰一個 O。
  const invalidGrids = findInvalidGrids(subgrids, getValue)
  if (invalidGrids.length > 0) {
    return { status: 'invalid_grid', grids: invalidGrids }
  }

  // 到此每個子矩陣皆為合法排列，可安全組出每列的完整指派。
  const rows = buildRows(stage, subgrids, getValue)

  // c. 跨矩陣一致性（僅 full 模式）：傳遞閉包矛盾則回報內部矛盾，不指出格子。
  if (stage.grid_mode === 'full' && !isCrossConsistent(stage, subgrids, rows, getValue)) {
    return { status: 'inconsistent' }
  }

  // d. 答案比對：與 decodeAnswers(stage) 正規化比對。
  const matched = matchesAnswers(stage, rows)
  if (matched === true) return { status: 'solved' }
  if (matched === null) {
    // 無正解可比對時的後備：以線索是否全部自洽判定（正常題庫不會走到這裡）。
    return firstViolatedClueIndex(stage, rows) === null
      ? { status: 'solved' }
      : { status: 'wrong', relatedClueIndex: firstViolatedClueIndex(stage, rows) }
  }

  return { status: 'wrong', relatedClueIndex: firstViolatedClueIndex(stage, rows) }
}

// 供測試與 UI 需要時單獨取用的小工具（皆為純函式，不改變狀態）。
export const _internals = {
  countOs,
  findInvalidGrids,
  buildRows,
  isCrossConsistent,
  matchesAnswers,
  clueViolated,
  firstViolatedClueIndex,
}
