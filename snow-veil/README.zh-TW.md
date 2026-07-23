# ❄️ 撥雪 Snow Veil (繁體中文)

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

`SnowVeil` 是一個輕量、零相依（Zero Dependency）的 HTML5 Canvas 粒子系統。它在畫面上鋪滿落雪，當游標或手勢劃過時，雪花會被推開，露出疊在 Canvas 底下的任何網頁內容或背景圖。

---

## 🚀 使用方式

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

// 卸載時清理資源
// veil.destroy();
```

### 2. Svelte 5 元件

```svelte
<script>
  import SnowVeil from './SnowVeil.svelte';
</script>

<div style="width: 100vw; height: 100vh;">
  <SnowVeil density={1.0} fallSpeed={1.0} wind={0.2} color="#e9eef1">
    <!-- 撥開落雪後露出的背景 DOM 或圖片 -->
    <img src="/your-background.jpg" alt="背景圖" style="width: 100%; height: 100%; object-fit: cover;" />
  </SnowVeil>
</div>
```

---

## 🎛️ 參數說明 (Options)

| 參數 | 型態 | 預設值 | 說明 |
| :--- | :--- | :--- | :--- |
| `density` | `number` | `1` | 雪花密度（每 10,000 px² 面積的雪花數量） |
| `color` | `string` | `'#e9eef1'` | 雪花顏色 (CSS 顏色字串) |
| `radius` | `number` | `120` | 游標推開雪花的半徑 (px) |
| `force` | `number` | `0.9` | 撥開推力強度 |
| `fallSpeed` | `number` | `1` | 全域落速倍率 |
| `wind` | `number` | `0.2` | 基礎風速/橫向偏移 (px/frame) |

---

## 💡 如何移除底部的控制 Bar (控制台 / Console)

在網站展示頁面（`/works/snow-veil`）中，底部有一個浮動控制台（`.console`），提供天色滑桿、風雪強度滑桿、圖片上傳與琴譜按鈕。

**如何移除控制 Bar：**
1. **`<SnowVeil>` 元件本身完全不包含任何控制面板或按鈕 UI**，它只是一層純粹透明的 Canvas 繪圖介面。
2. 在你自己的專案中使用 `<SnowVeil>` 時，**只需要不渲染 `.console` 相關的 HTML 結構**即可。
3. 直接將固定的參數設定傳給 `<SnowVeil>`，無須綁定控制滑桿。
