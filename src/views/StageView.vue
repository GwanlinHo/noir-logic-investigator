<script setup>
// 關卡畫面正式版（Sprint 4）：案件標題/描述、可折疊線索清單、矩陣主體、
// 提交／返回／清空重推按鈕列，並負責關卡計時（頁面隱藏時暫停）。
// 驗證引擎尚未上線（Sprint 5），「提交推論」目前只發出事件並顯示提示。
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useUiStore } from '../stores/ui'
import { useCatalogStore } from '../stores/catalog'
import { useMatrix, isDerivedCellValue } from '../composables/useMatrix'
import MatrixBoard from '../components/MatrixBoard.vue'

const ui = useUiStore()
const catalog = useCatalogStore()

const stage = ref(null)
const loading = ref(false)
const notFound = ref(false)
const clueExpanded = ref(true)
const confirmingReset = ref(false)
const toastMessage = ref('')
let toastTimer = null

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

// 計時：進入關卡開始累計，頁面隱藏時暫停（visibilitychange）。
function handleVisibility() {
  if (document.hidden) {
    matrix.pauseTimer()
  } else if (stage.value) {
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
  }, 3200)
}

function submitInference() {
  window.dispatchEvent(
    new CustomEvent('noir:submit-inference', { detail: { stageId: stage.value?.stage_id } }),
  )
  showToast('驗證引擎即將上線，暫時還不能替你判定對錯——你的推理已經自動存檔，敬請期待下一份卷宗更新。')
}

function requestReset() {
  confirmingReset.value = true
}

function cancelReset() {
  confirmingReset.value = false
}

function confirmReset() {
  matrix.resetMarks()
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
            @toggle="matrix.cycle"
          />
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
            class="font-interface border border-noir-gridLine text-noir-paper px-6 py-2.5 rounded-lg hover:border-noir-accent transition-colors"
            @click="requestReset"
          >
            清空重推
          </button>
          <button
            type="button"
            class="font-interface text-noir-muted px-6 py-2.5 rounded-lg hover:text-noir-accent transition-colors"
            @click="backHome"
          >
            返回事務所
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

    <!-- 提交推論提示 toast -->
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
