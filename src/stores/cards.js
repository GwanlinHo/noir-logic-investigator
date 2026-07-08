import { defineStore } from 'pinia'
import { useProgressStore } from './progress'
import { useCatalogStore } from './catalog'

// 鼓勵卡片系統（GAME_PLAN_V2.md 第 5 章）：訂閱 StageView 過關事件
// （`noir:stage-cleared` 的 detail 形狀，見 Sprint 5 DEVLOG「給 Sprint 6」段落），
// 依規則發卡並寫入 progress.cards（shape 見 6.2 節、5.3 節）。
//
// 部署在 GitHub Pages 子路徑，卡池路徑一律用 import.meta.env.BASE_URL 拼接
// （同 catalog.js 的作法），不可寫死 /cards.json。
const BASE = import.meta.env.BASE_URL

// 近 N 張同類型卡片使用過的 quote_id 需避開，避免鼓勵語太快重複（5.3 節）。
const RECENT_QUOTE_WINDOW = 5

// 里程碑判定用的結案數門檻（5.2 節：第 5/10/20/40 關；另加第 1 關「事務所開張」，
// 對應 cards.json 的 clears_1 卡，讓玩家一過第一關就有里程碑可拿）。
const CLEARS_MILESTONES = [1, 5, 10, 20, 40]

async function fetchJson(path) {
  let res
  try {
    res = await fetch(path)
  } catch (err) {
    throw new Error(`卡池調閱失敗，可能是離線狀態尚未快取此檔案：${path}`)
  }
  if (!res.ok) {
    throw new Error(`卡池調閱失敗（HTTP ${res.status}）：${path}`)
  }
  return res.json()
}

let cardIdSeq = 0
// 卡片 id：時間戳 + 遞增序號，避免同一毫秒內連發兩張卡片（結案卡＋毅力卡）撞號。
function nextCardId() {
  cardIdSeq += 1
  return `card_${Date.now()}_${cardIdSeq}`
}

export const useCardsStore = defineStore('cards', {
  state: () => ({
    pool: null, // cards.json 內容 { clear: [...], grit: [...], milestone: [...] }
    poolLoading: false,
    poolError: null,
  }),

  actions: {
    // 載入卡池，結果快取於 store，重複呼叫不重新 fetch（同 catalog.loadIndex 的作法）
    async loadPool() {
      if (this.pool) return this.pool
      this.poolLoading = true
      this.poolError = null
      try {
        const data = await fetchJson(`${BASE}cards.json`)
        this.pool = data
        return data
      } catch (err) {
        this.poolError = err.message || String(err)
        throw err
      } finally {
        this.poolLoading = false
      }
    },

    // 依「近 N 張同類型卡片」的 quote_id 篩掉候選，若篩到全空（池子太小）則退回整池，
    // 確保任何情況下都拿得到一張卡片，不會因為避重複規則卡死發卡流程。
    _pickQuote(type, progress) {
      const pool = this.pool?.[type]
      if (!Array.isArray(pool) || pool.length === 0) return null
      const recentIds = progress.cards
        .filter((c) => c.type === type && c.quote_id != null)
        .slice(-RECENT_QUOTE_WINDOW)
        .map((c) => c.quote_id)
      const candidates = pool.filter((q) => !recentIds.includes(q.id))
      const usable = candidates.length > 0 ? candidates : pool
      return usable[Math.floor(Math.random() * usable.length)]
    },

    // 已發過的里程碑 key（每個 key 只發一次，見 5.2 節）
    _hasMilestone(progress, key) {
      return progress.cards.some((c) => c.type === 'milestone' && c.milestone_key === key)
    },

    _issueMilestoneIfNew(key, progress, issued, nowIso) {
      if (this._hasMilestone(progress, key)) return
      const def = this.pool?.milestone?.find((m) => m.key === key)
      if (!def) return
      const card = {
        card_id: nextCardId(),
        type: 'milestone',
        stage_id: null,
        milestone_key: key,
        earned_at: nowIso,
        stats: null,
      }
      progress.cards.push(card)
      issued.push(card)
    },

    // 目前結案卡總數（每次非教學關過關必發一張結案卡，見 5.2 節），
    // 用結案卡數量而非 stage_states 統計，因為教學關不經此流程、不應計入。
    _totalClears(progress) {
      return progress.cards.filter((c) => c.type === 'clear').length
    },

    // 檢查某難度是否全部關卡皆已結案（catalog 尚未載入該難度題庫時，寧可漏發也不誤判）。
    _difficultyAllCleared(progress, catalog, difficulty) {
      const stages = catalog.stagesByDifficulty[difficulty]
      if (!Array.isArray(stages) || stages.length === 0) return false
      return stages.every((s) => progress.stage_states?.[String(s.stage_id)]?.cleared === true)
    },

    // 主入口：依過關事件 detail（見 StageView.buildClearedPayload）發卡，
    // 回傳本次新發出的卡片陣列（結案卡 -> [毅力卡] -> [里程碑卡...]，依序）。
    // 卡池若離線且尚未快取成功，靜默回傳空陣列，不擋過關流程。
    async issueCards(detail) {
      if (!this.pool) {
        try {
          await this.loadPool()
        } catch (err) {
          return []
        }
      }

      const progress = useProgressStore()
      const catalog = useCatalogStore()
      const issued = []
      const nowIso = new Date().toISOString()
      const stats = {
        elapsed: detail.elapsed,
        hints_used: detail.hints_used,
        wrong_submits: detail.wrong_submits,
      }

      // --- 結案卡（每關過關必發）---
      const clearQuote = this._pickQuote('clear', progress)
      if (clearQuote) {
        const card = {
          card_id: nextCardId(),
          type: 'clear',
          stage_id: detail.stageId,
          quote_id: clearQuote.id,
          earned_at: nowIso,
          stats,
        }
        progress.cards.push(card)
        issued.push(card)
      }

      // --- 毅力卡（同一關錯誤提交 >=3 次仍破關才加發，見 5.2 節）---
      if (detail.wasStruggle) {
        const gritQuote = this._pickQuote('grit', progress)
        if (gritQuote) {
          const card = {
            card_id: nextCardId(),
            type: 'grit',
            stage_id: detail.stageId,
            quote_id: gritQuote.id,
            earned_at: nowIso,
            stats,
          }
          progress.cards.push(card)
          issued.push(card)
        }
      }

      // --- 里程碑卡（每個 key 只發一次）---
      const totalClears = this._totalClears(progress)
      for (const n of CLEARS_MILESTONES) {
        if (totalClears >= n) {
          this._issueMilestoneIfNew(`clears_${n}`, progress, issued, nowIso)
        }
      }

      if (detail.difficulty && ['easy', 'medium', 'hard'].includes(detail.difficulty)) {
        if (this._difficultyAllCleared(progress, catalog, detail.difficulty)) {
          this._issueMilestoneIfNew(`${detail.difficulty}_all`, progress, issued, nowIso)
        }
      }

      if ((progress.streak?.days ?? 0) >= 7) {
        this._issueMilestoneIfNew('streak_7', progress, issued, nowIso)
      }

      return issued
    },
  },
})
