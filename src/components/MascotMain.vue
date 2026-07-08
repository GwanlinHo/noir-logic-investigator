<script setup>
// 主角主視覺：偵探小女生舉大放大鏡觀察玩家（GAME_PLAN_V2.md 2.3 節）。
// 含眨眼與放大鏡輕晃微動畫，尊重 prefers-reduced-motion。
</script>

<template>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 460" role="img" aria-label="偵探小女生舉著大放大鏡觀察你">
  <defs>
    <pattern id="tweed" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="9" height="9" fill="#8A7454"/>
      <line x1="0" y1="2.5" x2="9" y2="2.5" stroke="#6E5C42" stroke-width="1.8"/>
      <line x1="0" y1="6.5" x2="9" y2="6.5" stroke="#A08A62" stroke-width="1.1"/>
    </pattern>
  </defs>
  
    <defs>
      <clipPath id="lensClip"><circle cx="262" cy="204" r="80"/></clipPath>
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

  
    <!-- 手臂袖子（風衣色，伸向鏡柄） -->
    <path d="M160 300 Q128 328 152 352 Q168 364 194 350" fill="none" stroke="url(#tweed)" stroke-width="19" stroke-linecap="round"/>
    <path d="M258 302 Q258 324 238 338" fill="none" stroke="url(#tweed)" stroke-width="19" stroke-linecap="round"/>
  
    <!-- 頭部 -->
    <g>
      <!-- 後髮 -->
      <path d="M100 172 Q96 256 134 268 L286 268 Q324 256 320 172 Q318 100 210 96 Q102 100 100 172 Z" fill="#3B3128"/>
      <!-- 側髮束 -->
      <path d="M114 182 Q102 240 126 266 Q142 246 134 200 Z" fill="#3B3128"/>
      <path d="M306 182 Q318 240 294 266 Q278 246 286 200 Z" fill="#3B3128"/>
      <!-- 臉 -->
      <ellipse cx="210" cy="188" rx="94" ry="84" fill="#EFDCC3"/>
      <!-- 瀏海：完整覆蓋額頭的波浪 -->
      <path d="M118 182 Q120 126 210 120 Q300 126 302 182 Q286 160 264 172 Q248 148 222 166 Q206 144 184 164 Q162 148 146 172 Q132 158 118 182 Z" fill="#3B3128"/>
  
      <!-- 獵鹿帽：較輕薄的帽體與帽簷 -->
      <path d="M122 140 Q128 72 210 68 Q292 72 298 140 Q256 122 210 122 Q164 122 122 140 Z" fill="url(#tweed)"/>
      <path d="M122 140 Q128 72 210 68 Q292 72 298 140" fill="none" stroke="#44524E" stroke-width="3"/>
      <path d="M150 96 Q210 80 270 96" fill="none" stroke="#44524E" stroke-width="2.5"/>
      <ellipse cx="210" cy="136" rx="94" ry="12" fill="#6E5C42"/>
      <circle cx="210" cy="70" r="8" fill="#C2A678"/>
  
      <!-- 左眼（正常大小）與眉 -->
      <g class="m-eye">
        <ellipse cx="160" cy="200" rx="14" ry="18" fill="#2A2422"/>
        <circle cx="165" cy="193" r="5" fill="#FFFFFF"/>
        <circle cx="156" cy="206" r="2.4" fill="#C2A678"/>
      </g>
      <path d="M142 172 Q160 162 178 170" fill="none" stroke="#3B3128" stroke-width="5" stroke-linecap="round"/>
  
      <!-- 腮紅與嘴（避開鏡片範圍，保持可見） -->
      <ellipse cx="142" cy="230" rx="13" ry="8" fill="#C2A678" opacity="0.4"/>
      <path d="M158 244 Q172 256 186 246" fill="none" stroke="#8A6B4F" stroke-width="5" stroke-linecap="round"/>
    </g>
  
    <!-- 放大鏡群組（鏡柄、雙手、鏡片、鏡中放大的右眼） -->
    <g class="m-lens">
      <!-- 鏡柄：自鏡框右下延伸到雙手 -->
      <line x1="240" y1="278" x2="208" y2="366" stroke="#8F7A55" stroke-width="26" stroke-linecap="round"/>
      <line x1="240" y1="278" x2="208" y2="366" stroke="#C2A678" stroke-width="16" stroke-linecap="round"/>
      <!-- 雙手握柄 -->
      <circle cx="228" cy="314" r="15" fill="#EFDCC3" stroke="#C9B08A" stroke-width="3"/>
      <circle cx="214" cy="348" r="15" fill="#EFDCC3" stroke="#C9B08A" stroke-width="3"/>
      <!-- 鏡片底色 -->
      <circle cx="262" cy="204" r="80" fill="#BFD4CC" opacity="0.16"/>
      <!-- 鏡中放大內容 -->
      <g clip-path="url(#lensClip)">
        <ellipse cx="262" cy="210" rx="118" ry="108" fill="#EFDCC3"/>
        <path d="M198 148 Q242 116 330 140 Q302 130 286 150 Q264 126 236 154 Q216 138 198 148 Z" fill="#3B3128"/>
        <g class="m-eye">
          <ellipse cx="262" cy="212" rx="33" ry="41" fill="#2A2422"/>
          <circle cx="274" cy="197" r="11" fill="#FFFFFF"/>
          <circle cx="252" cy="226" r="6" fill="#C2A678"/>
        </g>
        <path d="M224 156 Q262 138 300 154" fill="none" stroke="#3B3128" stroke-width="9" stroke-linecap="round"/>
        <ellipse cx="228" cy="266" rx="24" ry="13" fill="#C2A678" opacity="0.35"/>
      </g>
      <!-- 鏡框 -->
      <circle cx="262" cy="204" r="80" fill="none" stroke="#C2A678" stroke-width="11"/>
      <circle cx="262" cy="204" r="86" fill="none" stroke="#8F7A55" stroke-width="3"/>
      <!-- 鏡面高光 -->
      <path d="M214 154 Q234 134 262 130" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity="0.35"/>
    </g>
  </svg>
</template>

<style scoped>
@keyframes noirBlink { 0%, 90%, 100% { transform: scaleY(1); } 93%, 95% { transform: scaleY(0.06); } }
@keyframes noirSway { 0%, 100% { transform: rotate(-1.6deg); } 50% { transform: rotate(2.2deg); } }
.m-eye { animation: noirBlink 5.2s infinite; transform-origin: center; transform-box: fill-box; }
.m-lens { animation: noirSway 6.4s ease-in-out infinite; transform-origin: 224px 330px; }
@media (prefers-reduced-motion: reduce) { .m-eye, .m-lens { animation: none; } }
</style>
