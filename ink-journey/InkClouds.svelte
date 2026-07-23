<script>
  let { type = 'A', class: className = '', filterId = 'ink-wash', color = '#ffffff' } = $props();

  const paths = {
    A: 'M10 88 C 15 75 25 65 40 70 C 50 55 65 50 85 58 C 95 40 115 35 135 48 C 150 38 170 42 185 60 C 195 68 198 80 190 90 C 180 95 20 95 10 88 Z',
    B: 'M5 85 C 10 70 25 55 50 62 C 65 40 90 32 120 45 C 145 30 170 38 190 58 C 200 70 198 85 188 92 C 170 96 30 96 5 85 Z',
    C: 'M20 85 C 25 72 40 60 65 68 C 80 50 105 45 130 58 C 150 50 168 55 178 72 C 185 82 180 90 170 92 C 150 95 35 95 20 85 Z',
  };

  const d = $derived(paths[type] || paths.A);

  const cloudFill = $derived.by(() => {
    if (color && color !== '#ffffff') return color;
    if (className.includes('slate-200')) return '#e2e8f0';
    if (className.includes('slate-100')) return '#f1f5f9';
    if (className.includes('slate-50')) return 'rgba(248, 250, 252, 0.95)';
    return 'rgba(255, 255, 255, 0.95)';
  });
</script>

<svg
  class={className}
  viewBox="0 0 200 100"
  preserveAspectRatio="xMidYMid meet"
  style="overflow: visible; color: {cloudFill};"
>
  <defs>
    <filter
      id="{filterId}-soft"
      x="-60%"
      y="-60%"
      width="220%"
      height="220%"
      color-interpolation-filters="sRGB"
    >
      <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
      <feComponentTransfer in="blur">
        <feFuncA type="linear" slope="0.85" />
      </feComponentTransfer>
    </filter>
  </defs>
  <path
    {d}
    fill={cloudFill}
    filter="url(#{filterId}-soft)"
    opacity="0.35"
  />
  <path
    {d}
    fill={cloudFill}
    filter="url(#{filterId})"
    opacity="0.88"
  />
</svg>
