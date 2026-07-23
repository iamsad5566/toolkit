# ❄️ 撥雪 Snow Veil

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

`SnowVeil` is a lightweight, zero-dependency HTML5 Canvas particle system that creates an interactive falling snow layer. The pointer (or touch gesture) acts like a force field, pushing snow particles aside to reveal whatever DOM elements or background images lie underneath.

---

## 🚀 Usage

### 1. Vanilla JavaScript

```javascript
import { SnowVeil } from './SnowVeil.js';

const canvas = document.querySelector('canvas');
const veil = new SnowVeil(canvas, {
  density: 1.0,
  fallSpeed: 1.0,
  wind: 0.2,
  color: '#e9eef1',
  radius: 120,
  force: 0.9,
});

veil.start();

// Cleanup on page unmount
// veil.destroy();
```

### 2. Svelte 5 Component

```svelte
<script>
  import SnowVeil from './SnowVeil.svelte';
</script>

<div style="width: 100vw; height: 100vh;">
  <SnowVeil density={1.0} fallSpeed={1.0} wind={0.2} color="#e9eef1">
    <!-- Your background image or DOM elements underneath the snow -->
    <img src="/your-background.jpg" alt="Background" style="width: 100%; height: 100%; object-fit: cover;" />
  </SnowVeil>
</div>
```

---

## 🎛️ Parameters / Options

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `density` | `number` | `1` | Particle density per 10,000 px² area |
| `color` | `string` | `'#e9eef1'` | CSS color string for snow particles |
| `radius` | `number` | `120` | Radius (in px) of pointer push force field |
| `force` | `number` | `0.9` | Repulsion strength relative to radius |
| `fallSpeed` | `number` | `1` | Global falling speed multiplier |
| `wind` | `number` | `0.2` | Horizontal drift speed (px/frame) |

---

## 💡 How to Remove / Hide the Bottom Control Bar (控制台/Control Bar)

In the interactive demo page (`/works/snow-veil`), a floating bottom control bar (`.console`) with time-of-day sliders, wind speed controls, and background upload tools is rendered over the scene.

**To remove or hide this control bar:**
1. **The `<SnowVeil>` component itself contains NO UI elements or control bars.** It only renders a clean, transparent HTML5 Canvas layer over your children elements.
2. When integrating `SnowVeil` into your own project, **simply omit the `.console` container div** and its associated range input controls.
3. Pass your desired props (`density`, `fallSpeed`, `wind`, `color`) directly into `<SnowVeil>` without binding them to slider inputs.
