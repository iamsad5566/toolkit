# 🌧️ ワイパー Wiper Veil

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

`WiperVeil` は、運転中の車内視点から見た雨のフロントガラス体験をシミュレートするプロシージャルエフェクトです。プロシージャル生成される夜間高速道路（道路標識、街灯、街路樹、対向車・先行車のライト）を背景に、物理演算に基づくデュアルワイパーが持続的キャンバス出力を掃引し、累積した雨粒や水滴の筋を拭き取ります。

---

## 🚀 使い方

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

// クリーンアップ
// veil.destroy();
```

### 2. Svelte 5 コンポーネント

```svelte
<script>
  import WiperVeil from './WiperVeil.svelte';
</script>

<div style="width: 100vw; height: 100vh;">
  <WiperVeil rain={0.6} speed={0.5} wiperSpeed={0.045} interior={true} />
</div>
```

---

## 🎛️ オプション一覧

| パラメータ | 型 | 初期値 | 説明 |
| :--- | :--- | :--- | :--- |
| `rain` | `number` | `0.5` | 雨の強度 (0..1)。水滴の密度や再結露速度に影響 |
| `speed` | `number` | `0.5` | 走行速度 (0..1)。高速道路の流れる速度に影響 |
| `wiperSpeed` | `number` | `0.045` | デュアルワイパーの往復スイング速度 |
| `decay` | `number` | `0.02` | ガラスが再び濡れる・水滴が戻る速度 (フレームごとの減衰率) |
| `interior` | `boolean` | `true` | 車内のフロントガラス黒枠やダッシュボードの表示 (Svelte のみ) |
