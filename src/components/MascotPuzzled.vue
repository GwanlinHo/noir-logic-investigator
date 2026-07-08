<script setup>
// 主角姿勢元件：puzzled（GAME_PLAN_V2.md 2.3 節）
</script>

<template>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 460" role="img" aria-label="偵探小女生歪著頭困惑思考">
    <defs>
      <pattern id="tweed" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="9" height="9" fill="#8A7454"/>
        <line x1="0" y1="2.5" x2="9" y2="2.5" stroke="#6E5C42" stroke-width="1.8"/>
        <line x1="0" y1="6.5" x2="9" y2="6.5" stroke="#A08A62" stroke-width="1.1"/>
      </pattern>
    </defs>
      <!-- 長直髮側束（垂至腰際） -->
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
      <path d="M198 288 L210 304 L186 298 Z" fill="#F2EDE2" stroke="#D6CBB6" stroke-width="1.5"/>
      <path d="M222 288 L210 304 L234 298 Z" fill="#F2EDE2" stroke="#D6CBB6" stroke-width="1.5"/>
      <path d="M210 308 l-13 9 l1 -16 Z" fill="#44524E"/>
      <path d="M210 308 l13 9 l-1 -16 Z" fill="#44524E"/>
      <circle cx="210" cy="307" r="4.2" fill="#C2A678"/>
      <path d="M178 346 L242 346 L246 378 Q246 384 240 384 L216 384 L210 370 L204 384 L180 384 Q174 384 174 378 Z" fill="url(#tweed)" stroke="#6E5C42" stroke-width="2.5"/>
      <path d="M166 294 Q158 300 158 320 L160 364 Q160 372 170 372 L190 372 L194 291 Q178 288 166 294 Z" fill="url(#tweed)" stroke="#6E5C42" stroke-width="2.5"/>
      <path d="M254 294 Q262 300 262 320 L260 364 Q260 372 250 372 L230 372 L226 291 Q242 288 254 294 Z" fill="url(#tweed)" stroke="#6E5C42" stroke-width="2.5"/>
      <path d="M194 291 L186 312 L178 295 Z" fill="#A08A62"/>
      <path d="M226 291 L234 312 L242 295 Z" fill="#A08A62"/>
      <circle cx="188" cy="330" r="3.2" fill="#5C4F38"/>
      <circle cx="188" cy="348" r="3.2" fill="#5C4F38"/>
    </g>
  
    <!-- 短披肩（前開式呢料，露出襯衫領結） -->
    <g>
      <path d="M154 300 Q156 286 176 282 L196 284 Q192 316 178 326 Q160 320 154 300 Z" fill="url(#tweed)" stroke="#6E5C42" stroke-width="2.5"/>
      <path d="M266 300 Q264 286 244 282 L224 284 Q228 316 242 326 Q260 320 266 300 Z" fill="url(#tweed)" stroke="#6E5C42" stroke-width="2.5"/>
      <circle cx="210" cy="288" r="3.5" fill="#C2A678"/>
      <path d="M199 288 L221 288" stroke="#C2A678" stroke-width="2"/>
    </g>
  
  
    <!-- 左手臂：垂放拎著放大鏡（鏡面朝下，洩氣感） -->
    <path d="M160 300 Q136 330 142 362" fill="none" stroke="url(#tweed)" stroke-width="19" stroke-linecap="round"/>
    <circle cx="142" cy="374" r="13" fill="#EFDCC3" stroke="#C9B08A" stroke-width="3"/>
    <line x1="142" y1="384" x2="134" y2="402" stroke="#8F7A55" stroke-width="10" stroke-linecap="round"/>
    <circle cx="128" cy="420" r="17" fill="#BFD4CC" fill-opacity="0.16" stroke="#C2A678" stroke-width="6"/>
  
    <!-- 右手臂：抬起搔頭 -->
    <path d="M258 300 Q296 276 300 240" fill="none" stroke="url(#tweed)" stroke-width="19" stroke-linecap="round"/>
    <circle cx="298" cy="226" r="14" fill="#EFDCC3" stroke="#C9B08A" stroke-width="3"/>
  
    <!-- 金色問號 -->
    <text x="322" y="150" font-family="Georgia, 'Noto Serif TC', serif" font-size="82" font-weight="bold" fill="#C2A678" transform="rotate(12 340 130)">?</text>
    <text x="292" y="102" font-family="Georgia, 'Noto Serif TC', serif" font-size="46" fill="#8F7A55" transform="rotate(-8 300 96)">?</text>
  
    <!-- 頭部（向左歪，困惑神情） -->
    <g transform="rotate(-6 210 200) translate(210,0) scale(0.93,1) translate(-210,0)">
      <path d="M100 172 Q96 256 134 268 L286 268 Q324 256 320 172 Q318 100 210 96 Q102 100 100 172 Z" fill="#3B3128"/>
      <path d="M114 182 Q102 240 126 266 Q142 246 134 200 Z" fill="#3B3128"/>
      <path d="M306 182 Q318 240 294 266 Q278 246 286 200 Z" fill="#3B3128"/>
      <ellipse cx="210" cy="188" rx="94" ry="84" fill="#EFDCC3"/>
      <path d="M118 182 Q120 126 210 120 Q300 126 302 182 Q286 160 264 172 Q248 148 222 166 Q206 144 184 164 Q162 148 146 172 Q132 158 118 182 Z" fill="#3B3128"/>
      <path d="M122 140 Q128 72 210 68 Q292 72 298 140 Q256 122 210 122 Q164 122 122 140 Z" fill="url(#tweed)"/>
      <path d="M150 96 Q210 80 270 96" fill="none" stroke="#44524E" stroke-width="2.5"/>
      <ellipse cx="210" cy="136" rx="94" ry="12" fill="#6E5C42"/>
      <circle cx="210" cy="70" r="8" fill="#C2A678"/>
  
      <!-- 困惑的雙眼：瞳孔偏向上方（在想事情） -->
      <ellipse cx="162" cy="200" rx="13" ry="16" fill="#2A2422"/>
      <circle cx="158" cy="192" r="4.5" fill="#FFFFFF"/>
      <ellipse cx="258" cy="200" rx="13" ry="16" fill="#2A2422"/>
      <circle cx="254" cy="192" r="4.5" fill="#FFFFFF"/>
      <!-- 不對稱眉毛：左挑高、右壓低 -->
      <path d="M144 164 Q162 154 180 164" fill="none" stroke="#3B3128" stroke-width="5" stroke-linecap="round"/>
      <path d="M240 176 Q258 170 276 176" fill="none" stroke="#3B3128" stroke-width="5" stroke-linecap="round"/>
  
      <!-- 腮紅與困惑的波浪嘴 -->
      <ellipse cx="142" cy="230" rx="13" ry="8" fill="#C2A678" opacity="0.4"/>
      <ellipse cx="278" cy="230" rx="13" ry="8" fill="#C2A678" opacity="0.4"/>
      <path d="M190 246 q7 -7 14 0 q7 7 14 0" fill="none" stroke="#8A6B4F" stroke-width="5" stroke-linecap="round"/>
    </g>
  </svg>
</template>
