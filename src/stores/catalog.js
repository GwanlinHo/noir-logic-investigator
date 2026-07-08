import { defineStore } from 'pinia'

// 部署在 GitHub Pages 子路徑（/noir-logic-investigator/），所有題庫路徑一律
// 用 import.meta.env.BASE_URL 拼接，不可寫死 /data/，否則子路徑下會 404
// （見 GAME_PLAN_V2.md 第 1.1、3.2 節）。
const BASE = import.meta.env.BASE_URL

async function fetchJson(path) {
  let res
  try {
    res = await fetch(path)
  } catch (err) {
    throw new Error(`卷宗調閱失敗，可能是離線狀態尚未快取此檔案：${path}`)
  }
  if (!res.ok) {
    throw new Error(`卷宗調閱失敗（HTTP ${res.status}）：${path}`)
  }
  return res.json()
}

export const useCatalogStore = defineStore('catalog', {
  state: () => ({
    index: null, // index.json 內容（三難度分類 + 教學關資訊）
    indexLoading: false,
    indexError: null,
    stagesByDifficulty: {}, // { easy: [stage, ...], medium: [...], hard: [...], tutorial: [...] }
    stagesLoading: {}, // { [difficulty]: boolean }
    stagesError: {}, // { [difficulty]: string | null }
  }),

  getters: {
    // 三個難度 id 列表（不含 tutorial），供難度選擇畫面分頁使用
    difficultyIds(state) {
      return state.index?.categories?.map((c) => c.id) ?? []
    },
  },

  actions: {
    // 載入總索引，結果快取於 store，重複呼叫不重新 fetch
    async loadIndex() {
      if (this.index) return this.index
      this.indexLoading = true
      this.indexError = null
      try {
        const data = await fetchJson(`${BASE}data/index.json`)
        this.index = data
        return data
      } catch (err) {
        this.indexError = err.message || String(err)
        throw err
      } finally {
        this.indexLoading = false
      }
    },

    // 找出某難度對應的題庫檔名（沿用 index.json 的 file_source 欄位）
    _fileSourceFor(difficulty) {
      if (difficulty === 'tutorial') {
        return this.index?.tutorial?.file_source ?? 'tutorial.json'
      }
      const cat = this.index?.categories?.find((c) => c.id === difficulty)
      return cat?.file_source ?? null
    },

    // 載入指定難度的完整題庫（題庫檔頂層是 { difficulty, stages: [...] } 物件，
    // 此處只取出 stages 陣列快取，避免呼叫端各自處理外層結構）
    async loadStages(difficulty) {
      if (this.stagesByDifficulty[difficulty]) {
        return this.stagesByDifficulty[difficulty]
      }
      if (!this.index) {
        await this.loadIndex()
      }
      const source = this._fileSourceFor(difficulty)
      if (!source) {
        const msg = `找不到難度「${difficulty}」對應的卷宗檔案`
        this.stagesError = { ...this.stagesError, [difficulty]: msg }
        throw new Error(msg)
      }

      this.stagesLoading = { ...this.stagesLoading, [difficulty]: true }
      this.stagesError = { ...this.stagesError, [difficulty]: null }
      try {
        const data = await fetchJson(`${BASE}data/${source}`)
        const stages = Array.isArray(data.stages) ? data.stages : []
        this.stagesByDifficulty = { ...this.stagesByDifficulty, [difficulty]: stages }
        return stages
      } catch (err) {
        const msg = err.message || String(err)
        this.stagesError = { ...this.stagesError, [difficulty]: msg }
        throw err
      } finally {
        this.stagesLoading = { ...this.stagesLoading, [difficulty]: false }
      }
    },

    // 在已載入的難度中尋找關卡，未載入則回傳 null（呼叫端須自行先 loadStages
    // 或改用 ensureStage）
    getStage(stageId) {
      const id = Number(stageId)
      for (const stages of Object.values(this.stagesByDifficulty)) {
        const found = stages.find((s) => s.stage_id === id)
        if (found) return found
      }
      return null
    },

    // 依 stage_id 尋找關卡，若尚未載入任何難度則依序嘗試載入直到找到為止
    // （目前 hash 導覽只帶 stage_id，不帶難度，StageView 需要靠此還原案件卷宗）
    async ensureStage(stageId) {
      const existing = this.getStage(stageId)
      if (existing) return existing

      if (!this.index) {
        try {
          await this.loadIndex()
        } catch (err) {
          return null
        }
      }

      const allDifficulties = ['tutorial', ...this.difficultyIds]
      for (const difficulty of allDifficulties) {
        if (this.stagesByDifficulty[difficulty]) continue
        try {
          await this.loadStages(difficulty)
        } catch (err) {
          // 單一難度載入失敗不影響繼續嘗試其他難度
          continue
        }
        const found = this.getStage(stageId)
        if (found) return found
      }
      return null
    },
  },
})

// answers_b64 僅在驗證答案時才呼叫解碼，避免玩家在畫面或原始碼中無意間看到明文
// （見 GAME_PLAN_V2.md 1.3 節「防劇透處理」）。
// 注意：答案文字為中文，不可用 atob() 直接當字串使用（atob 只做 base64 -> 二進位
// latin1 字串轉換，中文會變亂碼），必須先轉成位元組陣列，再用 TextDecoder 以
// UTF-8 解碼。
export function decodeAnswers(stage) {
  if (!stage?.answers_b64) return null
  const binary = atob(stage.answers_b64)
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  const text = new TextDecoder('utf-8').decode(bytes)
  return JSON.parse(text)
}
