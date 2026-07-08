<script setup>
// 主角姿勢元件：抱卷宗打瞌睡（收藏冊空狀態、閒置彩蛋用）
</script>

<template>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 460" role="img" aria-label="偵探小女生抱著卷宗打瞌睡">
    <defs>
      <pattern id="tweed" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="9" height="9" fill="#8A7454"/>
        <line x1="0" y1="2.5" x2="9" y2="2.5" stroke="#6E5C42" stroke-width="1.8"/>
        <line x1="0" y1="6.5" x2="9" y2="6.5" stroke="#A08A62" stroke-width="1.1"/>
      </pattern>
    </defs>
  
    <!-- 睡意符號 -->
    <text x="316" y="128" font-family="Georgia, serif" font-size="56" font-weight="bold" fill="#C2A678" transform="rotate(12 330 112)">Z</text>
    <text x="292" y="170" font-family="Georgia, serif" font-size="34" fill="#8F7A55" transform="rotate(-6 300 160)">z</text>
  
    <!-- 長直髮側束 -->
    <path d="M112 200 Q100 292 120 354 Q130 366 140 352 Q130 284 134 214 Z" fill="#3B3128"/>
    <path d="M308 200 Q320 292 300 354 Q290 366 280 352 Q290 284 286 214 Z" fill="#3B3128"/>
  
    <!-- 身體：白襯衫領結、呢料外套短褲、長筒綁帶靴 -->
    <g>
      <rect x="188" y="372" width="14" height="28" rx="6" fill="#EFDCC3"/>
      <rect x="218" y="372" width="14" height="28" rx="6" fill="#EFDCC3"/>
      <rect x="183" y="392" width="24" height="42" rx="9" fill="#3B3128"/>
      <rect x="213" y="392" width="24" height="42" rx="9" fill="#3B3128"/>
      <path d="M189 402 h12 M189 410 h12 M189 418 h12" stroke="#6B5B44" stroke-width="2"/>
      <path d="M219 402 h12 M219 410 h12 M219 418 h12" stroke="#6B5B44" stroke-width="2"/>
      <ellipse cx="196" cy="436" rx="17" ry="8" fill="#2A231C"/>
      <ellipse cx="226" cy="436" rx="17" ry="8" fill="#2A231C"/>
      <path d="M182 288 L238 288 L236 350 L184 350 Z" fill="#E6DFD3"/>
      <path d="M178 346 L242 346 L246 378 Q246 384 240 384 L216 384 L210 370 L204 384 L180 384 Q174 384 174 378 Z" fill="url(#tweed)" stroke="#6E5C42" stroke-width="2.5"/>
      <path d="M166 294 Q158 300 158 320 L160 364 Q160 372 170 372 L190 372 L194 291 Q178 288 166 294 Z" fill="url(#tweed)" stroke="#6E5C42" stroke-width="2.5"/>
      <path d="M254 294 Q262 300 262 320 L260 364 Q260 372 250 372 L230 372 L226 291 Q242 288 254 294 Z" fill="url(#tweed)" stroke="#6E5C42" stroke-width="2.5"/>
    </g>
  
    <!-- 抱在胸前的卷宗 -->
    <g transform="rotate(-5 210 330)">
      <rect x="176" y="308" width="68" height="46" rx="4" fill="#E6DFD3" stroke="#B8AE9C" stroke-width="2.5"/>
      <path d="M176 322 L244 322" stroke="#B8AE9C" stroke-width="2"/>
      <circle cx="210" cy="338" r="6" fill="none" stroke="#8F7A55" stroke-width="2"/>
      <path d="M210 338 L216 344" stroke="#8F7A55" stroke-width="2"/>
    </g>
    <!-- 環抱卷宗的雙臂 -->
    <path d="M160 300 Q148 330 178 344" fill="none" stroke="url(#tweed)" stroke-width="19" stroke-linecap="round"/>
    <path d="M258 300 Q272 330 242 344" fill="none" stroke="url(#tweed)" stroke-width="19" stroke-linecap="round"/>
    <circle cx="186" cy="346" r="12" fill="#EFDCC3" stroke="#C9B08A" stroke-width="3"/>
    <circle cx="236" cy="348" r="12" fill="#EFDCC3" stroke="#C9B08A" stroke-width="3"/>
  
    <!-- 頭部（重重地歪向一側，睡著了） -->
    <g transform="rotate(-9 210 210)">
      <path d="M100 172 Q96 256 134 268 L286 268 Q324 256 320 172 Q318 100 210 96 Q102 100 100 172 Z" fill="#3B3128"/>
      <path d="M114 182 Q102 240 126 266 Q142 246 134 200 Z" fill="#3B3128"/>
      <path d="M306 182 Q318 240 294 266 Q278 246 286 200 Z" fill="#3B3128"/>
      <ellipse cx="210" cy="188" rx="94" ry="84" fill="#EFDCC3"/>
      <path d="M118 182 Q120 126 210 120 Q300 126 302 182 Q286 160 264 172 Q248 148 222 166 Q206 144 184 164 Q162 148 146 172 Q132 158 118 182 Z" fill="#3B3128"/>
      <!-- 歪掉的獵鹿帽 -->
      <g transform="rotate(-7 210 110)">
        <path d="M122 140 Q128 72 210 68 Q292 72 298 140 Q256 122 210 122 Q164 122 122 140 Z" fill="url(#tweed)"/>
        <path d="M150 96 Q210 80 270 96" fill="none" stroke="#44524E" stroke-width="2.5"/>
        <ellipse cx="210" cy="136" rx="94" ry="12" fill="#6E5C42"/>
        <circle cx="210" cy="70" r="8" fill="#C2A678"/>
      </g>
  
      <!-- 閉上的雙眼（下彎弧線）與放鬆的眉 -->
      <path d="M146 202 Q162 212 178 202" fill="none" stroke="#2A2422" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M242 202 Q258 212 274 202" fill="none" stroke="#2A2422" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M144 176 Q162 168 180 174" fill="none" stroke="#3B3128" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M240 174 Q258 168 276 176" fill="none" stroke="#3B3128" stroke-width="4.5" stroke-linecap="round"/>
  
      <!-- 腮紅與微張的嘴 -->
      <ellipse cx="142" cy="228" rx="13" ry="8" fill="#C2A678" opacity="0.4"/>
      <ellipse cx="278" cy="228" rx="13" ry="8" fill="#C2A678" opacity="0.4"/>
      <ellipse cx="206" cy="246" rx="8" ry="10" fill="#8A6B4F"/>
    </g>
  </svg>
</template>
