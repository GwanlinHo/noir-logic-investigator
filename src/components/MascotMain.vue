<script setup>
// 主角主視覺：偵探小女生舉大放大鏡觀察玩家（GAME_PLAN_V2.md 2.3 節）。
// 含眨眼與放大鏡輕晃微動畫，尊重 prefers-reduced-motion。
</script>

<template>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 460" role="img" aria-label="偵探小女生舉著大放大鏡觀察你">
  
    <defs>
      <clipPath id="lensClip"><circle cx="262" cy="204" r="80"/></clipPath>
    </defs>
  
    <!-- 身體：霧金風衣 -->
    <g>
      <path d="M140 332 Q138 294 166 282 L254 282 Q282 294 280 332 L286 408 Q287 420 275 420 L145 420 Q133 420 134 408 Z" fill="#C2A678" stroke="#8F7A55" stroke-width="3"/>
      <path d="M210 284 L210 418" stroke="#8F7A55" stroke-width="3"/>
      <circle cx="194" cy="318" r="4" fill="#5C4F38"/>
      <circle cx="194" cy="342" r="4" fill="#5C4F38"/>
      <rect x="138" y="356" width="144" height="15" rx="6" fill="#2D3633"/>
      <rect x="197" y="353" width="26" height="21" rx="4" fill="#E6DFD3" stroke="#2D3633" stroke-width="3"/>
      <path d="M178 284 L210 300 L182 308 Z" fill="#A98F63"/>
      <path d="M242 284 L210 300 L238 308 Z" fill="#A98F63"/>
      <ellipse cx="174" cy="428" rx="23" ry="11" fill="#2D3633"/>
      <ellipse cx="246" cy="428" rx="23" ry="11" fill="#2D3633"/>
    </g>
  
    <!-- 手臂袖子（風衣色，伸向鏡柄） -->
    <path d="M156 300 Q128 328 152 352 Q168 364 194 350" fill="none" stroke="#C2A678" stroke-width="24" stroke-linecap="round"/>
    <path d="M262 302 Q258 324 238 338" fill="none" stroke="#C2A678" stroke-width="24" stroke-linecap="round"/>
  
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
      <path d="M122 140 Q128 72 210 68 Q292 72 298 140 Q256 122 210 122 Q164 122 122 140 Z" fill="#2D3633"/>
      <path d="M122 140 Q128 72 210 68 Q292 72 298 140" fill="none" stroke="#44524E" stroke-width="3"/>
      <path d="M150 96 Q210 80 270 96" fill="none" stroke="#44524E" stroke-width="2.5"/>
      <ellipse cx="210" cy="136" rx="94" ry="12" fill="#232B28"/>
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
