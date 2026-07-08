<script setup>
// 組合多個 LogicGrid（GAME_PLAN_V2.md 2.2.4、3.1 節）。
// 桌機：anchored 橫排；full 依 rowBand/colIndex 排成經典階梯。
// 手機：一次顯示一個子矩陣 + 上方分頁籤（可點籤或按鈕左右切換）。
import { computed, ref, watch } from 'vue'
import LogicGrid from './LogicGrid.vue'
import { categoryShortLabel } from '../composables/useMatrix'

const props = defineProps({
  subgrids: { type: Array, required: true },
  gridMode: { type: String, default: 'anchored' },
  getValue: { type: Function, required: true },
  isDerived: { type: Function, required: true },
  highlightKey: { type: String, default: null },
  interactive: { type: Boolean, default: true },
})

const emit = defineEmits(['toggle'])

const activeIndex = ref(0)
watch(
  () => props.subgrids,
  () => {
    activeIndex.value = 0
  },
)

function tabLabel(sg) {
  return `${categoryShortLabel(sg.catA)} x ${categoryShortLabel(sg.catB)}`
}

function prev() {
  if (!props.subgrids.length) return
  activeIndex.value = (activeIndex.value - 1 + props.subgrids.length) % props.subgrids.length
}

function next() {
  if (!props.subgrids.length) return
  activeIndex.value = (activeIndex.value + 1) % props.subgrids.length
}

const desktopColumnCount = computed(() => {
  if (!props.subgrids.length) return 1
  return Math.max(...props.subgrids.map((sg) => sg.colIndex)) + 1
})

function gridPositionStyle(sg) {
  return {
    gridRow: sg.rowBand + 1,
    gridColumn: sg.colIndex + 1,
  }
}

function onToggle(key) {
  emit('toggle', key)
}
</script>

<template>
  <div>
    <!-- 桌機（md 以上） -->
    <div class="hidden md:block">
      <div v-if="gridMode === 'full'" class="grid gap-6" :style="{ gridTemplateColumns: `repeat(${desktopColumnCount}, auto)` }">
        <div v-for="sg in subgrids" :key="sg.key" :style="gridPositionStyle(sg)">
          <p class="font-interface text-[11px] text-noir-muted mb-1 text-center">{{ tabLabel(sg) }}</p>
          <LogicGrid
            :subgrid="sg"
            :get-value="getValue"
            :is-derived="isDerived"
            :highlight-key="highlightKey"
            :interactive="interactive"
            @toggle="onToggle"
          />
        </div>
      </div>
      <div v-else class="flex flex-wrap gap-6 justify-center">
        <div v-for="sg in subgrids" :key="sg.key">
          <p class="font-interface text-[11px] text-noir-muted mb-1 text-center">{{ tabLabel(sg) }}</p>
          <LogicGrid
            :subgrid="sg"
            :get-value="getValue"
            :is-derived="isDerived"
            :highlight-key="highlightKey"
            :interactive="interactive"
            @toggle="onToggle"
          />
        </div>
      </div>
    </div>

    <!-- 手機：一次一個子網格 + 分頁籤，可點籤或按鈕左右切換 -->
    <div class="md:hidden flex flex-col items-center gap-3">
      <div class="flex gap-2 overflow-x-auto max-w-full pb-1 snap-x scroll-smooth" style="scrollbar-width: thin">
        <button
          v-for="(sg, i) in subgrids"
          :key="sg.key"
          type="button"
          class="font-interface text-xs px-3 py-1.5 rounded-full border whitespace-nowrap snap-start transition-colors motion-reduce:transition-none"
          :class="
            i === activeIndex
              ? 'border-noir-accent text-noir-accent bg-noir-accent/10'
              : 'border-noir-gridLine text-noir-muted'
          "
          @click="activeIndex = i"
        >
          {{ tabLabel(sg) }}
        </button>
      </div>

      <div class="flex items-center gap-3">
        <button
          type="button"
          class="font-interface text-noir-muted px-2 py-3 text-lg disabled:opacity-30"
          :disabled="subgrids.length <= 1"
          aria-label="上一個子網格"
          @click="prev"
        >
          &#10094;
        </button>

        <LogicGrid
          v-if="subgrids[activeIndex]"
          :subgrid="subgrids[activeIndex]"
          :get-value="getValue"
          :is-derived="isDerived"
          :highlight-key="highlightKey"
          :interactive="interactive"
          @toggle="onToggle"
        />

        <button
          type="button"
          class="font-interface text-noir-muted px-2 py-3 text-lg disabled:opacity-30"
          :disabled="subgrids.length <= 1"
          aria-label="下一個子網格"
          @click="next"
        >
          &#10095;
        </button>
      </div>
    </div>
  </div>
</template>
