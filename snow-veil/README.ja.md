# ❄️ 降雪払い Snow Veil

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

`SnowVeil` は、インタラクティブな降雪レイヤーを生成する軽量・依存関係なしの HTML5 Canvas パーティクルシステムです。ポインター（またはタッチジェスチャー）が力場として機能し、雪の粒子を押し分けて背後にある DOM 要素や背景画像を露出させます。

---

## 🚀 使い方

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

// クリーンアップ
// veil.destroy();
```

### 2. Svelte 5 コンポーネント

```svelte
<script>
  import SnowVeil from './SnowVeil.svelte';
</script>

<div style="width: 100vw; height: 100vh;">
  <SnowVeil density={1.0} fallSpeed={1.0} wind={0.2} color="#e9eef1">
    <!-- 降雪の背後に配置する背景画像や DOM 要素 -->
    <img src="/your-background.jpg" alt="Background" style="width: 100%; height: 100%; object-fit: cover;" />
  </SnowVeil>
</div>
```

---

## 🎛️ パラメータ / オプション一覧

| オプション | 型 | 初期値 | 説明 |
| :--- | :--- | :--- | :--- |
| `density` | `number` | `1` | 10,000 px² あたりの粒子密度 |
| `color` | `string` | `'#e9eef1'` | 雪粒子の CSS カラー文字列 |
| `radius` | `number` | `120` | ポインター反発力場の半径 (px) |
| `force` | `number` | `0.9` | 半径に対する反発強度の割合 |
| `fallSpeed` | `number` | `1` | 全体の落下速度倍率 |
| `wind` | `number` | `0.2` | 横方向の漂い速度 (px/frame) |

---

## 💡 下部コントロールバー (Control Bar) の非表示方法

デモページ (`/works/snow-veil`) では、時刻のスライダー、風速コントロール、背景アップロードツールを備えたフローティング制御バー (`.console`) が表示されます。

**このコントロールバーを削除・非表示にする場合:**
1. **`<SnowVeil>` コンポーネント自体には UI 要素やコントロールバーは含まれていません。** 子要素の上に描画されるクリーンで透明な HTML5 Canvas レイヤーのみを提供します。
2. 自身のプロジェクトに `SnowVeil` を組込む際は、単に `.console` コンテナ div や各種レンジ入力コントロールを取り除いて使用してください。
3. 必要なプロパティ (`density`, `fallSpeed`, `wind`, `color`) をスライダーにバインドせず、直接 `<SnowVeil>` に渡してください。
