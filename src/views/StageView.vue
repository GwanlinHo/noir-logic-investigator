<script setup>
// 關卡畫面正式版（Sprint 4 建立、Sprint 5 接上驗證引擎與提示系統）：
// 案件標題/描述、可折疊線索清單、矩陣主體、提交/返回/清空重推/委託提示按鈕列，
// 並負責關卡計時（頁面隱藏時暫停）。
// Sprint 5 新增：
//   - 「提交推論」呼叫 src/logic/validator.js，依五步驟給出結構化結果並轉為畫面回饋。
//   - 兩級錯誤回饋（MascotPuzzled 歪頭困惑 + 偵探風文案），不指出具體哪格錯。
//   - 提示分段解鎖（計時 + 錯誤次數雙條件，提示由 MascotPoint 說出）。
//   - 過關流程（MascotCheer + 結案畫面 + 返回/下一關），並寫入 progress。
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useUiStore } from '../stores/ui'
import { useCatalogStore } from '../stores/catalog'
import { useProgressStore } from '../stores/progress'
import { useCardsStore } from '../stores/cards'
import { useMatrix, isDerivedCellValue } from '../composables/useMatrix'
import { validateStage } from '../logic/validator'
import MatrixBoard from '../components/MatrixBoard.vue'
import MascotPuzzled from '../components/MascotPuzzled.vue'
import MascotPoint from '../components/MascotPoint.vue'
import MascotCheer from '../components/MascotCheer.vue'
import CaseCard from '../components/CaseCard.vue'

const ui = useUiStore()
const catalog = useCatalogStore()
const progress = useProgressStore()
const cardsStore = useCardsStore()

// 卡片系統：Sprint 5 已經留好 `noir:stage-cleared` 事件與 buildClearedPayload() 的
// detail 形狀，Sprint 6 於此直接呼叫 cards store 發卡（不再另外掛事件監聽器）。
// issuedCards 為本次過關發出的卡片（結案卡 -> [毅力卡] -> [里程碑卡...]），
// cardCursor 為目前顯示到第幾張（0-based）。
const issuedCards = ref([])
const cardCursor = ref(0)
const currentCard = computed(() => issuedCards.value[cardCursor.value] ?? null)
const hasMoreCards = computed(() => cardCursor.value < issuedCards.value.length - 1)

function nextCard() {
  if (hasMoreCards.value) cardCursor.value += 1
}

onMounted(() => {
  // 卡池預先載入，過關當下才不必等 fetch（離線亦已由 PWA precache）。
  cardsStore.loadPool().catch(() => {})
})

const stage = ref(null)
const loading = ref(false)
const notFound = ref(false)
const clueExpanded = ref(true)
const confirmingReset = ref(false)
const toastMessage = ref('')
let toastTimer = null

// 本關的錯誤提交次數與已委託提示數，載入時自 progress 還原、變動時寫回。
const wrongSubmits = ref(0)
const hintsRevealed = ref(0)

// 畫面回饋：null | { type:'puzzled', message } | { type:'solved' }
const feedback = ref(null)
// 剛委託開啟的提示文字（MascotPoint 對話框），空字串表示未開啟。
const hintDialogText = ref('')
// 錯誤語輪替游標（讓連續錯誤不會每次同一句）。
let contradictionCursor = 0
let wrongCursor = 0

async function load() {
  const stageId = ui.currentStageId
  if (stageId === null) {
    notFound.value = true
    return
  }
  loading.value = true
  notFound.value = false
  stage.value = null
  try {
    const found = await catalog.ensureStage(stageId)
    if (found) {
      stage.value = found
    } else {
      notFound.value = true
    }
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(() => ui.currentStageId, load)

const matrix = useMatrix(stage)

// 換關（或首次載入）時重置畫面回饋，並自 progress 還原本關的錯誤/提示計數。
watch(
  () => stage.value?.stage_id,
  (id) => {
    feedback.value = null
    hintDialogText.value = ''
    contradictionCursor = 0
    wrongCursor = 0
    issuedCards.value = []
    cardCursor.value = 0
    const saved = id != null ? progress.stage_states?.[String(id)] : null
    wrongSubmits.value = saved?.wrong_submits ?? 0
    hintsRevealed.value = saved?.hints_used ?? 0
  },
  { immediate: true },
)

// 計時：進入關卡開始累計，頁面隱藏時暫停（visibilitychange）。
function handleVisibility() {
  if (document.hidden) {
    matrix.pauseTimer()
  } else if (stage.value && feedback.value?.type !== 'solved') {
    matrix.startTimer()
  }
}

watch(
  () => stage.value,
  (val) => {
    if (val && !document.hidden) matrix.startTimer()
  },
)

onMounted(() => {
  document.addEventListener('visibilitychange', handleVisibility)
})

onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibility)
  matrix.pauseTimer()
  if (toastTimer) clearTimeout(toastTimer)
})

const clueTexts = computed(() => stage.value?.clues?.map((c) => c.text) ?? [])

const elapsedLabel = computed(() => {
  const total = matrix.elapsed.value
  const mm = String(Math.floor(total / 60)).padStart(2, '0')
  const ss = String(total % 60).padStart(2, '0')
  return `${mm}:${ss}`
})

function isDerived(key) {
  return isDerivedCellValue(matrix.userMarks, matrix.derivedMarks, key)
}

function backSelect() {
  ui.goSelect(stage.value?.difficulty)
}

function backHome() {
  ui.goHome()
}

function showToast(msg) {
  toastMessage.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = ''
  }, 3600)
}

// 玩家動手改矩陣時，清掉上一次的錯誤回饋（避免舊回饋停留誤導），再套用點擊。
function handleToggle(key) {
  if (feedback.value?.type === 'puzzled') feedback.value = null
  matrix.cycle(key)
}

function persistCounters() {
  const id = stage.value?.stage_id
  if (id == null) return
  progress.saveStageState(id, {
    wrong_submits: wrongSubmits.value,
    hints_used: hintsRevealed.value,
  })
}

// --- 錯誤回饋文案（偵探風、不幼稚化、不指出具體哪格）---
const CONTRADICTION_PHRASES = [
  '邏輯網格存在內部衝突，請重新審視嫌疑人口供。',
  '這張推理網自相牴觸了——某一列或某一行同時得出了無法並存的結論。',
  '口供之間兜不攏，網格上出現彼此打架的判斷，我們再看一次。',
  '偵探，把這幾條線索擺在一起時互相矛盾了，回頭檢查你的每一個確認。',
]

const WRONG_PHRASES = [
  '推理自洽，但與現場證據不符，再核對一次線索。',
  '這條推理鏈站得住腳，卻不是本案的真相，某個環節仍與證據相左。',
  '邏輯上沒有破綻，答案卻對不上卷宗——回頭重讀，總有一條線索被輕看了。',
]

function nextContradictionPhrase() {
  const msg = CONTRADICTION_PHRASES[contradictionCursor % CONTRADICTION_PHRASES.length]
  contradictionCursor += 1
  return msg
}

function nextWrongMessage(relatedClueIndex) {
  let msg = WRONG_PHRASES[wrongCursor % WRONG_PHRASES.length]
  wrongCursor += 1
  // 第 3 次錯誤起，才點名最相關的線索編號（線索畫面為 1-based 顯示）。
  if (wrongSubmits.value >= 3 && relatedClueIndex != null) {
    msg += `請特別重讀線索 ${relatedClueIndex + 1}。`
  }
  return msg
}

// 過關事件的資料形狀（供 Sprint 6 卡片系統介接；欄位定義見 5.3 節）。
function buildClearedPayload() {
  const st = stage.value
  return {
    stageId: st.stage_id,
    difficulty: st.difficulty,
    title: st.title,
    stageOrdinal: computeOrdinal(st),
    elapsed: matrix.elapsed.value,
    hints_used: hintsRevealed.value,
    wrong_submits: wrongSubmits.value,
    // 錯誤 3 次以上仍破關 -> 適用「毅力卡」（5.2 節）。
    wasStruggle: wrongSubmits.value >= 3,
  }
}

// 找出本關在該難度題庫陣列中的序數（1-based），供 progress 只前進不後退地推進解鎖。
function computeOrdinal(st) {
  const arr = catalog.stagesByDifficulty[st.difficulty] ?? []
  const idx = arr.findIndex((s) => s.stage_id === st.stage_id)
  return idx >= 0 ? idx + 1 : null
}

const nextStageId = computed(() => {
  const st = stage.value
  if (!st) return null
  const arr = catalog.stagesByDifficulty[st.difficulty] ?? []
  const idx = arr.findIndex((s) => s.stage_id === st.stage_id)
  return idx >= 0 && idx + 1 < arr.length ? arr[idx + 1].stage_id : null
})

function submitInference() {
  const st = stage.value
  if (!st) return
  const result = validateStage(st, matrix.displayValue)
  switch (result.status) {
    case 'incomplete': {
      const missing = result.missing
      const msg =
        missing > 0
          ? `推論尚未完成，還缺 ${missing} 個確認。`
          : '推論尚未完成，目前落下的確認標記過多，請重新檢視。'
      showToast(msg)
      break
    }
    case 'invalid_grid':
    case 'inconsistent':
      feedback.value = { type: 'puzzled', message: nextContradictionPhrase() }
      break
    case 'wrong':
      wrongSubmits.value += 1
      persistCounters()
      feedback.value = { type: 'puzzled', message: nextWrongMessage(result.relatedClueIndex) }
      break
    case 'solved':
      handleSolved()
      break
  }
}

async function handleSolved() {
  const st = stage.value
  matrix.pauseTimer()
  const payload = buildClearedPayload()
  const stats = {
    elapsed: payload.elapsed,
    hints_used: payload.hints_used,
    wrong_submits: payload.wrong_submits,
  }
  if (payload.stageOrdinal != null) stats.stageOrdinal = payload.stageOrdinal
  progress.markStageCleared(st.stage_id, st.difficulty, stats)

  // 過關事件仍保留 DOM 事件（見 Sprint 5 DEVLOG「給 Sprint 6」介接說明），
  // 供未來若有其他模組（例如成就統計）想訂閱，不必再改 StageView。
  window.dispatchEvent(new CustomEvent('noir:stage-cleared', { detail: payload }))

  feedback.value = { type: 'solved' }
  issuedCards.value = []
  cardCursor.value = 0
  try {
    // 依 payload 發卡：結案卡必發、wasStruggle 追加毅力卡、達門檻追加里程碑卡
    // （5.2 節），細節見 src/stores/cards.js issueCards()。
    issuedCards.value = await cardsStore.issueCards(payload)
  } catch (err) {
    // 離線且卡池尚未快取到：靜默略過，畫面走下方無卡片的簡易結案版面
    issuedCards.value = []
  }
}

function dismissPuzzled() {
  if (feedback.value?.type === 'puzzled') feedback.value = null
}

function goNextStage() {
  const id = nextStageId.value
  if (id != null) ui.goStage(id)
}

// --- 提示系統（3.3 / 8 節：計時 + 錯誤次數雙條件分段解鎖）---
const hints = computed(() => stage.value?.hints ?? [])

// 第 i 條提示（0-based）的解鎖門檻：滿指定秒數「或」錯誤達指定次數。
// 該關提示不足 3 條時，多出的門檻不會被用到（下一條索引超出 hints 長度即視為用盡）。
const HINT_THRESHOLDS = [
  { sec: 180, wrong: 1 },
  { sec: 360, wrong: 2 },
  { sec: 600, wrong: 3 },
]

function thresholdFor(index) {
  return HINT_THRESHOLDS[Math.min(index, HINT_THRESHOLDS.length - 1)]
}

const allHintsUsed = computed(() => hintsRevealed.value >= hints.value.length)

const nextHintUnlocked = computed(() => {
  if (allHintsUsed.value) return false
  const t = thresholdFor(hintsRevealed.value)
  return matrix.elapsed.value >= t.sec || wrongSubmits.value >= t.wrong
})

const hintButtonLabel = computed(() => {
  if (hints.value.length === 0) return '本案無委託提示'
  if (allHintsUsed.value) return '提示已全數委託'
  if (nextHintUnlocked.value) return `委託第 ${hintsRevealed.value + 1} 條提示`
  const t = thresholdFor(hintsRevealed.value)
  const remain = Math.max(0, t.sec - matrix.elapsed.value)
  const mm = String(Math.floor(remain / 60)).padStart(2, '0')
  const ss = String(remain % 60).padStart(2, '0')
  return `再等 ${mm}:${ss}，或再一次推論失誤，即可委託提示`
})

const revealedHints = computed(() => hints.value.slice(0, hintsRevealed.value))

function requestHint() {
  if (!nextHintUnlocked.value || allHintsUsed.value) return
  const idx = hintsRevealed.value
  hintsRevealed.value = idx + 1
  persistCounters()
  hintDialogText.value = hints.value[idx]
}

function closeHintDialog() {
  hintDialogText.value = ''
}

function requestReset() {
  confirmingReset.value = true
}

function cancelReset() {
  confirmingReset.value = false
}

function confirmReset() {
  matrix.resetMarks()
  feedback.value = null
  confirmingReset.value = false
}
</script>

<template>
  <div class="min-h-screen px-4 py-6 md:px-10 md:py-10 bg-noir-bg text-noir-paper flex flex-col items-center">
    <div class="max-w-4xl w-full flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <button
          type="button"
          class="font-interface text-sm text-noir-muted hover:text-noir-accent transition-colors"
          @click="backSelect"
        >
          [ 返回卷宗架 ]
        </button>
        <button
          type="button"
          class="font-interface text-sm text-noir-muted hover:text-noir-accent transition-colors"
          @click="backHome"
        >
          [ 返回事務所 ]
        </button>
      </div>

      <p v-if="loading" class="font-interface text-noir-muted text-sm text-center py-10">
        案件卷宗載入中...
      </p>

      <p v-else-if="notFound" class="font-interface text-red-400 text-sm text-center py-10">
        找不到這份卷宗，可能是關卡編號有誤或尚未離線快取。
      </p>

      <template v-else-if="stage">
        <div class="rounded-lg border border-noir-gridLine bg-noir-gridBg p-5 md:p-6 flex flex-col gap-3">
          <div class="flex items-start justify-between gap-4">
            <h2 class="font-story text-xl md:text-2xl text-noir-accent tracking-wide">
              {{ stage.title }}
            </h2>
            <span class="font-interface text-xs text-noir-muted whitespace-nowrap shrink-0 pt-1">
              偵辦時間 {{ elapsedLabel }}
            </span>
          </div>
          <p class="font-story text-sm md:text-base text-noir-paper/90 leading-relaxed">
            {{ stage.description }}
          </p>

          <div class="flex flex-col gap-2 mt-2">
            <button
              type="button"
              class="font-interface text-xs text-noir-muted tracking-widest uppercase flex items-center gap-2 self-start hover:text-noir-accent transition-colors"
              @click="clueExpanded = !clueExpanded"
            >
              口供與線索
              <span>{{ clueExpanded ? '[ 收合 ]' : '[ 展開 ]' }}</span>
            </button>
            <ul v-show="clueExpanded" class="flex flex-col gap-2">
              <li
                v-for="(text, i) in clueTexts"
                :key="i"
                class="font-interface text-sm text-noir-paper/85 leading-relaxed border-l-2 border-noir-accent/50 pl-3 flex gap-2"
              >
                <span class="text-noir-accent shrink-0">{{ i + 1 }}.</span>
                <span>{{ text }}</span>
              </li>
            </ul>
          </div>
        </div>

        <div class="rounded-lg border border-noir-gridLine bg-noir-gridBg/60 p-4 md:p-6 flex justify-center overflow-x-auto">
          <MatrixBoard
            :subgrids="matrix.subgrids.value"
            :grid-mode="stage.grid_mode"
            :get-value="matrix.displayValue"
            :is-derived="isDerived"
            :interactive="true"
            @toggle="handleToggle"
          />
        </div>

        <!-- 已委託的提示（由搭檔說出，MascotPoint 口吻） -->
        <div
          v-if="revealedHints.length"
          class="rounded-lg border border-noir-accent/40 bg-noir-gridBg/50 p-4 flex flex-col gap-2"
        >
          <p class="font-interface text-xs text-noir-muted tracking-widest uppercase">搭檔的委託提示</p>
          <p
            v-for="(text, i) in revealedHints"
            :key="i"
            class="font-interface text-sm text-noir-paper/90 leading-relaxed border-l-2 border-noir-accent/40 pl-3"
          >
            {{ text }}
          </p>
        </div>

        <div class="flex flex-wrap gap-3 justify-center pt-2">
          <button
            type="button"
            class="font-interface bg-noir-accent text-noir-bg font-semibold px-6 py-2.5 rounded-lg shadow-lg hover:opacity-90 transition-opacity"
            @click="submitInference"
          >
            提交推論
          </button>
          <button
            type="button"
            class="font-interface border px-6 py-2.5 rounded-lg transition-colors"
            :class="
              nextHintUnlocked
                ? 'border-noir-accent text-noir-accent hover:bg-noir-accent hover:text-noir-bg'
                : 'border-noir-gridLine text-noir-muted cursor-not-allowed'
            "
            :disabled="!nextHintUnlocked"
            @click="requestHint"
          >
            {{ hintButtonLabel }}
          </button>
          <button
            type="button"
            class="font-interface border border-noir-gridLine text-noir-paper px-6 py-2.5 rounded-lg hover:border-noir-accent transition-colors"
            @click="requestReset"
          >
            清空重推
          </button>
        </div>
      </template>
    </div>

    <!-- 清空重推確認對話 -->
    <div
      v-if="confirmingReset"
      class="fixed inset-0 z-50 flex items-center justify-center bg-noir-abyss/80 px-4"
    >
      <div class="max-w-sm w-full rounded-lg border border-noir-gridLine bg-noir-gridBg p-6 flex flex-col gap-4">
        <h3 class="font-story text-lg text-noir-accent">確定要清空目前的推理嗎？</h3>
        <p class="font-interface text-sm text-noir-paper/85 leading-relaxed">
          矩陣上所有的 O 與 X 都會被抹去，這個動作無法復原。
        </p>
        <div class="flex justify-end gap-3">
          <button
            type="button"
            class="font-interface text-sm text-noir-muted px-4 py-2 hover:text-noir-paper transition-colors"
            @click="cancelReset"
          >
            取消
          </button>
          <button
            type="button"
            class="font-interface text-sm bg-noir-accent text-noir-bg font-semibold px-4 py-2 rounded-lg hover:opacity-90 transition-opacity"
            @click="confirmReset"
          >
            清空重推
          </button>
        </div>
      </div>
    </div>

    <!-- 錯誤回饋：MascotPuzzled 歪頭困惑 + 偵探風文案（內部矛盾／自洽但不符皆走此） -->
    <div
      v-if="feedback && feedback.type === 'puzzled'"
      class="fixed inset-0 z-50 flex items-center justify-center bg-noir-abyss/80 px-4"
      @click.self="dismissPuzzled"
    >
      <div class="max-w-sm w-full rounded-lg border border-noir-gridLine bg-noir-gridBg p-6 flex flex-col items-center gap-4">
        <MascotPuzzled class="w-28 h-28" />
        <p class="font-story text-base text-noir-paper leading-relaxed text-center">
          {{ feedback.message }}
        </p>
        <button
          type="button"
          class="font-interface text-sm bg-noir-accent text-noir-bg font-semibold px-5 py-2 rounded-lg hover:opacity-90 transition-opacity"
          @click="dismissPuzzled"
        >
          再看一次口供
        </button>
      </div>
    </div>

    <!-- 過關結案畫面：翻牌卡片逐張展示（結案卡必得，另視情況追加毅力卡／里程碑卡），
         全部看完後才出現下一關／返回按鈕列（見 GAME_PLAN_V2.md 第 5 章）。 -->
    <div
      v-if="feedback && feedback.type === 'solved'"
      class="fixed inset-0 z-50 flex items-center justify-center bg-noir-abyss/90 px-4 py-8 overflow-y-auto"
    >
      <div class="max-w-sm w-full flex flex-col items-center gap-4">
        <template v-if="currentCard">
          <CaseCard :key="currentCard.card_id" :card="currentCard" />
          <p v-if="issuedCards.length > 1" class="font-interface text-xs text-noir-muted">
            第 {{ cardCursor + 1 }} / {{ issuedCards.length }} 張卡片
          </p>
          <div class="flex flex-wrap gap-3 justify-center pt-1">
            <button
              v-if="hasMoreCards"
              type="button"
              class="font-interface bg-noir-accent text-noir-bg font-semibold px-5 py-2.5 rounded-lg hover:opacity-90 transition-opacity"
              @click="nextCard"
            >
              下一張
            </button>
            <template v-else>
              <button
                v-if="nextStageId != null"
                type="button"
                class="font-interface bg-noir-accent text-noir-bg font-semibold px-5 py-2.5 rounded-lg hover:opacity-90 transition-opacity"
                @click="goNextStage"
              >
                下一份卷宗
              </button>
              <button
                type="button"
                class="font-interface border border-noir-gridLine text-noir-paper px-5 py-2.5 rounded-lg hover:border-noir-accent transition-colors"
                @click="backSelect"
              >
                返回卷宗架
              </button>
              <button
                type="button"
                class="font-interface text-noir-muted px-5 py-2.5 rounded-lg hover:text-noir-accent transition-colors"
                @click="backHome"
              >
                返回事務所
              </button>
            </template>
          </div>
        </template>

        <!-- 卡池離線尚未快取到（極少數情況）的簡易後備版面，確保過關流程不被卡住 -->
        <template v-else>
          <MascotCheer class="w-32 h-32" />
          <h3 class="font-story text-2xl text-noir-accent tracking-widest">結案！</h3>
          <p class="font-interface text-sm text-noir-paper/85 text-center leading-relaxed">
            {{ stage?.title }} 已偵破。偵辦時間 {{ elapsedLabel }}。
          </p>
          <div class="flex flex-wrap gap-3 justify-center pt-1">
            <button
              v-if="nextStageId != null"
              type="button"
              class="font-interface bg-noir-accent text-noir-bg font-semibold px-5 py-2.5 rounded-lg hover:opacity-90 transition-opacity"
              @click="goNextStage"
            >
              下一份卷宗
            </button>
            <button
              type="button"
              class="font-interface border border-noir-gridLine text-noir-paper px-5 py-2.5 rounded-lg hover:border-noir-accent transition-colors"
              @click="backSelect"
            >
              返回卷宗架
            </button>
            <button
              type="button"
              class="font-interface text-noir-muted px-5 py-2.5 rounded-lg hover:text-noir-accent transition-colors"
              @click="backHome"
            >
              返回事務所
            </button>
          </div>
        </template>
      </div>
    </div>

    <!-- 委託提示對話框：MascotPoint 指向講解，由搭檔說出提示 -->
    <div
      v-if="hintDialogText"
      class="fixed inset-0 z-50 flex items-center justify-center bg-noir-abyss/80 px-4"
      @click.self="closeHintDialog"
    >
      <div class="max-w-sm w-full rounded-lg border border-noir-accent/50 bg-noir-gridBg p-6 flex flex-col items-center gap-4">
        <MascotPoint class="w-28 h-28" />
        <p class="font-story text-base text-noir-paper leading-relaxed text-center">
          {{ hintDialogText }}
        </p>
        <button
          type="button"
          class="font-interface text-sm bg-noir-accent text-noir-bg font-semibold px-5 py-2 rounded-lg hover:opacity-90 transition-opacity"
          @click="closeHintDialog"
        >
          明白了
        </button>
      </div>
    </div>

    <!-- 中性提示 toast（完整性未達／一般提示） -->
    <transition
      enter-active-class="transition-opacity duration-200"
      leave-active-class="transition-opacity duration-200"
      enter-from-class="opacity-0"
      leave-to-class="opacity-0"
    >
      <div
        v-if="toastMessage"
        class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[calc(100%-2rem)] rounded-lg border border-noir-accent/60 bg-noir-abyss px-4 py-3 text-center"
      >
        <p class="font-interface text-sm text-noir-paper leading-relaxed">{{ toastMessage }}</p>
      </div>
    </transition>
  </div>
</template>
