<script setup>
// Sprint 3：依 ui store（hash 導覽）切換首頁／難度選擇／關卡畫面，
// 不使用 vue-router（見 GAME_PLAN_V2.md 1.1 節）。
import { computed, onMounted } from 'vue'
import { useUiStore } from './stores/ui'
import HomeView from './views/HomeView.vue'
import StageSelectView from './views/StageSelectView.vue'
import StageView from './views/StageView.vue'
import TutorialView from './views/TutorialView.vue'
import CollectionView from './views/CollectionView.vue'

// 教學關 stage_id 全域唯一為 1（見 public/data/tutorial.json），一律走
// TutorialView（含互動導覽腳本與已完成後的重玩模式），其餘關卡走 StageView。
const TUTORIAL_STAGE_ID = 1

const ui = useUiStore()

// 掛載時依目前網址 hash 還原畫面，並開始監聽 hashchange
onMounted(() => ui.initFromHash())

const isTutorialStage = computed(
  () => ui.currentView === 'stage' && ui.currentStageId === TUTORIAL_STAGE_ID,
)
</script>

<template>
  <HomeView v-if="ui.currentView === 'home'" />
  <StageSelectView v-else-if="ui.currentView === 'select'" />
  <TutorialView v-else-if="isTutorialStage" />
  <StageView v-else-if="ui.currentView === 'stage'" />
  <CollectionView v-else-if="ui.currentView === 'collection'" />
  <HomeView v-else />
</template>
