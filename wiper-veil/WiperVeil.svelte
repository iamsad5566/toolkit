<script>
  // Svelte adapter: Mounts the vanilla WiperVeil engine (road + rain + wipers all inside canvas),
  // then uses pure CSS to overlay "in-car perspective" frame: A-pillar, rearview mirror, dashboard, windshield frit band.
  import { onMount } from 'svelte';
  import { WiperVeil } from './WiperVeil.js';

  let {
    rain = 0.5,
    speed = 0.5,
    wiperSpeed = 0.045,
    decay = 0.02,
    interior = true,
  } = $props();

  let canvas;
  let veil;

  onMount(() => {
    veil = new WiperVeil(canvas, { rain, speed, wiperSpeed, decay });
    veil.start();
    return () => { veil.destroy(); veil = undefined; };
  });

  $effect(() => {
    veil?.setOptions({ rain, speed, wiperSpeed, decay });
  });
</script>

<div class="wiper-veil">
  <canvas bind:this={canvas} class="veil-canvas" aria-hidden="true"></canvas>

  {#if interior}
    <!-- In-car perspective: Windshield frit band + dashboard -->
    <div class="frit" aria-hidden="true"></div>
    <div class="dashboard" aria-hidden="true"></div>
  {/if}
</div>

<style>
  .wiper-veil {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #23282e;
  }

  .veil-canvas {
    position: absolute;
    inset: 0;
    z-index: 0;
    width: 100%;
    height: 100%;
    display: block;
    touch-action: none;
  }

  .frit {
    position: absolute;
    inset: 0;
    z-index: 3;
    pointer-events: none;
    border: 18px solid #0a0c0f;
    border-bottom-width: 40px;
    border-radius: 46px 46px 0 0;
    box-shadow:
      inset 0 0 22px rgba(0, 0, 0, 0.9),
      inset 0 0 1px 1px rgba(120, 130, 140, 0.15);
  }

  .dashboard {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 42px;
    z-index: 5;
    pointer-events: none;
    background: linear-gradient(180deg, #1b2027 0%, #06080a 100%);
    border-top: 1.5px solid #2a323c;
    box-shadow: 0 -6px 14px rgba(0, 0, 0, 0.85), inset 0 1px 1px rgba(255, 255, 255, 0.05);
  }

  @media (max-width: 560px) {
    .frit { border-width: 12px; border-bottom-width: 30px; border-radius: 30px 30px 0 0; }
    .dashboard { height: 32px; }
  }
</style>
