<script setup>
// Sprint 3：依 ui store（hash 導覽）切換首頁／難度選擇／關卡畫面，
// 不使用 vue-router（見 GAME_PLAN_V2.md 1.1 節）。
import { onMounted } from 'vue'
import { useUiStore } from './stores/ui'
import HomeView from './views/HomeView.vue'
import StageSelectView from './views/StageSelectView.vue'
import StageView from './views/StageView.vue'

const ui = useUiStore()

// 掛載時依目前網址 hash 還原畫面，並開始監聽 hashchange
onMounted(() => ui.initFromHash())
</script>

<template>
  <HomeView v-if="ui.currentView === 'home'" />
  <StageSelectView v-else-if="ui.currentView === 'select'" />
  <StageView v-else-if="ui.currentView === 'stage'" />
  <HomeView v-else />
</template>
