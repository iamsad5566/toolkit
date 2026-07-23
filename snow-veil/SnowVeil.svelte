<script>
  // Svelte adapter: Thin wrapper responsible for mounting/unmounting the vanilla SnowVeil engine,
  // and overlaying canvas above slot content. Push away snow to reveal slot (any underlying DOM).
  import { onMount } from 'svelte';
  import { SnowVeil } from './SnowVeil.js';

  let {
    density = 1,
    color = '#e9eef1',
    radius = 120,
    force = 0.9,
    fallSpeed = 1,
    wind = 0.2,
    children,
  } = $props();

  let canvas;
  let veil;

  onMount(() => {
    veil = new SnowVeil(canvas, { density, color, radius, force, fallSpeed, wind });
    veil.start();
    return () => { veil.destroy(); veil = undefined; };
  });

  $effect(() => {
    veil?.setOptions({ density, color, radius, force, fallSpeed, wind });
  });
</script>

<div class="snow-veil">
  <div class="veil-content">
    {@render children?.()}
  </div>
  <canvas bind:this={canvas} class="veil-canvas" aria-hidden="true"></canvas>
</div>

<style>
  .snow-veil {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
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
</style>
