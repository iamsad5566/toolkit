# 🌧️ 雨刷 Wiper Veil (繁體中文)

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

`WiperVeil` 是一個車內視角的雨天擋風玻璃動態體驗。畫面包含程序生成的無縫雨夜公路（包含動態虛線、路燈、行道樹與對向車輛），雙雨刷在玻璃上擺動並刮除雨水與雨痕。

---

## 🚀 使用方式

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

// 卸載時清理
// veil.destroy();
```

### 2. Svelte 5 元件

```svelte
<script>
  import WiperVeil from './WiperVeil.svelte';
</script>

<div style="width: 100vw; height: 100vh;">
  <WiperVeil rain={0.6} speed={0.5} wiperSpeed={0.045} interior={true} />
</div>
```

---

## 🎛️ 參數說明 (Options)

| 參數 | 型態 | 預設值 | 說明 |
| :--- | :--- | :--- | :--- |
| `rain` | `number` | `0.5` | 雨勢強度 (0..1)，影響水滴密度與回濕速度 |
| `speed` | `number` | `0.5` | 車速 (0..1)，影響公路向前推進的速度 |
| `wiperSpeed` | `number` | `0.045` | 雙雨刷正弦擺動速度 |
| `decay` | `number` | `0.02` | 擋風玻璃刮乾淨後慢慢重新淋濕的速率 |
| `interior` | `boolean` | `true` | 是否顯示車內視角的擋風玻璃黑邊條與儀表板（僅限 Svelte 元件） |
