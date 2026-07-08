import { defineStore } from 'pinia'
import { reactive, toRefs, watch } from 'vue'

// localStorage 進度儲存，schema 見 GAME_PLAN_V2.md 6.2 節。
const STORAGE_KEY = 'noir_progress_v1'
const BACKUP_KEY = 'noir_progress_backup'
const SCHEMA_VERSION = 1
const SAVE_DEBOUNCE_MS = 300

function defaultProgress() {
  return {
    schema_version: SCHEMA_VERSION,
    partner_name: null,
    tutorial_done: false,
    // 各難度已解鎖的關卡「序數」（該難度題庫陣列中的第幾關，從 1 起算，
    // 0 代表尚未破任何一關，仍可玩第 1 關）。教學關獨立以 tutorial_done 記錄。
    unlocked: { easy: 0, medium: 0, hard: 0 },
    stage_states: {},
    cards: [],
    streak: { last_clear_date: null, days: 0 },
  }
}

function safeGetItem(key) {
  try {
    return window.localStorage.getItem(key)
  } catch (err) {
    // localStorage 不可用（隱私瀏覽模式等），視為沒有存檔
    return null
  }
}

function safeSetItem(key, value) {
  try {
    window.localStorage.setItem(key, value)
  } catch (err) {
    // 寫入失敗（容量滿、隱私模式等）不可讓例外外洩到呼叫端，靜默略過即可，
    // 頂多是這次沒存到，不影響遊戲繼續進行
  }
}

// 讀取並校驗存檔。JSON.parse 失敗或 schema_version 缺失／不符，一律視為壞檔：
// 先把原始內容備份到 noir_progress_backup，再回退預設值，確保任何情況下
// 都不會讓例外往外拋、也不會讓小孩的進度無聲消失（見 6.2 節）。
function loadFromStorage() {
  const raw = safeGetItem(STORAGE_KEY)
  if (!raw) return defaultProgress()

  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch (err) {
    safeSetItem(BACKUP_KEY, raw)
    return defaultProgress()
  }

  if (!parsed || typeof parsed !== 'object' || parsed.schema_version !== SCHEMA_VERSION) {
    safeSetItem(BACKUP_KEY, raw)
    return defaultProgress()
  }

  // 與預設值合併，補齊日後新增但舊存檔沒有的欄位，避免畫面因缺欄位而出錯
  const def = defaultProgress()
  return {
    ...def,
    ...parsed,
    unlocked: { ...def.unlocked, ...(parsed.unlocked && typeof parsed.unlocked === 'object' ? parsed.unlocked : {}) },
    streak: { ...def.streak, ...(parsed.streak && typeof parsed.streak === 'object' ? parsed.streak : {}) },
    stage_states:
      parsed.stage_states && typeof parsed.stage_states === 'object' ? parsed.stage_states : {},
    cards: Array.isArray(parsed.cards) ? parsed.cards : [],
  }
}

export const useProgressStore = defineStore('progress', () => {
  const state = reactive(loadFromStorage())

  let saveTimer = null
  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      safeSetItem(STORAGE_KEY, JSON.stringify(state))
      saveTimer = null
    }, SAVE_DEBOUNCE_MS)
  }

  // 任何 mutation 後 debounce 300ms 寫回 localStorage，避免每點一格就寫一次硬碟
  watch(state, scheduleSave, { deep: true })

  function setPartnerName(name) {
    state.partner_name = name
  }

  function markTutorialDone() {
    state.tutorial_done = true
  }

  // 儲存單一關卡的即時作答狀態（矩陣標記、計時、提示與錯誤提交次數），
  // 與 markStageCleared 分開是因為矩陣元件（Sprint 4/5）會在遊玩過程中
  // 頻繁呼叫此函式自動存檔，不代表過關。
  function saveStageState(stageId, partialState) {
    const key = String(stageId)
    const prev =
      state.stage_states[key] ??
      { userMarks: {}, elapsed: 0, hints_used: 0, wrong_submits: 0, cleared: false }
    state.stage_states[key] = { ...prev, ...partialState }
  }

  // 標記關卡過關：寫入 cleared、依難度推進 unlocked 序數（只前進不後退）、
  // 更新連續破案天數。stats 可包含 stageOrdinal（此關在該難度題庫中的序數，
  // 從 1 起算）；未提供時以目前 unlocked 值 +1 遞增，適用於循序破關的一般情況。
  function markStageCleared(stageId, difficulty, stats = {}) {
    saveStageState(stageId, { ...stats, cleared: true })

    if (difficulty === 'tutorial') {
      state.tutorial_done = true
    } else if (Object.prototype.hasOwnProperty.call(state.unlocked, difficulty)) {
      const ordinal = stats.stageOrdinal ?? state.unlocked[difficulty] + 1
      if (ordinal > state.unlocked[difficulty]) {
        state.unlocked[difficulty] = ordinal
      }
    }

    const today = new Date().toISOString().slice(0, 10)
    if (state.streak.last_clear_date !== today) {
      const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
      state.streak.days = state.streak.last_clear_date === yesterdayStr ? state.streak.days + 1 : 1
      state.streak.last_clear_date = today
    }
  }

  // 清空全部進度並回退到全新存檔（例如換手足遊玩、測試用）
  function resetAll() {
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
    Object.assign(state, defaultProgress())
  }

  return {
    ...toRefs(state),
    setPartnerName,
    markTutorialDone,
    saveStageState,
    markStageCleared,
    resetAll,
  }
})
