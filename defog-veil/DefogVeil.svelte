<script>
  // Svelte adapter: Mounts the vanilla DefogVeil engine and stacks above slot content.
  // Wipe away fog to reveal slot (any underlying DOM such as gradient sky, photos, etc.).
  import { onMount } from 'svelte';
  import { DefogVeil } from './DefogVeil.js';

  let {
    density = 0.82,
    radius = 60,
    decay = 0.003,
    fogColorRGB = [225, 230, 238],
    showFrame = true,
    children,
  } = $props();

  let canvas;
  let container;
  let veil;

  let mX = $state(-9999);
  let mY = $state(-9999);
  let isHovering = $state(false);

  onMount(() => {
    veil = new DefogVeil(canvas, { density, radius, decay, fogColorRGB });
    veil.start();

    return () => {
      veil.destroy();
      veil = undefined;
    };
  });

  $effect(() => {
    veil?.setOptions({ density, radius, decay, fogColorRGB });
  });

  function handlePointerMove(e) {
    if (!container) return;
    const rect = container.getBoundingClientRect();
    mX = e.clientX - rect.left;
    mY = e.clientY - rect.top;
    isHovering = true;
  }

  function handlePointerLeave() {
    isHovering = false;
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  bind:this={container}
  class="defog-veil"
  onpointermove={handlePointerMove}
  onpointerleave={handlePointerLeave}
  onpointerenter={() => (isHovering = true)}
>
  <div class="veil-content">
    {@render children?.()}
  </div>

  <canvas bind:this={canvas} class="veil-canvas" aria-hidden="true"></canvas>

  {#if showFrame}
    <div class="window-frame-overlay">
      <div class="glass-pane pane-1"></div>
      <div class="glass-pane pane-2"></div>
      <div class="glass-pane pane-3"></div>
      <div class="glass-pane pane-4"></div>

      <div class="wood-bar-v"></div>
      <div class="wood-bar-h"></div>
      <div class="outer-wood-border"></div>
    </div>
  {/if}

  {#if isHovering && mX !== -9999}
    <div
      class="rag-cursor"
      style="left: {mX}px; top: {mY}px; width: {radius * 2}px; height: {radius * 2}px;"
    >
      <div class="rag-weave"></div>
      <div class="rag-crease crease-1"></div>
      <div class="rag-crease crease-2"></div>
      <div class="rag-corner"></div>
    </div>
  {/if}
</div>

<style>
  .defog-veil {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    cursor: none;
    user-select: none;
    touch-action: none;

    --wood-1: #241206;
    --wood-2: #4a2c17;
    --wood-3: #6b4326;
    --wood-edge: #8f5e38;
  }

  .veil-content {
    position: absolute;
    inset: 0;
    z-index: 0;
  }

  .veil-canvas {
    position: absolute;
    inset: 0;
    z-index: 1;
    width: 100%;
    height: 100%;
    display: block;
    touch-action: none;
  }

  .window-frame-overlay {
    position: absolute;
    inset: 0;
    z-index: 3;
    pointer-events: none;
  }

  .outer-wood-border {
    position: absolute;
    inset: 0;
    z-index: 5;
    border: 18px solid transparent;
    border-image: linear-gradient(135deg, var(--wood-edge) 0%, var(--wood-3) 24%, var(--wood-2) 58%, var(--wood-1) 100%) 18;
    box-shadow:
      inset 0 0 0 1px rgba(255, 226, 188, 0.09),
      inset 0 0 24px rgba(0, 0, 0, 0.7),
      inset 0 3px 5px rgba(255, 224, 184, 0.10),
      inset 0 -4px 8px rgba(0, 0, 0, 0.4),
      0 16px 40px rgba(0, 0, 0, 0.6);
  }

  .wood-bar-v,
  .wood-bar-h {
    position: absolute;
    z-index: 4;
  }
  .wood-bar-v {
    top: 18px;
    bottom: 18px;
    left: 50%;
    width: 15px;
    transform: translateX(-50%);
    background:
      repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.14) 0 1px, transparent 1px 6px),
      linear-gradient(90deg, var(--wood-1) 0%, var(--wood-2) 26%, var(--wood-edge) 50%, var(--wood-2) 74%, var(--wood-1) 100%);
    box-shadow:
      -5px 0 9px rgba(0, 0, 0, 0.45),
      5px 0 9px rgba(0, 0, 0, 0.45),
      inset 0 1px 0 rgba(255, 224, 184, 0.12);
  }
  .wood-bar-h {
    left: 18px;
    right: 18px;
    top: 50%;
    height: 15px;
    transform: translateY(-50%);
    background:
      repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.14) 0 1px, transparent 1px 6px),
      linear-gradient(180deg, var(--wood-1) 0%, var(--wood-2) 26%, var(--wood-edge) 50%, var(--wood-2) 74%, var(--wood-1) 100%);
    box-shadow:
      0 -5px 9px rgba(0, 0, 0, 0.45),
      0 5px 9px rgba(0, 0, 0, 0.45),
      inset 1px 0 0 rgba(255, 224, 184, 0.12);
  }

  .glass-pane {
    position: absolute;
    z-index: 2;
    border-radius: 1px;
    background:
      linear-gradient(135deg, rgba(205, 228, 245, 0.06) 0%, rgba(205, 228, 245, 0) 42%),
      radial-gradient(130% 130% at 28% 18%, transparent 52%, rgba(14, 22, 30, 0.32) 100%);
    box-shadow:
      inset 0 0 28px rgba(0, 0, 0, 0.62),
      inset 0 0 2px rgba(150, 185, 210, 0.18);
  }
  .pane-1 { top: 18px; left: 18px; right: 50%; bottom: 50%; margin-right: 7px; margin-bottom: 7px; }
  .pane-2 { top: 18px; left: 50%; right: 18px; bottom: 50%; margin-left: 7px; margin-bottom: 7px; }
  .pane-3 { top: 50%; left: 18px; right: 50%; bottom: 18px; margin-right: 7px; margin-top: 7px; }
  .pane-4 { top: 50%; left: 50%; right: 18px; bottom: 18px; margin-left: 7px; margin-top: 7px; }

  .rag-cursor {
    position: absolute;
    z-index: 10;
    pointer-events: none;
    transform: translate(-50%, -50%) rotate(-8deg);
    overflow: hidden;
    border-radius: 26% 24% 25% 27% / 25% 27% 24% 26%;
    background: linear-gradient(150deg, #eef2f7 0%, #d5dee8 40%, #b4c1d0 70%, #e7edf4 100%);
    border: 1px solid rgba(255, 255, 255, 0.4);
    box-shadow:
      0 12px 28px rgba(0, 0, 0, 0.4),
      0 3px 7px rgba(0, 0, 0, 0.28),
      inset 0 1px 2px rgba(255, 255, 255, 0.75),
      inset 0 -8px 18px rgba(92, 112, 134, 0.28);
    backdrop-filter: blur(1px);
    transition: width 0.08s cubic-bezier(0.25, 0.8, 0.25, 1),
                height 0.08s cubic-bezier(0.25, 0.8, 0.25, 1);
  }

  .rag-weave {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    opacity: 0.45;
    background-image:
      repeating-linear-gradient(45deg, rgba(110, 130, 152, 0.12) 0 1px, transparent 1px 4px),
      repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.14) 0 1px, transparent 1px 4px);
  }

  .rag-crease {
    position: absolute;
    left: -10%;
    width: 120%;
    background: linear-gradient(90deg, transparent, rgba(74, 92, 114, 0.22), transparent);
    filter: blur(2.5px);
  }
  .crease-1 { top: 26%; height: 9%; transform: rotate(-13deg); }
  .crease-2 { bottom: 28%; height: 7%; transform: rotate(8deg); }

  .rag-corner {
    position: absolute;
    top: -2px;
    right: 12%;
    width: 26%;
    height: 26%;
    background: linear-gradient(135deg, #c6cfdb 0%, #9facbd 55%, #8593a6 100%);
    border-radius: 0 24% 0 62%;
    transform: rotate(9deg);
    box-shadow: -2px 4px 6px rgba(0, 0, 0, 0.28);
  }

  @media (prefers-reduced-motion: reduce) {
    .rag-cursor { transition: none; }
  }
</style>
