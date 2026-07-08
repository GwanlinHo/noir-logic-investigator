<script setup>
// 事務所首頁：Sprint 1 占位內容搬移至此，並補上導覽互動（Sprint 3）。
// Sprint 4 新增：首次啟動的搭檔命名流程（partner_name 為 null 時顯示置中卡片）。
import { ref } from 'vue'
import MascotMain from '../components/MascotMain.vue'
import { useUiStore } from '../stores/ui'
import { useProgressStore } from '../stores/progress'

const DEFAULT_PARTNER_NAME = '小偵探'
const NAME_MAX_LENGTH = 8

const ui = useUiStore()
const progress = useProgressStore()

const nameInput = ref('')

function startInvestigation() {
  ui.goSelect('easy')
}

function openTutorial() {
  // 教學關為固定腳本，stage_id 全域唯一為 1（見 public/data/tutorial.json）
  ui.goStage(1)
}

function openCollection() {
  ui.goCollection()
}

function confirmName() {
  const trimmed = nameInput.value.trim().slice(0, NAME_MAX_LENGTH)
  progress.setPartnerName(trimmed || DEFAULT_PARTNER_NAME)
}

function skipName() {
  progress.setPartnerName(DEFAULT_PARTNER_NAME)
}
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center gap-6 px-6 text-center bg-noir-bg">
    <h1 class="font-story text-4xl md:text-5xl text-noir-paper tracking-wide">
      世紀末邏輯偵探
    </h1>
    <p class="font-interface text-sm md:text-base text-noir-muted tracking-widest uppercase">
      Noir Logic Investigator
    </p>

    <div id="mascot-slot" class="w-48 md:w-64">
      <MascotMain />
    </div>

    <p v-if="progress.partner_name" class="font-interface text-noir-paper/80 text-sm">
      你的搭檔「{{ progress.partner_name }}」已經在事務所等你，準備好就出發吧。
    </p>

    <div class="flex flex-col gap-3 items-center">
      <button
        type="button"
        class="font-interface bg-noir-accent text-noir-bg font-semibold px-8 py-3 rounded-lg shadow-lg hover:opacity-90 transition-opacity"
        @click="startInvestigation"
      >
        開始調查
      </button>

      <button
        v-if="!progress.tutorial_done"
        type="button"
        class="font-interface border border-noir-accent text-noir-accent px-6 py-2 rounded-lg text-sm hover:bg-noir-accent/10 transition-colors"
        @click="openTutorial"
      >
        新手教學：偵探入門
      </button>

      <button
        type="button"
        class="font-interface text-noir-muted px-6 py-2 rounded-lg text-sm hover:text-noir-accent transition-colors"
        @click="openCollection"
      >
        結案檔案室
      </button>
    </div>

    <!-- 首次啟動命名流程：partner_name 為 null 時顯示置中卡片，蓋住整個首頁，
         直到玩家確認命名或選擇跳過（用預設名「小偵探」）才會消失。 -->
    <div
      v-if="progress.partner_name === null"
      class="fixed inset-0 z-50 flex items-center justify-center bg-noir-abyss/85 px-6"
    >
      <div class="max-w-sm w-full rounded-lg border border-noir-accent/60 bg-noir-gridBg p-6 flex flex-col gap-4 text-left">
        <div class="w-20 mx-auto">
          <MascotMain />
        </div>
        <h3 class="font-story text-lg text-noir-accent text-center">為你的搭檔取個名字</h3>
        <p class="font-interface text-sm text-noir-paper/85 leading-relaxed text-center">
          往後每一份卷宗，她都會陪你一起查案。給她取個名字吧——之後隨時都能在對話裡叫她。
        </p>
        <input
          v-model="nameInput"
          type="text"
          :maxlength="NAME_MAX_LENGTH"
          placeholder="輸入搭檔的名字"
          class="font-interface text-sm bg-noir-bg border border-noir-gridLine rounded-lg px-3 py-2 text-noir-paper placeholder:text-noir-muted focus:outline-none focus:border-noir-accent"
          @keyup.enter="confirmName"
        />
        <div class="flex flex-col gap-2">
          <button
            type="button"
            class="font-interface text-sm bg-noir-accent text-noir-bg font-semibold px-4 py-2.5 rounded-lg hover:opacity-90 transition-opacity"
            @click="confirmName"
          >
            確認命名
          </button>
          <button
            type="button"
            class="font-interface text-xs text-noir-muted hover:text-noir-paper transition-colors self-center"
            @click="skipName"
          >
            跳過，使用預設名「{{ DEFAULT_PARTNER_NAME }}」
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
