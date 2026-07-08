<script setup>
// 子矩陣渲染元件（GAME_PLAN_V2.md 2.2 節）。單一子矩陣的表頭 + 格子，
// 三態顯示（空白 / X / O），格子最小 48x48px 供觸控，點擊有短暫視覺回饋。
import { computed } from 'vue'
import { cellKey, categoryShortLabel } from '../composables/useMatrix'

const props = defineProps({
  subgrid: { type: Object, required: true },
  getValue: { type: Function, required: true },
  isDerived: { type: Function, required: true },
  // 教學關用：指定唯一可點的格子 key，其餘格子遮暗且不可互動。
  // 傳空字串（而非 null）可讓「整個子矩陣都遮暗、沒有任何格子可點」。
  highlightKey: { type: String, default: null },
  interactive: { type: Boolean, default: true },
})

const emit = defineEmits(['toggle'])

const cornerLabel = computed(
  () => `${categoryShortLabel(props.subgrid.catA)}╲${categoryShortLabel(props.subgrid.catB)}`,
)

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${props.subgrid.headersB.length + 1}, minmax(48px, 1fr))`,
}))

function keyFor(valA, valB) {
  return cellKey(props.subgrid.catA, valA, props.subgrid.catB, valB)
}

function isHighlightActive() {
  return props.highlightKey !== null && props.highlightKey !== undefined
}

function isDimmed(key) {
  return isHighlightActive() && key !== props.highlightKey
}

function isClickable(key) {
  if (!props.interactive) return false
  if (isHighlightActive()) return key === props.highlightKey
  return true
}

function onCellClick(key) {
  if (!isClickable(key)) return
  emit('toggle', key)
}
</script>

<template>
  <div class="inline-block select-none">
    <div class="grid gap-[2px]" :style="gridStyle">
      <!-- 角落格：標示行╲列類別 -->
      <div
        class="flex items-center justify-center border border-noir-gridLine bg-noir-abyss text-noir-muted text-[10px] font-interface"
        style="min-width: 48px; min-height: 48px"
      >
        {{ cornerLabel }}
      </div>

      <!-- 欄標題：字級縮小、允許換行，手機可讀優先 -->
      <div
        v-for="valB in subgrid.headersB"
        :key="'colh-' + valB"
        class="flex items-center justify-center text-center border border-noir-gridLine bg-noir-abyss text-noir-paper text-[9px] leading-tight font-interface px-0.5 break-words"
        style="min-width: 48px; min-height: 48px"
      >
        {{ valB }}
      </div>

      <!-- 每一列：列標題 + 該列所有格子 -->
      <template v-for="valA in subgrid.headersA" :key="'row-' + valA">
        <div
          class="flex items-center justify-center text-center border border-noir-gridLine bg-noir-abyss text-noir-paper text-[9px] leading-tight font-interface px-0.5 break-words"
          style="min-width: 48px; min-height: 48px"
        >
          {{ valA }}
        </div>

        <button
          v-for="valB in subgrid.headersB"
          :key="keyFor(valA, valB)"
          type="button"
          class="relative flex items-center justify-center border border-noir-gridLine bg-noir-gridBg transition-all duration-150 motion-reduce:transition-none active:scale-90 active:brightness-125"
          :class="[
            isDimmed(keyFor(valA, valB)) ? 'opacity-20' : '',
            isClickable(keyFor(valA, valB)) ? 'cursor-pointer hover:border-noir-accent/70' : 'cursor-default',
          ]"
          style="min-width: 48px; min-height: 48px"
          :disabled="!isClickable(keyFor(valA, valB))"
          :aria-label="`${subgrid.catA} ${valA} 與 ${subgrid.catB} ${valB} 的推論格`"
          @click="onCellClick(keyFor(valA, valB))"
        >
          <svg v-if="getValue(keyFor(valA, valB)) === 2" viewBox="0 0 24 24" class="w-6 h-6">
            <circle cx="12" cy="12" r="8.5" fill="none" class="stroke-noir-accent" stroke-width="4" />
          </svg>
          <svg
            v-else-if="getValue(keyFor(valA, valB)) === 1"
            viewBox="0 0 24 24"
            class="w-5 h-5"
            :class="isDerived(keyFor(valA, valB)) ? 'opacity-40' : 'opacity-100'"
          >
            <line x1="4" y1="4" x2="20" y2="20" class="stroke-noir-muted" stroke-width="3.5" stroke-linecap="round" />
            <line x1="20" y1="4" x2="4" y2="20" class="stroke-noir-muted" stroke-width="3.5" stroke-linecap="round" />
          </svg>
        </button>
      </template>
    </div>
  </div>
</template>
