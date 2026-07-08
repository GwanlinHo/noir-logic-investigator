<script setup>
// 結案檔案室（GAME_PLAN_V2.md 第 5.3 節）：蒐集進度總覽 + 已得卡片網格，
// 點卡片可放大檢視；空狀態顯示 MascotSleep（搭檔在檔案室睡著了）。
import { computed, onMounted, ref } from 'vue'
import { useUiStore } from '../stores/ui'
import { useProgressStore } from '../stores/progress'
import { useCatalogStore } from '../stores/catalog'
import { useCardsStore } from '../stores/cards'
import CaseCard from '../components/CaseCard.vue'
import MascotSleep from '../components/MascotSleep.vue'

// cards.json 目前固定 9 條里程碑（見 public/cards.json），卡池尚未載入完成前
// 用這個常數當分母，避免畫面短暫顯示「N/0」。
const MILESTONE_TOTAL_FALLBACK = 9

const ui = useUiStore()
const progress = useProgressStore()
const catalog = useCatalogStore()
const cardsStore = useCardsStore()

const selectedCard = ref(null)

onMounted(async () => {
  try {
    await cardsStore.loadPool()
  } catch (err) {
    // 離線且尚未快取到卡池：卡片鼓勵語會顯示空白，但不擋畫面
  }
  try {
    await catalog.loadIndex()
    const ids = catalog.difficultyIds
    await Promise.all(ids.map((id) => catalog.loadStages(id).catch(() => [])))
  } catch (err) {
    // 索引載入失敗時，蒐集進度分母暫時無法算出，畫面仍可顯示已得卡片
  }
})

// 結案卡分母：三個難度（不含教學關）題庫陣列長度總和。
const totalStages = computed(() => {
  const ids = catalog.difficultyIds ?? []
  return ids.reduce((sum, id) => sum + (catalog.stagesByDifficulty[id]?.length ?? 0), 0)
})

const clearCount = computed(() => progress.cards.filter((c) => c.type === 'clear').length)
const gritCount = computed(() => progress.cards.filter((c) => c.type === 'grit').length)
const milestoneCount = computed(() => progress.cards.filter((c) => c.type === 'milestone').length)
const milestoneTotal = computed(() => cardsStore.pool?.milestone?.length ?? MILESTONE_TOTAL_FALLBACK)

// 最新獲得的卡片排在最前面
const sortedCards = computed(() =>
  [...progress.cards].sort((a, b) => (a.earned_at < b.earned_at ? 1 : -1)),
)

function openCard(card) {
  selectedCard.value = card
}

function closeCard() {
  selectedCard.value = null
}

function backHome() {
  ui.goHome()
}
</script>

<template>
  <div class="min-h-screen px-4 py-6 md:px-10 md:py-10 bg-noir-bg text-noir-paper">
    <div class="max-w-4xl mx-auto flex flex-col gap-6">
      <div class="flex items-center justify-between">
        <button
          type="button"
          class="font-interface text-sm text-noir-muted hover:text-noir-accent transition-colors"
          @click="backHome"
        >
          [ 返回事務所 ]
        </button>
        <h2 class="font-story text-xl md:text-2xl text-noir-paper tracking-wide">結案檔案室</h2>
      </div>

      <!-- 蒐集進度 -->
      <div
        class="rounded-lg border border-noir-gridLine bg-noir-gridBg/60 p-4 flex flex-wrap gap-x-8 gap-y-2 justify-center"
      >
        <p class="font-interface text-sm">
          結案卡
          <span class="text-noir-accent font-semibold">{{ clearCount }}</span>
          / {{ totalStages }}
        </p>
        <p class="font-interface text-sm">
          里程碑卡
          <span class="text-noir-copper font-semibold">{{ milestoneCount }}</span>
          / {{ milestoneTotal }}
        </p>
        <p class="font-interface text-sm">
          毅力卡
          <span class="text-noir-accent font-semibold">{{ gritCount }}</span>
          張
        </p>
      </div>

      <!-- 空狀態 -->
      <div
        v-if="progress.cards.length === 0"
        class="flex flex-col items-center gap-4 py-16 text-center"
      >
        <div class="w-40 md:w-52">
          <MascotSleep />
        </div>
        <p class="font-story text-base text-noir-paper/85 leading-relaxed max-w-sm">
          檔案室空空的，搭檔趴在桌上睡著了。去破第一樁案子叫醒她吧。
        </p>
      </div>

      <!-- 卡片網格 -->
      <!-- 卡片內容較多，手機單欄顯示避免文字被縮小的卡面裁切（見 CaseCard.vue） -->
      <div v-else class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <button
          v-for="card in sortedCards"
          :key="card.card_id"
          type="button"
          class="flex justify-center"
          @click="openCard(card)"
        >
          <!-- 縮圖用 compact 模式隱藏 teaser，避免窄卡（桌機四欄約 212px 寬）在標題與
               teaser 皆斷 2 行時內容溢出卡面下緣；放大檢視 modal 的全寬卡維持完整內容。 -->
          <CaseCard :card="card" :start-flipped="true" :compact="true" />
        </button>
      </div>
    </div>

    <!-- 放大檢視 -->
    <div
      v-if="selectedCard"
      class="fixed inset-0 z-50 flex items-center justify-center bg-noir-abyss/90 px-4"
      @click.self="closeCard"
    >
      <div class="max-w-sm w-full flex flex-col items-center gap-4">
        <CaseCard :card="selectedCard" :start-flipped="true" />
        <button
          type="button"
          class="font-interface text-sm bg-noir-accent text-noir-bg font-semibold px-5 py-2 rounded-lg hover:opacity-90 transition-opacity"
          @click="closeCard"
        >
          收起卷宗
        </button>
      </div>
    </div>
  </div>
</template>
