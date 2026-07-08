import { defineStore } from 'pinia'

// 不採用 vue-router，改用單頁 + hash 導覽，避免 GitHub Pages 子路徑下
// history 路由 404 問題（見 GAME_PLAN_V2.md 1.1 節「路由」）。
// hash 格式：
//   #/              -> 事務所首頁
//   #/select/easy   -> 難度選擇畫面，分頁停在 easy（可為 easy/medium/hard）
//   #/stage/12      -> 第 12 關（以全域唯一的 stage_id 定位）
//   #/collection    -> 結案檔案室（Sprint 6）

function parseHash(hash) {
  const clean = (hash || '').replace(/^#/, '')
  const parts = clean.split('/').filter(Boolean)

  if (parts[0] === 'select') {
    return { view: 'select', difficulty: parts[1] || 'easy', stageId: null }
  }
  if (parts[0] === 'stage') {
    const stageId = Number(parts[1])
    return { view: 'stage', difficulty: null, stageId: Number.isFinite(stageId) ? stageId : null }
  }
  if (parts[0] === 'collection') {
    return { view: 'collection', difficulty: null, stageId: null }
  }
  return { view: 'home', difficulty: null, stageId: null }
}

export const useUiStore = defineStore('ui', {
  state: () => ({
    currentView: 'home', // 'home' | 'select' | 'stage' | 'collection'
    currentDifficulty: null, // 'select' 畫面目前停留的難度分頁
    currentStageId: null, // 'stage' 畫面目前顯示的關卡 id
    _hashListenerBound: false,
  }),

  actions: {
    // App.vue 掛載時呼叫一次：依目前網址 hash 還原畫面，並掛上 hashchange
    // 監聽（讓瀏覽器上一頁／下一頁與手動改網址都能正確還原畫面）。
    initFromHash() {
      this._applyHash(window.location.hash)
      if (!this._hashListenerBound) {
        window.addEventListener('hashchange', () => this._applyHash(window.location.hash))
        this._hashListenerBound = true
      }
    },

    _applyHash(hash) {
      const { view, difficulty, stageId } = parseHash(hash)
      this.currentView = view
      this.currentDifficulty = difficulty
      this.currentStageId = stageId
    },

    goHome() {
      window.location.hash = '#/'
      this._applyHash('#/')
    },

    goSelect(difficulty = 'easy') {
      const hash = `#/select/${difficulty}`
      window.location.hash = hash
      this._applyHash(hash)
    },

    goStage(stageId) {
      const hash = `#/stage/${stageId}`
      window.location.hash = hash
      this._applyHash(hash)
    },

    goCollection() {
      const hash = '#/collection'
      window.location.hash = hash
      this._applyHash(hash)
    },
  },
})
