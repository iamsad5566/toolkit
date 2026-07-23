# 🏔️ 水墨漫遊 Ink Journey Archive (繁體中文)

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

`InkJourney` 是一座水墨宣紙質感的滾動漫遊體驗（移植自舊版個人網站互動首頁）。畫面中央有一條 S 型高山步道，當使用者向下滾動頁面時，旅人會沿著水墨路徑逐步前進，沿途解鎖歷年學術與專案地標，最終到達山頂的小木屋。

---

## 🛠️ 技術特色

- **GSAP MotionPath & ScrollTrigger**：精準計算 SVG 路徑長度，將旅人人物與滾動進度結合並動態轉向。
- **瀏覽器即時 SVG 水墨濾鏡**：採用 `feTurbulence` 與 `feDisplacementMap` 在瀏覽器中動態演算宣紙暈染與雲霧擴散效果。
- **里程碑彈窗**：隨行進距離展開圖文卡片與專案細節說明。

---

## 🚀 使用方式 (Svelte 5)

```svelte
<script>
  import InkJourney from './InkJourney.svelte';

  const customMilestones = [
    {
      id: "step-1",
      year: "2020",
      title: "第一站：起點",
      description: "踏入開源與程式創作領域。",
      details: "關於這個階段的詳細經歷與學習紀錄...",
      pathProgress: 0.25,
      alignment: "left",
    },
    {
      id: "step-2",
      year: "2024",
      title: "第二站：探索",
      description: "開發微服務與互動體驗。",
      details: "探索 Canvas 粒子系統與 GSAP 滾動視差...",
      pathProgress: 0.65,
      alignment: "right",
    }
  ];
</script>

<div style="width: 100vw; min-height: 100vh;">
  <InkJourney
    milestones={customMilestones}
    onBack={() => console.log('返回被點擊')}
    onCabinClick={() => console.log('進入小木屋')}
  />
</div>
```

---

## 📦 依賴套件

請確保專案中已安裝 `gsap` 與 `svelte` (v5)：
```bash
npm install gsap svelte
```
