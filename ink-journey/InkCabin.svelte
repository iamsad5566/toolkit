<svg
  viewBox="0 0 100 100"
  class="w-20 h-20 md:w-28 md:h-28 drop-shadow-2xl overflow-visible"
>
  <defs>
    <linearGradient
      id="cabin-body-gradient"
      x1="0%"
      y1="0%"
      x2="100%"
      y2="100%"
    >
      <stop offset="0%" stop-color="#475569" stop-opacity="0.3" />
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0.5" />
    </linearGradient>
    <linearGradient id="roof-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#64748b" stop-opacity="0.5" />
      <stop offset="100%" stop-color="#1e293b" stop-opacity="0.3" />
    </linearGradient>
    <radialGradient id="window-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fef3c7" stop-opacity="0.8" />
      <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.4" />
    </radialGradient>
    <radialGradient id="door-light-glow" cx="50%" cy="30%" r="80%">
      <stop offset="0%" stop-color="#fef3c7" stop-opacity="0.9" />
      <stop offset="50%" stop-color="#fbbf24" stop-opacity="0.6" />
      <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.3" />
    </radialGradient>
  </defs>

  <g filter="url(#ink-stroke)">
    <ellipse cx="50" cy="92" rx="35" ry="6" fill="#1e293b" opacity="0.3" />

    <rect x="22" y="42" width="56" height="48" fill="#334155" />
    <rect
      x="22"
      y="42"
      width="56"
      height="48"
      fill="url(#cabin-body-gradient)"
    />

    <rect x="22" y="42" width="56" height="8" fill="#0f172a" opacity="0.6" />

    <path d="M8 42 L50 8 L92 42 Z" fill="#475569" />
    <path d="M8 42 L50 8 L92 42 Z" fill="url(#roof-gradient)" />
    <path
      d="M8 42 L50 8 L92 42"
      fill="none"
      stroke="#1e293b"
      stroke-width="2"
      stroke-linejoin="round"
    />

    <rect x="26" y="52" width="12" height="10" fill="#1e293b" rx="1" />
    <rect
      x="27"
      y="53"
      width="10"
      height="8"
      fill="#fbbf24"
      rx="1"
      opacity="0.7"
    >
      <animate
        attributeName="opacity"
        values="0.6;0.75;0.65;0.7"
        dur="4s"
        repeatCount="indefinite"
      />
    </rect>
    <line
      x1="32"
      y1="53"
      x2="32"
      y2="61"
      stroke="#334155"
      stroke-width="1.5"
    />

    <rect x="62" y="52" width="12" height="10" fill="#1e293b" rx="1" />
    <rect
      x="63"
      y="53"
      width="10"
      height="8"
      fill="#fbbf24"
      rx="1"
      opacity="0.7"
    >
      <animate
        attributeName="opacity"
        values="0.65;0.7;0.6;0.75"
        dur="4.5s"
        repeatCount="indefinite"
      />
    </rect>
    <line
      x1="68"
      y1="53"
      x2="68"
      y2="61"
      stroke="#334155"
      stroke-width="1.5"
    />

    <rect x="40" y="58" width="20" height="32" fill="#1e293b" rx="1" />

    <rect
      id="cabin-door-light"
      x="41"
      y="59"
      width="18"
      height="30"
      fill="url(#door-light-glow)"
      rx="1"
      opacity="0"
    />

    <defs>
      <clipPath id="door-clip">
        <rect x="42" y="60" width="16" height="28" />
      </clipPath>
    </defs>
    <g id="cabin-door" clip-path="url(#door-clip)">
      <rect
        id="cabin-door-panel"
        x="42"
        y="60"
        width="16"
        height="28"
        fill="#78350f"
        rx="1"
      />
      <rect
        x="42"
        y="60"
        width="16"
        height="28"
        fill="url(#cabin-body-gradient)"
        rx="1"
        opacity="0.4"
      />
      <circle id="cabin-door-handle" cx="54" cy="74" r="1.5" fill="#fbbf24" />
      <line
        x1="50"
        y1="62"
        x2="50"
        y2="86"
        stroke="#5c3410"
        stroke-width="0.5"
        opacity="0.4"
      />
    </g>

    <rect x="60" y="15" width="10" height="20" fill="#334155" />
    <rect x="58" y="12" width="14" height="5" fill="#475569" />
  </g>
</svg>
