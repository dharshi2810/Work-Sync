export function LoginIllustration() {
  return (
    <svg
      viewBox="0 0 380 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Team member managing tasks on a laptop"
      className="w-full max-w-[320px] h-auto mx-auto select-none"
    >
      <defs>
        <linearGradient id="ws-plant-grad" x1="50" y1="90" x2="90" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="ws-pot-grad" x1="48" y1="165" x2="86" y2="205" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9333EA" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
        <linearGradient id="ws-top-grad" x1="175" y1="90" x2="235" y2="155" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F43F8E" />
          <stop offset="100%" stopColor="#DB2777" />
        </linearGradient>
        <linearGradient id="ws-laptop-grad" x1="210" y1="115" x2="295" y2="170" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
      </defs>

      {/* Soft ambient floor shadow */}
      <ellipse cx="195" cy="204" rx="145" ry="10" fill="#7C3AED" fillOpacity="0.1" />

      {/* Potted Plant on Left */}
      <path d="M67 166 C65 142 46 130 34 126 C44 146 56 158 64 166 Z" fill="#C084FC" />
      <path d="M69 166 C73 140 94 126 105 124 C95 144 82 158 72 166 Z" fill="#A855F7" />
      <path d="M68 166 C66 136 62 110 68 92 C76 112 74 140 70 166 Z" fill="url(#ws-plant-grad)" />
      <path d="M66 166 C56 146 44 146 38 152 C48 160 56 164 65 166 Z" fill="#DDD6FE" />
      <path d="M49 166 H87 L81 203 H55 L49 166 Z" fill="url(#ws-pot-grad)" />
      <rect x="46" y="162" width="44" height="6" rx="3" fill="#A855F7" />

      {/* Floor Cushion */}
      <rect x="148" y="182" width="96" height="16" rx="8" fill="#1E1B4B" />

      {/* Back Hair */}
      <path
        d="M196 58 C172 58 158 78 156 106 C154 126 164 142 178 142 L212 138 C222 126 226 98 220 74 C216 62 206 58 196 58 Z"
        fill="#1E1B4B"
      />

      {/* Crossed Legs */}
      <path
        d="M168 162 C152 162 146 174 156 184 C168 192 204 190 226 184 L214 166 C198 164 180 162 168 162 Z"
        fill="#4338CA"
      />
      <path
        d="M214 160 C236 162 260 174 282 192 L268 198 C248 186 226 178 202 178 Z"
        fill="#312E81"
      />
      {/* Shoe */}
      <path d="M276 189 L298 197 C302 199 300 203 294 203 L270 200 Z" fill="#4F46E5" />

      {/* Torso / Pink Sweater */}
      <path
        d="M180 96 C174 114 170 144 172 166 L216 166 C218 144 218 118 214 96 C206 90 188 90 180 96 Z"
        fill="url(#ws-top-grad)"
      />

      {/* Neck & Head */}
      <rect x="193" y="82" width="12" height="14" rx="5" fill="#FCD5C5" />
      <circle cx="202" cy="72" r="16" fill="#FDE2D2" />
      {/* Front Hair Bangs */}
      <path
        d="M186 68 C188 54 208 52 218 64 C212 64 204 66 196 72 C192 75 188 74 186 68 Z"
        fill="#1E1B4B"
      />

      {/* Arm reaching to Laptop */}
      <path
        d="M184 106 C176 122 178 140 192 146 L224 148 L226 138 L198 134 C192 126 194 114 196 106 Z"
        fill="#EC4899"
      />
      <circle cx="228" cy="143" r="5" fill="#FDE2D2" />

      {/* Laptop Base & Screen */}
      <path d="M206 166 H284 L290 172 H200 Z" fill="#312E81" />
      <path d="M234 116 H298 C302 116 304 119 303 123 L292 166 H226 L234 116 Z" fill="url(#ws-laptop-grad)" />
      {/* Glowing Logo Dot on Laptop Lid */}
      <circle cx="265" cy="141" r="6" fill="#C084FC" />
      <circle cx="265" cy="141" r="2.5" fill="#FCE7F3" />
    </svg>
  );
}
