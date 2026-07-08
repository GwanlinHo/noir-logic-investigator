<script setup>
// 事務所首頁：Sprint 1 占位內容搬移至此，並補上導覽互動（Sprint 3）。
import MascotMain from '../components/MascotMain.vue'
import { useUiStore } from '../stores/ui'
import { useProgressStore } from '../stores/progress'

const ui = useUiStore()
const progress = useProgressStore()

function startInvestigation() {
  ui.goSelect('easy')
}

function openTutorial() {
  // 教學關為固定腳本，stage_id 全域唯一為 1（見 public/data/tutorial.json）
  ui.goStage(1)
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
      歡迎回來，搭檔 {{ progress.partner_name }}。事務所的卷宗還在等你。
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
    </div>
  </div>
</template>
