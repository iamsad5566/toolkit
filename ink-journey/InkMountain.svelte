<div
  class="absolute inset-0 w-full h-full text-slate-800 pointer-events-none transform-gpu"
  style="contain: paint layout; content-visibility: auto;"
>
  <svg
    viewBox="0 0 1440 1000"
    class="w-full h-full object-cover"
    preserveAspectRatio="none"
    shape-rendering="geometricPrecision"
    aria-hidden="true"
  >
    <defs>
      <linearGradient
        id="far-peak-gradient"
        x1="50%"
        y1="0%"
        x2="50%"
        y2="100%"
      >
        <stop offset="0%" stop-color="#d4d4d4" stop-opacity="0.8" />
        <stop offset="100%" stop-color="#e5e5e5" stop-opacity="0.2" />
      </linearGradient>

      <linearGradient
        id="mid-mountain-gradient"
        x1="0%"
        y1="0%"
        x2="100%"
        y2="100%"
      >
        <stop offset="0%" stop-color="#404040" />
        <stop offset="100%" stop-color="#737373" />
      </linearGradient>

      <linearGradient
        id="main-mountain-gradient"
        x1="30%"
        y1="0%"
        x2="100%"
        y2="100%"
      >
        <stop offset="0%" stop-color="#0a0a0a" />
        <stop offset="50%" stop-color="#171717" />
        <stop offset="100%" stop-color="#262626" />
      </linearGradient>

      <radialGradient id="ink-spot-glow" cx="50%" cy="30%" r="60%">
        <stop offset="0%" stop-color="#fff" stop-opacity="0.05" />
        <stop offset="100%" stop-color="#000" stop-opacity="0.2" />
      </radialGradient>
    </defs>

    <path
      d="M-100 1000 L -100 600 C 50 580 150 400 300 380 C 450 360 600 420 750 400 C 950 380 1100 350 1250 380 C 1400 410 1500 400 1540 420 L 1540 1000 Z"
      fill="url(#far-peak-gradient)"
      filter="url(#ink-mountain)"
      opacity="0.3"
    />

    <path
      d="M-50 1000 L -50 750 C 100 700 300 550 450 500 C 650 320 850 320 1050 380 C 1250 420 1400 550 1540 600 L 1540 1000 Z"
      fill="#64748b"
      filter="url(#ink-mountain)"
      opacity="0.5"
    />

    <path
      d="M-100 1000 L -100 850 C 50 800 250 650 450 620 C 650 580 850 600 1050 650 C 1250 700 1450 750 1540 780 L 1540 1000 Z"
      fill="url(#mid-mountain-gradient)"
      filter="url(#ink-mountain)"
      opacity="0.7"
    />

    <path
      d="M -100 1000 L -100 850 C 50 800 250 650 400 550 C 500 480 580 320 680 280 C 720 260 760 260 800 280 C 900 320 980 480 1080 550 C 1230 650 1430 800 1540 850 L 1540 1000 Z"
      fill="#0f172a"
    />

    <path
      d="M -100 1000 L -100 850 C 50 800 250 650 400 550 C 500 480 580 320 680 280 C 720 260 760 260 800 280 C 900 320 980 480 1080 550 C 1230 650 1430 800 1540 850 L 1540 1000 Z"
      fill="url(#main-mountain-gradient)"
      filter="url(#ink-mountain)"
    />

    <path
      d="M -100 1000 L -100 850 C 50 800 250 650 400 550 C 500 480 580 320 680 280 C 720 260 760 260 800 280 C 900 320 980 480 1080 550 C 1230 650 1430 800 1540 850 L 1540 1000 Z"
      fill="url(#ink-spot-glow)"
      filter="url(#ink-mountain)"
      style="mix-blend-mode: overlay;"
    />

    <defs>
      <linearGradient id="mist-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#f5f0eb" stop-opacity="0" />
        <stop offset="30%" stop-color="#f5f0eb" stop-opacity="0.12" />
        <stop offset="70%" stop-color="#ede8e3" stop-opacity="0.22" />
        <stop offset="100%" stop-color="#e8e2dc" stop-opacity="0.08" />
      </linearGradient>
      <filter id="mist-blur" x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur stdDeviation="12" />
      </filter>
    </defs>
    <rect
      x="-100"
      y="200"
      width="1640"
      height="380"
      fill="url(#mist-gradient)"
      filter="url(#mist-blur)"
      opacity="0.85"
    />
  </svg>
</div>
