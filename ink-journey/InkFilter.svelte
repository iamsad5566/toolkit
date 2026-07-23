<svg class="absolute w-0 h-0" aria-hidden="true">
  <defs>
    <!-- GLOBAL / FALLBACK FILTER - optimized with sRGB color space -->
    <filter
      id="ink-wash"
      x="-20%"
      y="-20%"
      width="140%"
      height="140%"
      color-interpolation-filters="sRGB"
    >
      <feTurbulence
        id="ink-wash-turbulence"
        type="fractalNoise"
        baseFrequency="0.012"
        numOctaves="2"
        result="noise"
      />
      <feDisplacementMap
        id="ink-wash-displacement"
        in="SourceGraphic"
        in2="noise"
        scale="6"
        result="displaced"
      />
      <feGaussianBlur in="displaced" stdDeviation="2" result="blurred" />
      <feMerge>
        <feMergeNode in="blurred" />
      </feMerge>
    </filter>

    <!-- LEFT GROUP FILTER -->
    <filter
      id="ink-wash-left"
      x="-20%"
      y="-20%"
      width="140%"
      height="140%"
      color-interpolation-filters="sRGB"
    >
      <feTurbulence
        id="ink-wash-left-turbulence"
        type="fractalNoise"
        baseFrequency="0.012"
        numOctaves="2"
        seed="1"
        result="noise"
      />
      <feDisplacementMap
        id="ink-wash-left-displacement"
        in="SourceGraphic"
        in2="noise"
        scale="8"
        result="displaced"
      />
      <feGaussianBlur in="displaced" stdDeviation="2.5" result="blurred" />
      <feMerge>
        <feMergeNode in="blurred" />
      </feMerge>
    </filter>

    <!-- RIGHT GROUP FILTER -->
    <filter
      id="ink-wash-right"
      x="-20%"
      y="-20%"
      width="140%"
      height="140%"
      color-interpolation-filters="sRGB"
    >
      <feTurbulence
        id="ink-wash-right-turbulence"
        type="fractalNoise"
        baseFrequency="0.014"
        numOctaves="2"
        seed="42"
        result="noise"
      />
      <feDisplacementMap
        id="ink-wash-right-displacement"
        in="SourceGraphic"
        in2="noise"
        scale="8"
        result="displaced"
      />
      <feGaussianBlur in="displaced" stdDeviation="2.2" result="blurred" />
      <feMerge>
        <feMergeNode in="blurred" />
      </feMerge>
    </filter>

    <!-- MIDDLE GROUP FILTER -->
    <filter
      id="ink-wash-middle"
      x="-20%"
      y="-20%"
      width="140%"
      height="140%"
      color-interpolation-filters="sRGB"
    >
      <feTurbulence
        id="ink-wash-middle-turbulence"
        type="fractalNoise"
        baseFrequency="0.01"
        numOctaves="2"
        seed="100"
        result="noise"
      />
      <feDisplacementMap
        id="ink-wash-middle-displacement"
        in="SourceGraphic"
        in2="noise"
        scale="6"
        result="displaced"
      />
      <feGaussianBlur in="displaced" stdDeviation="3" result="blurred" />
      <feMerge>
        <feMergeNode in="blurred" />
      </feMerge>
    </filter>

    <!-- STROKE FILTER -->
    <filter
      id="ink-stroke"
      x="-10%"
      y="-10%"
      width="120%"
      height="120%"
      color-interpolation-filters="sRGB"
    >
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.04"
        numOctaves="2"
        result="noise"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="noise"
        scale="3"
        result="displaced"
      />
      <feGaussianBlur in="displaced" stdDeviation="0.3" />
    </filter>

    <!-- MOUNTAIN FILTER -->
    <filter
      id="ink-mountain"
      x="-10%"
      y="-10%"
      width="120%"
      height="120%"
      color-interpolation-filters="sRGB"
    >
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.008"
        numOctaves="2"
        result="noise"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="noise"
        scale="5"
        result="displaced"
      />
      <feGaussianBlur in="displaced" stdDeviation="0.8" />
    </filter>
  </defs>
</svg>
