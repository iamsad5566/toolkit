# 🌫️ 霧払い Defog Veil

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

`DefogVeil` は、冷たい結露ガラスの霧層をシミュレートするエフェクトです。ポインターやタッチ操作でなぞると、Canvas の `destination-out` 合成描画によって霧が消去され、背後にある背景画像や DOM 要素が露呈します。拭き取られた領域は時間の経過とともに徐々に再結露し、再び霧で覆われます。

---

## 🚀 使い方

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

// クリーンアップ
// veil.destroy();
```

### 2. Svelte 5 コンポーネント

```svelte
<script>
  import DefogVeil from './DefogVeil.svelte';
</script>

<div style="width: 100vw; height: 100vh;">
  <DefogVeil density={0.82} radius={60} decay={0.003} showFrame={true}>
    <!-- 拭き取った霧の背景に表示する要素 -->
    <img src="/landscape.jpg" alt="Background" style="width: 100%; height: 100%; object-fit: cover;" />
  </DefogVeil>
</div>
```

---

## 🎛️ オプション一覧

| オプション | 型 | 初期値 | 説明 |
| :--- | :--- | :--- | :--- |
| `density` | `number` | `0.82` | 霧の濃度 / 不透明度 (0..1) |
| `radius` | `number` | `60` | 拭き取り用ブラシ / 布の半径 (px) |
| `decay` | `number` | `0.003` | 拭き取った領域が再び結露・曇る速度 (フレームごとの減衰率) |
| `fogColorRGB` | `number[]` | `[225, 230, 238]` | 結露した霧の基本 RGB カラー配列 |
| `showFrame` | `boolean` | `true` | 木枠（ウォールナット風）のオーバーレイを表示 (Svelte のみ) |
