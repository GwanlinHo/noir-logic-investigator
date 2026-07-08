<script setup>
// 難度選擇畫面：三個難度分頁 + 該難度關卡卡片清單（Sprint 3）。
// 矩陣元件尚未實作，點選已解鎖關卡先切到佔位案件卷宗畫面（Sprint 4 補上矩陣）。
import { computed, onMounted, watch } from 'vue'
import { useUiStore } from '../stores/ui'
import { useCatalogStore } from '../stores/catalog'
import { useProgressStore } from '../stores/progress'

const ui = useUiStore()
const catalog = useCatalogStore()
const progress = useProgressStore()

const difficulty = computed(() => ui.currentDifficulty || 'easy')

const tabs = computed(() =>
  (catalog.index?.categories ?? []).map((c) => ({ id: c.id, name: c.name })),
)

const stages = computed(() => catalog.stagesByDifficulty[difficulty.value] ?? [])
const loading = computed(() => catalog.stagesLoading[difficulty.value])
const errorMsg = computed(() => catalog.stagesError[difficulty.value])

// 該難度已解鎖到第幾關（序數，0 代表尚未破任何一關、仍可玩第 1 關）
const unlockedOrdinal = computed(() => progress.unlocked?.[difficulty.value] ?? 0)

function stageOrdinal(index) {
  return index + 1
}

function isUnlocked(index) {
  return stageOrdinal(index) <= unlockedOrdinal.value + 1
}

function isCleared(stage) {
  return progress.stage_states?.[String(stage.stage_id)]?.cleared === true
}

async function ensureLoaded() {
  try {
    await catalog.loadIndex()
    await catalog.loadStages(difficulty.value)
  } catch (err) {
    // 錯誤已寫入 catalog.stagesError，畫面上會顯示，這裡不需再處理
  }
}

onMounted(ensureLoaded)
watch(difficulty, ensureLoaded)

function selectTab(id) {
  ui.goSelect(id)
}

function enterStage(stage, index) {
  if (!isUnlocked(index)) return
  ui.goStage(stage.stage_id)
}

function backHome() {
  ui.goHome()
}
</script>

<template>
  <div class="min-h-screen px-4 py-6 md:px-10 md:py-10 bg-noir-bg text-noir-paper">
    <div class="max-w-3xl mx-auto flex flex-col gap-6">
      <div class="flex items-center justify-between">
        <button
          type="button"
          class="font-interface text-sm text-noir-muted hover:text-noir-accent transition-colors"
          @click="backHome"
        >
          [ 返回事務所 ]
        </button>
        <h2 class="font-story text-xl md:text-2xl text-noir-paper tracking-wide">卷宗架</h2>
      </div>

      <!-- 難度分頁 -->
      <div class="flex gap-2 border-b border-noir-gridLine">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          class="font-interface px-4 py-2 text-sm md:text-base tracking-wide transition-colors border-b-2"
          :class="
            tab.id === difficulty
              ? 'border-noir-accent text-noir-accent'
              : 'border-transparent text-noir-muted hover:text-noir-paper'
          "
          @click="selectTab(tab.id)"
        >
          {{ tab.name }}
        </button>
      </div>

      <p v-if="loading" class="font-interface text-noir-muted text-sm">卷宗調閱中...</p>
      <p v-else-if="errorMsg" class="font-interface text-red-400 text-sm">
        卷宗調閱失敗：{{ errorMsg }}
      </p>

      <!-- 關卡卡片清單 -->
      <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          v-for="(stage, index) in stages"
          :key="stage.stage_id"
          type="button"
          class="font-interface text-left rounded-lg border p-4 transition-colors flex flex-col gap-1"
          :class="
            isUnlocked(index)
              ? 'border-noir-gridLine bg-noir-gridBg hover:border-noir-accent cursor-pointer'
              : 'border-noir-gridLine/50 bg-noir-gridBg/40 opacity-50 cursor-not-allowed'
          "
          :disabled="!isUnlocked(index)"
          @click="enterStage(stage, index)"
        >
          <div class="flex items-center justify-between">
            <span class="text-xs text-noir-muted">第 {{ stage.stage_id }} 號卷宗</span>
            <span v-if="isCleared(stage)" class="text-xs text-noir-accent">[O] 已結案</span>
            <span v-else-if="!isUnlocked(index)" class="text-xs text-noir-muted">[ 未解鎖 ]</span>
          </div>
          <span class="text-sm md:text-base text-noir-paper">{{ stage.title }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
