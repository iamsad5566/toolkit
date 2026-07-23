# 🌧️ 雨刷 Wiper Veil

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

`WiperVeil` is a procedural rainy windshield experience seen from inside a driving vehicle. Featuring a procedural night highway (recycling road markers, streetlights, trees, and traffic), dual physical windshield wipers sweep away accumulated raindrops and water streaks across a persistent canvas mask.

---

## 🚀 Usage

### 1. Vanilla JavaScript

```javascript
import { WiperVeil } from './WiperVeil.js';

const canvas = document.querySelector('canvas');
const veil = new WiperVeil(canvas, {
  rain: 0.5,
  speed: 0.5,
  wiperSpeed: 0.045,
  decay: 0.02,
});

veil.start();

// Cleanup on unmount
// veil.destroy();
```

### 2. Svelte 5 Component

```svelte
<script>
  import WiperVeil from './WiperVeil.svelte';
</script>

<div style="width: 100vw; height: 100vh;">
  <WiperVeil rain={0.6} speed={0.5} wiperSpeed={0.045} interior={true} />
</div>
```

---

## 🎛️ Options

| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `rain` | `number` | `0.5` | Rain intensity (0..1) affecting droplet density and refog rate |
| `speed` | `number` | `0.5` | Vehicle driving speed (0..1) affecting road advancement |
| `wiperSpeed` | `number` | `0.045` | Sine sweep speed of the dual wipers |
| `decay` | `number` | `0.02` | Glass refogging / rewetting rate per frame |
| `interior` | `boolean` | `true` | Render car interior frit glass border & dashboard (Svelte component only) |
