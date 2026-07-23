# 🌫️ 撥霧 Defog Veil

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

`DefogVeil` simulates a cold, fogged glass mask layer. Wiping with a pointer or touch erases the condensation using a Canvas `destination-out` composite blend, revealing whatever background image or DOM elements lie beneath. Erased patches slowly re-condense and fog up over time.

---

## 🚀 Usage

### 1. Vanilla JavaScript

```javascript
import { DefogVeil } from './DefogVeil.js';

const canvas = document.querySelector('canvas');
const veil = new DefogVeil(canvas, {
  density: 0.82,
  radius: 60,
  decay: 0.003,
  fogColorRGB: [225, 230, 238],
});

veil.start();

// Cleanup on unmount
// veil.destroy();
```

### 2. Svelte 5 Component

```svelte
<script>
  import DefogVeil from './DefogVeil.svelte';
</script>

<div style="width: 100vw; height: 100vh;">
  <DefogVeil density={0.82} radius={60} decay={0.003} showFrame={true}>
    <!-- Background element revealed beneath erased fog -->
    <img src="/landscape.jpg" alt="Background" style="width: 100%; height: 100%; object-fit: cover;" />
  </DefogVeil>
</div>
```

---

## 🎛️ Options

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `density` | `number` | `0.82` | Fog opacity / density (0..1) |
| `radius` | `number` | `60` | Wiping cloth / brush radius in px |
| `decay` | `number` | `0.003` | Rate at which erased patches re-fog / re-condense per frame |
| `fogColorRGB` | `number[]` | `[225, 230, 238]` | Base RGB color tuple for the condensation fog |
| `showFrame` | `boolean` | `true` | Render realistic walnut window frame overlay (Svelte component only) |
