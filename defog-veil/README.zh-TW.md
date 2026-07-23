# 🌫️ 撥霧 Defog Veil (繁體中文)

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

`DefogVeil` 是一個模擬冷玻璃霧氣的互動遮罩。透過 Canvas `destination-out` 混合模式，游標劃過處會抹去水氣、露出底下的背景 DOM 或圖片，隨後擦拭開的區域會像真實冷凝水氣一樣由邊緣向內慢慢重新凝結。

---

## 🚀 使用方式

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

// 卸載時清理
// veil.destroy();
```

### 2. Svelte 5 元件

```svelte
<script>
  import DefogVeil from './DefogVeil.svelte';
</script>

<div style="width: 100vw; height: 100vh;">
  <DefogVeil density={0.82} radius={60} decay={0.003} showFrame={true}>
    <!-- 擦開霧氣後露出的背景內容 -->
    <img src="/landscape.jpg" alt="背景圖" style="width: 100%; height: 100%; object-fit: cover;" />
  </DefogVeil>
</div>
```

---

## 🎛️ 參數說明 (Options)

| 參數 | 型態 | 預設值 | 說明 |
| :--- | :--- | :--- | :--- |
| `density` | `number` | `0.82` | 起霧濃度 (0..1) |
| `radius` | `number` | `60` | 擦拭布/筆刷半徑 (px) |
| `decay` | `number` | `0.003` | 擦拭處重新凝結起霧的速率 (每影格) |
| `fogColorRGB` | `number[]` | `[225, 230, 238]` | 霧氣基底 RGB 顏色值 |
| `showFrame` | `boolean` | `true` | 是否顯示擬真胡桃木十字窗框覆蓋層（僅限 Svelte 元件） |
