<script setup>
// 互動教學關（GAME_PLAN_V2.md 2.3、3.1 節）：教學關 stage_id 固定為 1
// （見 public/data/tutorial.json）。主角在旁以對話框逐步引導，步驟腳本寫成
// 資料陣列方便調整（見下方 buildScript）。
// 若玩家已完成過教學（progress.tutorial_done），改用「重玩模式」：矩陣全部
// 解鎖、不跑腳本，只顯示提示文字與返回按鈕。
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useUiStore } from '../stores/ui'
import { useCatalogStore } from '../stores/catalog'
import { useProgressStore } from '../stores/progress'
import { useMatrix, isDerivedCellValue, isSubgridComplete, cellKey } from '../composables/useMatrix'
import MatrixBoard from '../components/MatrixBoard.vue'
import MascotMain from '../components/MascotMain.vue'
import MascotPoint from '../components/MascotPoint.vue'
import MascotCheer from '../components/MascotCheer.vue'

const TUTORIAL_STAGE_ID = 1

const ui = useUiStore()
const catalog = useCatalogStore()
const progress = useProgressStore()

const stage = ref(null)
const loading = ref(true)
const notFound = ref(false)

async function load() {
  loading.value = true
  notFound.value = false
  try {
    const found = await catalog.ensureStage(TUTORIAL_STAGE_ID)
    stage.value = found ?? null
    notFound.value = !found
  } finally {
    loading.value = false
  }
}

onMounted(load)

const matrix = useMatrix(stage)

const partnerName = computed(() => progress.partner_name || '小偵探')
const isReplay = computed(() => progress.tutorial_done)

// 教學關為單一子矩陣（K=2），第一個子矩陣即整個矩陣
const mainSubgrid = computed(() => matrix.subgrids.value[0] ?? null)

function isDerived(key) {
  return isDerivedCellValue(matrix.userMarks, matrix.derivedMarks, key)
}

// 由第一條 link 線索動態算出「引導點格」的 cellKey，不寫死文字內容，
// 之後題庫內容調整也不需要跟著改程式。
const introHighlightKey = computed(() => {
  const clue = stage.value?.clues?.find((c) => c.cond?.op === 'link')
  if (!clue || !mainSubgrid.value) return null
  const { a, b } = clue.cond
  return cellKey(mainSubgrid.value.catA, a.val, mainSubgrid.value.catB, b.val)
})

// 步驟腳本：資料陣列，方便之後調整文案/順序。
// mascot: 'main' | 'point' | 'cheer'
// highlight: null(不限定) | ''(全部遮暗不可點) | cellKey 字串(只有該格可點)
// condition(): 回傳 true 才會出現「繼續」可點，未滿足時顯示提示文字
const steps = computed(() => {
  const clues = stage.value?.clues ?? []
  const clue2 = clues[1]?.text ?? ''
  const clue3 = clues[2]?.text ?? ''
  const name = partnerName.value

  return [
    {
      id: 'welcome',
      mascot: 'main',
      highlight: '',
      text: `哈囉，我是你的搭檔${name}。以後每一份卷宗，我們都要一起查——先從這關簡單的練習開始，我陪你走一遍。`,
      condition: () => true,
    },
    {
      id: 'read-clue',
      mascot: 'point',
      highlight: '',
      text: `案發現場的第一條口供是這樣的：「${clues[0]?.text ?? ''}」`,
      condition: () => true,
    },
    {
      id: 'highlight-cell',
      mascot: 'point',
      highlight: introHighlightKey.value,
      text: '這條口供把一個人和一個地點直接綁在一起。找到矩陣上對應的那一格，點兩下——第一下是排除（畫上 X），第二下才是確定（畫上 O）。',
      condition: () => introHighlightKey.value != null && matrix.displayValue(introHighlightKey.value) === 2,
      waitingHint: '先在被亮起來的那一格點兩下，點出一個 O。',
    },
    {
      id: 'explain-derive',
      mascot: 'point',
      highlight: null,
      text: '很好，你點出了第一個 O。注意看——同一列、同一行的其他格子自動被補上了淡淡的 X，那是我幫你推的：這個人已經定了位置，不可能同時出現在別的地方，所以其他格子都能安心排除。',
      condition: () => true,
    },
    {
      id: 'remaining-clues',
      mascot: 'point',
      highlight: null,
      text: `接下來還有兩條口供：「${clue2}」「${clue3}」。把它們和矩陣上已經確定的 O 交叉比對，剩下的格子就交給你了。`,
      condition: () => true,
    },
    {
      id: 'unlock-rest',
      mascot: 'point',
      highlight: null,
      text: '把整張矩陣填完——每一列、每一行都要恰好有一個 O，其餘自動排除為 X。填完就結案。',
      condition: () => mainSubgrid.value != null && isSubgridComplete(mainSubgrid.value, matrix.displayValue),
      waitingHint: '每個人都要有一個確定的地點，慢慢比對，不用急。',
    },
    {
      id: 'complete',
      mascot: 'cheer',
      highlight: null,
      text: `漂亮，${name}！你已經抓到邏輯矩陣的訣竅了——這就是偵探的推理眼。以後的案子，我們一關一關破。`,
      condition: () => true,
      isFinal: true,
    },
  ]
})

const stepIndex = ref(0)
const currentStep = computed(() => steps.value[stepIndex.value] ?? null)
const canAdvance = computed(() => currentStep.value?.condition ? currentStep.value.condition() : true)

// 每次重新（非重玩模式）進入教學關，先清空舊有標記，確保腳本假設的
// 「乾淨起手」狀態成立（避免上次沒走完留下的 O/X 讓步驟對不上）。
watch(
  () => stage.value,
  (val) => {
    if (val && !isReplay.value) {
      matrix.resetMarks()
      stepIndex.value = 0
    }
  },
)

function goNext() {
  if (!canAdvance.value) return
  if (currentStep.value?.isFinal) {
    finish()
    return
  }
  if (stepIndex.value < steps.value.length - 1) {
    stepIndex.value += 1
  }
}

function finish() {
  progress.markStageCleared(TUTORIAL_STAGE_ID, 'tutorial', { elapsed: matrix.elapsed.value })
  ui.goHome()
}

function skipToHome() {
  ui.goHome()
}

function handleVisibility() {
  if (document.hidden) {
    matrix.pauseTimer()
  } else if (stage.value) {
    matrix.startTimer()
  }
}

onMounted(() => {
  document.addEventListener('visibilitychange', handleVisibility)
})
onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibility)
  matrix.pauseTimer()
})

watch(
  () => stage.value,
  (val) => {
    if (val && !document.hidden) matrix.startTimer()
  },
)
</script>

<template>
  <div class="min-h-screen px-4 py-6 md:px-10 md:py-10 bg-noir-bg text-noir-paper flex flex-col items-center">
    <div class="max-w-3xl w-full flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <span class="font-interface text-xs text-noir-muted tracking-widest uppercase">新手教學：偵探入門</span>
        <button
          type="button"
          class="font-interface text-sm text-noir-muted hover:text-noir-accent transition-colors"
          @click="skipToHome"
        >
          [ 返回事務所 ]
        </button>
      </div>

      <p v-if="loading" class="font-interface text-noir-muted text-sm text-center py-10">案件卷宗載入中...</p>
      <p v-else-if="notFound" class="font-interface text-red-400 text-sm text-center py-10">
        找不到教學卷宗，請確認離線快取是否完整。
      </p>

      <template v-else-if="stage">
        <h2 class="font-story text-xl md:text-2xl text-noir-accent tracking-wide text-center">
          {{ stage.title }}
        </h2>

        <!-- 重玩模式：教學已完成，僅顯示矩陣供自由練習 -->
        <template v-if="isReplay">
          <p class="font-interface text-sm text-noir-muted text-center">
            這是教學卷宗的重玩模式，矩陣已完全解鎖，隨你練習。
          </p>
          <div class="rounded-lg border border-noir-gridLine bg-noir-gridBg/60 p-4 md:p-6 flex justify-center overflow-x-auto">
            <MatrixBoard
              :subgrids="matrix.subgrids.value"
              :grid-mode="stage.grid_mode"
              :get-value="matrix.displayValue"
              :is-derived="isDerived"
              :interactive="true"
              @toggle="matrix.cycle"
            />
          </div>
        </template>

        <!-- 首次教學：跑腳本 -->
        <template v-else>
          <div class="rounded-lg border border-noir-gridLine bg-noir-gridBg/60 p-4 md:p-6 flex justify-center overflow-x-auto">
            <MatrixBoard
              v-if="mainSubgrid"
              :subgrids="matrix.subgrids.value"
              :grid-mode="stage.grid_mode"
              :get-value="matrix.displayValue"
              :is-derived="isDerived"
              :highlight-key="currentStep?.highlight ?? null"
              :interactive="true"
              @toggle="matrix.cycle"
            />
          </div>

          <!-- 主角對話框 -->
          <div v-if="currentStep" class="rounded-lg border border-noir-accent/50 bg-noir-gridBg p-4 md:p-5 flex gap-4 items-start">
            <div class="w-16 md:w-20 shrink-0">
              <MascotMain v-if="currentStep.mascot === 'main'" />
              <MascotPoint v-else-if="currentStep.mascot === 'point'" />
              <MascotCheer v-else-if="currentStep.mascot === 'cheer'" />
            </div>
            <div class="flex-1 flex flex-col gap-3">
              <p class="font-story text-sm md:text-base text-noir-paper leading-relaxed">
                {{ currentStep.text }}
              </p>
              <p v-if="!canAdvance && currentStep.waitingHint" class="font-interface text-xs text-noir-muted">
                {{ currentStep.waitingHint }}
              </p>
              <button
                type="button"
                class="self-end font-interface text-sm px-5 py-2 rounded-lg font-semibold transition-opacity"
                :class="
                  canAdvance
                    ? 'bg-noir-accent text-noir-bg hover:opacity-90'
                    : 'bg-noir-gridLine text-noir-muted cursor-not-allowed'
                "
                :disabled="!canAdvance"
                @click="goNext"
              >
                {{ currentStep.isFinal ? '返回事務所' : '繼續' }}
              </button>
            </div>
          </div>
        </template>
      </template>
    </div>
  </div>
</template>
