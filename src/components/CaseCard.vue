<script setup>
// 鼓勵卡片卡面元件（GAME_PLAN_V2.md 第 5 章）：結案卡／毅力卡／里程碑卡共用同一元件，
// 依 card.type 切換底色與 SVG 邊框樣式（羊皮紙底＋霧金細框／深夜綠底／紅銅粗框）。
// 翻牌動效純 CSS 3D transform（不引入動畫函式庫），尊重 prefers-reduced-motion（見 2.4 節）。
// card 形狀見 src/stores/cards.js issueCards()：
//   { card_id, type: 'clear'|'grit'|'milestone', stage_id, quote_id 或 milestone_key,
//     earned_at, stats: {elapsed, hints_used, wrong_submits} | null }
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useCatalogStore } from '../stores/catalog'
import { useCardsStore } from '../stores/cards'
import MascotCheer from './MascotCheer.vue'

const props = defineProps({
  card: { type: Object, required: true },
  // 收藏冊放大檢視時直接顯示正面、不跑翻牌動效（已經翻過一次了）；
  // 過關發卡流程維持預設 false，才會有翻牌動效。
  startFlipped: { type: Boolean, default: false },
  // 縮圖模式（結案檔案室網格用）：隱藏下一關 teaser。窄縮圖卡（桌機四欄約 212px 寬）
  // 在標題與 teaser 皆斷 2 行時，固定 3 行高引言容器會把 teaser 推出卡面下緣被裁切；
  // 縮圖本就是概覽用途，teaser 留給放大檢視與過關畫面（300px 全寬卡）即可。
  compact: { type: Boolean, default: false },
})

const catalog = useCatalogStore()
const cardsStore = useCardsStore()

const flipped = ref(props.startFlipped)
let flipTimer = null

function flipNow() {
  if (flipped.value) return
  if (flipTimer) {
    clearTimeout(flipTimer)
    flipTimer = null
  }
  flipped.value = true
}

onMounted(() => {
  if (props.startFlipped) return
  const prefersReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (prefersReduced) {
    // 減少動態效果：不跑翻牌動畫，直接顯示正面。
    flipped.value = true
    return
  }
  flipTimer = setTimeout(() => {
    flipped.value = true
    flipTimer = null
  }, 600)
})

onUnmounted(() => {
  if (flipTimer) clearTimeout(flipTimer)
})

const stage = computed(() =>
  props.card.stage_id != null ? catalog.getStage(props.card.stage_id) : null,
)

const milestoneDef = computed(() =>
  props.card.type === 'milestone'
    ? (cardsStore.pool?.milestone ?? []).find((m) => m.key === props.card.milestone_key) ?? null
    : null,
)

const quoteText = computed(() => {
  if (props.card.type === 'milestone') return milestoneDef.value?.text ?? ''
  const pool = cardsStore.pool?.[props.card.type] ?? []
  return pool.find((q) => q.id === props.card.quote_id)?.text ?? ''
})

const typeLabel = computed(() => {
  if (props.card.type === 'clear') return '結案卡'
  if (props.card.type === 'grit') return '毅力卡'
  return '里程碑卡'
})

const caseNumberLabel = computed(() => (stage.value ? `第 ${stage.value.stage_id} 號卷宗` : ''))

const elapsedLabel = computed(() => {
  const total = props.card.stats?.elapsed ?? 0
  const mm = String(Math.floor(total / 60)).padStart(2, '0')
  const ss = String(total % 60).padStart(2, '0')
  return `${mm}:${ss}`
})

// 下一關 teaser：從 catalog 同難度題庫陣列取下一關 title，最後一關顯示固定文案。
const nextStageTitle = computed(() => {
  if (!stage.value) return null
  const arr = catalog.stagesByDifficulty[stage.value.difficulty] ?? []
  const idx = arr.findIndex((s) => s.stage_id === stage.value.stage_id)
  return idx >= 0 && idx + 1 < arr.length ? arr[idx + 1].title : null
})

const teaserText = computed(() => {
  if (!stage.value) return ''
  return nextStageTitle.value
    ? `下一份卷宗已經送到：《${nextStageTitle.value}》。`
    : '事務所暫時清閒了，下一樁案子還沒上門。'
})

const faceClass = computed(() => {
  if (props.card.type === 'grit') return 'bg-noir-gridBg text-noir-paper'
  if (props.card.type === 'milestone') return 'bg-noir-abyss text-noir-paper'
  return 'bg-noir-paper text-noir-abyss'
})

const showStatsAndTeaser = computed(() => props.card.type !== 'milestone' && stage.value)
</script>

<template>
  <div class="case-card-flip" :class="{ 'is-flipped': flipped }" @click="flipNow">
    <div class="case-card-flip-inner">
      <!-- 卡背：墨碳深淵底，放大鏡紋，未翻牌前顯示 -->
      <div class="case-card-face case-card-back">
        <svg viewBox="0 0 240 336" class="w-full h-full" preserve-aspect-ratio="none" aria-hidden="true">
          <rect width="240" height="336" fill="var(--color-noir-abyss)" />
          <defs>
            <pattern id="caseCardBackTile" width="60" height="60" patternUnits="userSpaceOnUse">
              <g stroke="var(--color-noir-accent)" stroke-opacity="0.16" stroke-width="2" fill="none">
                <circle cx="20" cy="20" r="10" />
                <line x1="27" y1="27" x2="38" y2="38" stroke-linecap="round" />
              </g>
            </pattern>
          </defs>
          <rect width="240" height="336" fill="url(#caseCardBackTile)" />
          <circle cx="120" cy="150" r="46" fill="none" stroke="var(--color-noir-accent)" stroke-opacity="0.55" stroke-width="6" />
          <line x1="152" y1="182" x2="180" y2="210" stroke="var(--color-noir-accent)" stroke-opacity="0.55" stroke-width="10" stroke-linecap="round" />
          <rect x="14" y="14" width="212" height="308" rx="10" fill="none" stroke="var(--color-noir-accent)" stroke-opacity="0.4" stroke-width="2" />
          <text x="120" y="260" text-anchor="middle" font-family="serif" font-size="16" fill="var(--color-noir-paper)" fill-opacity="0.55">
            點一下，看看這次的卷宗結果
          </text>
        </svg>
      </div>

      <!-- 卡面：依 type 決定底色，上覆 SVG 邊框（結案/毅力＝霧金細框、里程碑＝紅銅粗框） -->
      <div class="case-card-face case-card-front" :class="faceClass">
        <svg
          class="case-card-frame-svg"
          viewBox="0 0 240 336"
          preserve-aspect-ratio="none"
          aria-hidden="true"
        >
          <rect
            x="10"
            y="10"
            width="220"
            height="316"
            rx="12"
            fill="none"
            :stroke="card.type === 'milestone' ? 'var(--color-noir-copper)' : 'var(--color-noir-accent)'"
            :stroke-width="card.type === 'milestone' ? 9 : 3"
          />
          <g :fill="card.type === 'milestone' ? 'var(--color-noir-copper)' : 'var(--color-noir-accent)'">
            <path d="M10 34 L10 10 L34 10 L34 16 L16 16 L16 34 Z" />
            <path d="M230 34 L230 10 L206 10 L206 16 L224 16 L224 34 Z" />
            <path d="M10 302 L10 326 L34 326 L34 320 L16 320 L16 302 Z" />
            <path d="M230 302 L230 326 L206 326 L206 320 L224 320 L224 302 Z" />
          </g>
        </svg>

        <div class="relative z-10 h-full p-4 flex flex-col items-center gap-2 text-center">
          <div class="w-14 h-14 shrink-0">
            <MascotCheer class="w-full h-full" />
          </div>

          <p
            class="font-interface text-[10px] tracking-[0.3em] uppercase"
            :class="card.type === 'milestone' ? 'text-noir-copper' : 'text-noir-accent'"
          >
            {{ typeLabel }}
          </p>

          <p v-if="card.type === 'milestone'" class="font-story text-lg leading-snug">
            {{ milestoneDef?.title }}
          </p>
          <template v-else>
            <p class="font-interface text-xs opacity-70">{{ caseNumberLabel }}</p>
            <p class="font-story text-sm leading-snug">{{ stage?.title }}</p>
          </template>

          <!-- 鼓勵語：有統計列的卡型（結案卡/毅力卡）改用固定高度容器 + overflow 安全裁切
               （.case-quote-fixed），不用 flex-1 + line-clamp——此版 Chromium 上 line-clamp
               的 -webkit-box 與 flex-1 組合會使兩行以上文字溢出 flex 項目、與下方統計列重疊。
               里程碑卡（無統計列）不受影響，維持原本 flex-1 版面不動。 -->
          <p
            class="font-story text-sm leading-relaxed px-1"
            :class="showStatsAndTeaser ? 'case-quote-fixed' : 'flex-1 overflow-y-auto'"
          >
            {{ quoteText }}
          </p>

          <div
            v-if="showStatsAndTeaser"
            class="font-interface text-xs flex gap-4 justify-center w-full border-t pt-2 border-current/20 shrink-0 mt-auto"
          >
            <span>用時 {{ elapsedLabel }}</span>
            <span>提示 {{ card.stats?.hints_used ?? 0 }} 次</span>
          </div>
          <p
            v-if="showStatsAndTeaser && !compact"
            class="font-interface text-[11px] italic opacity-75 line-clamp-2 shrink-0"
          >
            {{ teaserText }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.case-card-flip {
  width: 100%;
  max-width: 300px;
  aspect-ratio: 5 / 7;
  perspective: 1400px;
  cursor: pointer;
}
.case-card-flip-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.6s ease;
}
.case-card-flip.is-flipped .case-card-flip-inner {
  transform: rotateY(180deg);
}
.case-card-face {
  position: absolute;
  inset: 0;
  border-radius: 0.75rem;
  overflow: hidden;
  backface-visibility: hidden;
}
.case-card-back {
  background: var(--color-noir-abyss);
}
.case-card-front {
  transform: rotateY(180deg);
}
.case-card-frame-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
/* 結案卡/毅力卡的鼓勵語固定高度容器：恰好 3 行（text-sm 0.875rem x leading-relaxed 1.625），
   超出部分安全裁切，與下方統計列（mt-auto 貼齊卡面底部）永不重疊。
   卡池鼓勵語最長約 40 字，於卡面寬度下至多 3 行，正常情況不會被裁到。 */
.case-quote-fixed {
  flex: none;
  height: calc(3 * 1.625em);
  overflow: hidden;
}

@media (prefers-reduced-motion: reduce) {
  .case-card-flip-inner {
    transition: none;
  }
}
</style>
