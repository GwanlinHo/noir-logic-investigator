<script setup>
// Sprint 1 占位首頁：僅供骨架與部署管線驗證，無互動功能。
// 真實遊戲流程於後續 Sprint 由 dev-ui 補上。
import MascotMain from './components/MascotMain.vue'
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

    <button
      type="button"
      class="font-interface bg-noir-accent text-noir-bg font-semibold px-8 py-3 rounded-lg shadow-lg hover:opacity-90 transition-opacity"
    >
      開始調查
    </button>
  </div>
</template>
