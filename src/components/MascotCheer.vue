<script setup>
// 主角姿勢元件：cheer（GAME_PLAN_V2.md 2.3 節）
</script>

<template>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 460" role="img" aria-label="偵探小女生舉帽歡呼慶祝破案">
    <defs>
      <pattern id="tweed" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="9" height="9" fill="#8A7454"/>
        <line x1="0" y1="2.5" x2="9" y2="2.5" stroke="#6E5C42" stroke-width="1.8"/>
        <line x1="0" y1="6.5" x2="9" y2="6.5" stroke="#A08A62" stroke-width="1.1"/>
      </pattern>
    </defs>
    <!-- 慶祝光點 -->
    <g fill="#C2A678">
      <path d="M84 130 l7 12 -7 12 -7 -12 Z"/>
      <path d="M348 250 l6 10 -6 10 -6 -10 Z"/>
      <path d="M64 280 l5 9 -5 9 -5 -9 Z"/>
      <circle cx="112" cy="88" r="4" fill="#E6DFD3"/>
      <circle cx="356" cy="150 " r="4" fill="#E6DFD3"/>
      <circle cx="94" cy="330" r="3.5" fill="#E6DFD3"/>
    </g>
  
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
  
  
    <!-- 頭部（沒戴帽，露出頭髮與呆毛） -->
    <g transform="translate(210,0) scale(0.93,1) translate(-210,0)">
      <path d="M100 172 Q96 256 134 268 L286 268 Q324 256 320 172 Q318 100 210 92 Q102 100 100 172 Z" fill="#3B3128"/>
      <path d="M114 182 Q102 240 126 266 Q142 246 134 200 Z" fill="#3B3128"/>
      <path d="M306 182 Q318 240 294 266 Q278 246 286 200 Z" fill="#3B3128"/>
      <ellipse cx="210" cy="188" rx="94" ry="84" fill="#EFDCC3"/>
      <path d="M118 182 Q120 126 210 120 Q300 126 302 182 Q286 160 264 172 Q248 148 222 166 Q206 144 184 164 Q162 148 146 172 Q132 158 118 182 Z" fill="#3B3128"/>
      <!-- 頭頂髮絲與呆毛 -->
      <path d="M150 104 Q210 88 270 104" fill="none" stroke="#2A231C" stroke-width="4" opacity="0.6"/>
      <path d="M210 94 Q204 72 224 64" fill="none" stroke="#3B3128" stroke-width="7" stroke-linecap="round"/>
  
      <!-- 開心瞇瞇眼 -->
      <path d="M146 200 Q162 186 178 200" fill="none" stroke="#2A2422" stroke-width="6" stroke-linecap="round"/>
      <path d="M242 200 Q258 186 274 200" fill="none" stroke="#2A2422" stroke-width="6" stroke-linecap="round"/>
  
      <!-- 腮紅與大大的笑 -->
      <ellipse cx="142" cy="226" rx="14" ry="8" fill="#C2A678" opacity="0.45"/>
      <ellipse cx="278" cy="226" rx="14" ry="8" fill="#C2A678" opacity="0.45"/>
      <path d="M184 232 Q210 262 236 232 Q210 244 184 232 Z" fill="#8A6B4F"/>
    </g>
  
    <!-- 左手臂：高舉放大鏡 -->
    <path d="M160 300 Q126 270 108 238" fill="none" stroke="url(#tweed)" stroke-width="19" stroke-linecap="round"/>
    <circle cx="104" cy="228" r="14" fill="#EFDCC3" stroke="#C9B08A" stroke-width="3"/>
    <line x1="98" y1="218" x2="88" y2="196" stroke="#8F7A55" stroke-width="10" stroke-linecap="round"/>
    <circle cx="82" cy="174" r="22" fill="#BFD4CC" fill-opacity="0.16" stroke="#C2A678" stroke-width="7"/>
  
    <!-- 右手臂：高舉獵鹿帽 -->
    <path d="M258 300 Q298 274 316 244" fill="none" stroke="url(#tweed)" stroke-width="19" stroke-linecap="round"/>
    <circle cx="322" cy="234" r="14" fill="#EFDCC3" stroke="#C9B08A" stroke-width="3"/>
    <!-- 被舉起的帽子 -->
    <g transform="translate(346,186) rotate(-10) scale(0.62) translate(-210,-110)">
      <path d="M122 140 Q128 72 210 68 Q292 72 298 140 Q256 122 210 122 Q164 122 122 140 Z" fill="url(#tweed)"/>
      <path d="M150 96 Q210 80 270 96" fill="none" stroke="#44524E" stroke-width="2.5"/>
      <ellipse cx="210" cy="136" rx="94" ry="12" fill="#6E5C42"/>
      <circle cx="210" cy="70" r="8" fill="#C2A678"/>
    </g>
  </svg>
</template>
