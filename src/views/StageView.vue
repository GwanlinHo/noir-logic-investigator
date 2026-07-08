<script setup>
// 關卡畫面：Sprint 3 僅放「案件卷宗載入中」佔位卡片，顯示該關 title / description /
// clues 文字；矩陣元件（子矩陣渲染、三態點擊、驗證引擎）留待 Sprint 4、5 實作。
import { computed, onMounted, ref, watch } from 'vue'
import { useUiStore } from '../stores/ui'
import { useCatalogStore } from '../stores/catalog'

const ui = useUiStore()
const catalog = useCatalogStore()

const stage = ref(null)
const loading = ref(false)
const notFound = ref(false)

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

const clueTexts = computed(() => stage.value?.clues?.map((c) => c.text) ?? [])

function backSelect() {
  ui.goSelect(stage.value?.difficulty)
}

function backHome() {
  ui.goHome()
}
</script>

<template>
  <div class="min-h-screen px-4 py-6 md:px-10 md:py-10 bg-noir-bg text-noir-paper flex flex-col items-center">
    <div class="max-w-2xl w-full flex flex-col gap-4">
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

      <div class="rounded-lg border border-noir-gridLine bg-noir-gridBg p-6 flex flex-col gap-4">
        <p v-if="loading" class="font-interface text-noir-muted text-sm">案件卷宗載入中...</p>

        <p v-else-if="notFound" class="font-interface text-red-400 text-sm">
          找不到這份卷宗，可能是關卡編號有誤或尚未離線快取。
        </p>

        <template v-else-if="stage">
          <h2 class="font-story text-xl md:text-2xl text-noir-accent tracking-wide">
            {{ stage.title }}
          </h2>
          <p class="font-interface text-sm md:text-base text-noir-paper/90 leading-relaxed">
            {{ stage.description }}
          </p>

          <div class="flex flex-col gap-2">
            <h3 class="font-interface text-xs text-noir-muted tracking-widest uppercase">
              口供與線索
            </h3>
            <ul class="flex flex-col gap-2">
              <li
                v-for="(text, i) in clueTexts"
                :key="i"
                class="font-interface text-sm text-noir-paper/85 leading-relaxed border-l-2 border-noir-accent/50 pl-3"
              >
                {{ text }}
              </li>
            </ul>
          </div>

          <p class="font-interface text-xs text-noir-muted">
            邏輯矩陣尚在裝訂中，敬請期待下一份卷宗更新（Sprint 4）。
          </p>
        </template>
      </div>
    </div>
  </div>
</template>
