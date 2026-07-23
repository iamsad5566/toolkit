# 🏔️ 水墨漫遊 Ink Journey Archive

[English](README.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

`InkJourney` is an interactive ink-wash (Shui-mo) mountain path journey adapted from a previous version of the personal website. As the user scrolls through the page, a hiker walks along an S-curved mountain path, progressively revealing milestones (education, research, and career) until reaching a cozy mountain cabin at the summit.

---

## 🛠️ Key Features

- **GSAP MotionPath & ScrollTrigger**: Dynamically maps scroll position to an S-curved SVG path, aligning and animating the hiker along the path.
- **Real-Time SVG Ink Wash Filters**: Procedural `feTurbulence` and `feDisplacementMap` SVG filters simulating traditional Chinese ink wash & Xuan paper textures on mountains and clouds.
- **Interactive Milestone Modals**: Rich dialog cards popping up along the hiker's journey.

---

## 🚀 Usage (Svelte 5)

```svelte
<script>
  import InkJourney from './InkJourney.svelte';

  const customMilestones = [
    {
      id: "step-1",
      year: "2020",
      title: "First Milestone",
      description: "Started the journey into open-source coding.",
      details: "Full details about this stage of the journey...",
      pathProgress: 0.25,
      alignment: "left",
    },
    {
      id: "step-2",
      year: "2024",
      title: "Second Milestone",
      description: "Building APIs and client interfaces.",
      details: "Details about cognitive tools and experimental veils...",
      pathProgress: 0.65,
      alignment: "right",
    }
  ];
</script>

<div style="width: 100vw; min-height: 100vh;">
  <InkJourney
    milestones={customMilestones}
    onBack={() => console.log('Back clicked')}
    onCabinClick={() => console.log('Cabin clicked')}
  />
</div>
```

---

## 📦 Dependencies

Ensure `gsap` and `svelte` (v5) are installed in your project:
```bash
npm install gsap svelte
```
