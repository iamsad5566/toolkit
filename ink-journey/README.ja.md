# 🏔️ 水墨漫遊 Ink Journey Archive

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

`InkJourney` は、以前の個人ウェブサイトから移植・再構築されたインタラクティブな水墨画スタイルの山道旅体験です。ユーザーがページをスクロールすると、ハイカーがS字にうねる水墨画の山道を進み、山頂のロッジに到達するまで、各マイルストーン（学歴、研究、経歴など）が順次表示されます。

---

## 🛠️ 主な機能

- **GSAP MotionPath & ScrollTrigger**: スクロール位置と S 字型の SVG パスを動的にマッピングし、ハイカーの移動とアニメーションを完全に同期。
- **リアルタイム SVG 水墨フィルター**: プロシージャルな `feTurbulence` および `feDisplacementMap` SVG フィルターを用いて、伝統的な山水画や宣紙の質感をリアルタイムで再現。
- **インタラクティブ・マイルストーンモーダル**: ハイカーの行程に沿って出現する詳細カードとダイアログモーダル。

---

## 🚀 使い方 (Svelte 5)

```svelte
<script>
  import InkJourney from './InkJourney.svelte';

  const customMilestones = [
    {
      id: "step-1",
      year: "2020",
      title: "最初のマイルストーン",
      description: "オープンソース開発への第一歩。",
      details: "この段階に関する詳細な説明...",
      pathProgress: 0.25,
      alignment: "left",
    },
    {
      id: "step-2",
      year: "2024",
      title: "次のマイルストーン",
      description: "API とクライアント UI の構築。",
      details: "実験的なエフェクトや認知ツールの開発...",
      pathProgress: 0.65,
      alignment: "right",
    }
  ];
</script>

<div style="width: 100vw; min-height: 100vh;">
  <InkJourney
    milestones={customMilestones}
    onBack={() => console.log('戻るがクリックされました')}
    onCabinClick={() => console.log('ロッジがクリックされました')}
  />
</div>
```

---

## 📦 依存関係

プロジェクトに `gsap` と `svelte` (v5) がインストールされていることを確認してください:
```bash
npm install gsap svelte
```
