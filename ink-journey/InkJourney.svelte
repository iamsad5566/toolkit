<script>
  import { onMount, tick } from 'svelte';
  import gsap from 'gsap';
  import { ScrollTrigger } from 'gsap/ScrollTrigger';
  import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
  import InkFilter from './InkFilter.svelte';
  import InkMountain from './InkMountain.svelte';
  import InkCabin from './InkCabin.svelte';
  import InkHiker from './InkHiker.svelte';
  import InkClouds from './InkClouds.svelte';
  import MilestoneModal from './MilestoneModal.svelte';

  const VIEWBOX_W = 1440;
  const VIEWBOX_H = 1000;
  const PATH_DATA = "M 720 950 C 620 850 380 780 400 700 S 920 520 880 420 S 620 390 720 300";

  let {
    milestones = [
      {
        id: "nccu",
        year: "2011",
        title: "NCCU",
        image: "/nccu.jpg",
        description: "At 18, I went north to start my adulthood. My journey began here at NCCU.",
        details: "Majored in Psychology, walking the winding paths of the campus...",
        pathProgress: 0.1,
        alignment: "left",
      },
      {
        id: "ntu",
        year: "2018",
        title: "NTU",
        image: "/ntu.jpg",
        description: "Master's degree specializing in cognitive neuroscience.",
        details: "Built research programs with Python and PsychoPy, published research in eNeuro...",
        pathProgress: 0.3,
        alignment: "right",
      },
    ],
    onBack = () => {},
    onCabinClick = () => {}
  } = $props();

  let isMobile = $state(false);
  let activeMilestone = $state(null);

  let containerRef;
  let characterRef;
  let pathRef;
  let cabinRef;
  let cabinLinkRef;
  let cloudLeftRef;
  let cloudRightRef;
  let cloudCoverLeftRef;
  let cloudCoverRightRef;
  let cloudFogRef;

  function truncateWords(str, count = 15) {
    if (!str) return '';
    const words = str.split(' ');
    if (words.length <= count) return str;
    return words.slice(0, count).join(' ') + '...';
  }

  function cleanupGsap() {
    ScrollTrigger.getAll().forEach((t) => t.kill());
    gsap.killTweensOf('*');
    document.body.style.overflow = '';
  }

  onMount(async () => {
    gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

    const checkMobile = () => {
      isMobile = window.innerWidth < 768;
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);

    await tick();
    setTimeout(initGsapTimeline, 60);

    return () => {
      window.removeEventListener('resize', checkMobile);
      cleanupGsap();
    };
  });

  function initGsapTimeline() {
    if (!pathRef || !characterRef || !cabinRef || !containerRef) return;

    ScrollTrigger.getAll().forEach((t) => t.kill());

    const totalLength = pathRef.getTotalLength();

    const endpoint = pathRef.getPointAtLength(totalLength);
    gsap.set(cabinRef, {
      left: `${(endpoint.x / VIEWBOX_W) * 100}%`,
      top: `${(endpoint.y / VIEWBOX_H) * 100}%`,
      xPercent: -50,
      yPercent: -85,
      autoAlpha: 1,
    });

    milestones.forEach((ms) => {
      const el = document.getElementById(`milestone-${ms.id}`);
      if (el) {
        const point = pathRef.getPointAtLength(totalLength * ms.pathProgress);
        gsap.set(el, {
          left: `${(point.x / VIEWBOX_W) * 100}%`,
          top: `${(point.y / VIEWBOX_H) * 100}%`,
          visibility: 'visible',
        });
      }
    });

    gsap.set(characterRef, { autoAlpha: 1, transformOrigin: '50% 100%' });
    gsap.set(pathRef, {
      strokeDasharray: totalLength,
      strokeDashoffset: totalLength,
    });

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: containerRef,
        start: 'top top',
        end: isMobile ? '+=5000' : '+=8000',
        scrub: isMobile ? 1.5 : 1,
        pin: true,
        invalidateOnRefresh: true,
        anticipatePin: 1,
      },
    });

    const walkDuration = 11.2;
    let lastX = 0;
    let flipFrame = 0;

    tl.to(characterRef, {
      motionPath: {
        path: pathRef,
        align: pathRef,
        autoRotate: false,
        alignOrigin: [0.5, 1],
      },
      ease: 'none',
      duration: walkDuration,
      onUpdate: function () {
        const currentX = gsap.getProperty(characterRef, 'x');

        if (typeof currentX === 'number') {
          flipFrame++;
          if (flipFrame % (isMobile ? 3 : 1) === 0) {
            const diff = currentX - lastX;
            if (Math.abs(diff) > 2) {
              gsap.set(characterRef, { scaleX: diff < 0 ? -1 : 1 });
            }
            lastX = currentX;
          }
        }
      },
    });

    tl.to(pathRef, { strokeDashoffset: 0, ease: 'none', duration: walkDuration }, '<');

    milestones.forEach((ms, index) => {
      const arrivalTime = walkDuration * ms.pathProgress;
      const nextMs = milestones[index + 1];
      const nextArrivalTime = nextMs ? walkDuration * nextMs.pathProgress : walkDuration;
      const gap = nextArrivalTime - arrivalTime;
      const visibleDuration = Math.min(1.5, gap * 0.8);

      const selector = `#milestone-${ms.id}`;
      if (document.querySelector(selector)) {
        tl.fromTo(
          selector,
          { scale: 0, opacity: 0, y: 20 },
          { scale: 1, opacity: 1, y: 0, duration: 0.5, ease: 'back.out(1.7)' },
          arrivalTime
        );
        tl.to(selector, { scale: 0, opacity: 0, duration: 0.5 }, arrivalTime + visibleDuration);
      }
    });

    if (cloudLeftRef) tl.to(cloudLeftRef, { xPercent: -150, opacity: 0, scale: 0.92, duration: 2.2, ease: 'power2.inOut' }, 8.5);
    if (cloudRightRef) tl.to(cloudRightRef, { xPercent: 150, opacity: 0, scale: 0.92, duration: 2.2, ease: 'power2.inOut' }, 8.5);
    if (cloudCoverLeftRef) tl.to(cloudCoverLeftRef, { xPercent: -110, opacity: 0, duration: 2.8, ease: 'power3.inOut' }, 8.5);
    if (cloudCoverRightRef) tl.to(cloudCoverRightRef, { xPercent: 110, opacity: 0, duration: 2.8, ease: 'power3.inOut' }, 8.5);
    if (cloudFogRef) tl.to(cloudFogRef, { opacity: 0, duration: 1.5, ease: 'power2.inOut' }, 8.5);

    tl.to('#cabin-door-light', { opacity: 1, duration: 1.2, ease: 'power1.out' }, 9.2);
    tl.to('#cabin-door-panel', { x: -14, duration: 1.5, ease: 'power2.inOut' }, 9.2);
    tl.to('#cabin-door-handle', { opacity: 0, duration: 0.5, ease: 'power1.inOut' }, 9.2);

    if (cabinLinkRef) {
      tl.to(cabinLinkRef, { pointerEvents: 'auto', duration: 0.1 }, 9.2);
    }

    gsap.utils.toArray('.ink-cloud-float').forEach((cloud, i) => {
      const xAmt = i % 2 === 0 ? 15 : -15;
      const yAmt = i % 3 === 0 ? 8 : -8;
      gsap.to(cloud, {
        keyframes: [
          { x: xAmt, y: 0 },
          { x: 0, y: yAmt },
          { x: -xAmt, y: 0 },
          { x: 0, y: -yAmt },
          { x: xAmt, y: 0 },
        ],
        duration: 25 + (i % 7) * 3,
        repeat: -1,
        ease: 'sine.inOut',
        delay: i * 0.5,
      });
    });

    ScrollTrigger.refresh();
  }
</script>

<div
  bind:this={containerRef}
  class="relative h-[100dvh] w-full bg-[#f4f1ec] overflow-hidden font-sans select-none"
  style="contain: layout paint; touch-action: pan-y;"
>
  <InkFilter />

  <!-- Top Back Button -->
  <div class="absolute top-6 left-6 z-50 flex items-center gap-3">
    <button
      onclick={onBack}
      class="inline-flex items-center gap-2 px-4 py-2 bg-stone-900/80 hover:bg-stone-900 text-amber-100 rounded-full text-xs font-mono tracking-widest backdrop-blur-md border border-amber-900/40 shadow-lg transition-all hover:scale-105 cursor-pointer"
    >
      <span>← BACK</span>
    </button>
  </div>

  <!-- Warm Xuan Paper Base Gradient -->
  <div class="absolute inset-0 bg-gradient-to-b from-[#f7f3ee] via-[#ede8e0] to-[#e0d8cc]"></div>
  {#if !isMobile}
    <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(120,113,108,0.12)_70%,rgba(87,83,78,0.22)_100%)]"></div>
  {/if}

  <InkMountain />

  <!-- Path Visualizer -->
  <svg
    viewBox="0 0 {VIEWBOX_W} {VIEWBOX_H}"
    class="absolute inset-0 w-full h-full object-cover pointer-events-none"
    preserveAspectRatio="none"
  >
    <path
      d={PATH_DATA}
      fill="none"
      stroke="#a8a29e"
      stroke-width="12"
      filter={isMobile ? undefined : "url(#ink-stroke)"}
      class="opacity-15"
    />
    <path
      bind:this={pathRef}
      d={PATH_DATA}
      fill="none"
      stroke="#292524"
      stroke-width="3.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="opacity-45 mix-blend-multiply"
    />
  </svg>

  <!-- Hiker -->
  <div
    bind:this={characterRef}
    class="absolute top-0 left-0 z-20 pointer-events-none will-change-transform transform-gpu opacity-0"
  >
    <InkHiker />
  </div>

  <!-- Milestones -->
  {#each milestones as ms (ms.id)}
    <div
      id="milestone-{ms.id}"
      class="absolute z-50 cursor-pointer group flex items-center justify-center w-0 h-0 opacity-0 invisible"
      onclick={() => (activeMilestone = ms)}
      role="button"
      tabindex="0"
      onkeydown={(e) => e.key === 'Enter' && (activeMilestone = ms)}
    >
      <div class="relative shrink-0 transform -translate-x-1/2 -translate-y-1/2">
        <div
          class="absolute inset-0 w-5 h-5 rounded-full opacity-60 animate-pulse"
          style="box-shadow: 0 0 8px 2px rgba(251,191,36,0.6);"
        ></div>
        <div class="relative w-4 h-4 bg-gradient-to-br from-amber-500 to-amber-700 rounded-full border-2 border-white shadow-lg z-10"></div>
      </div>

      <div
        class="absolute w-[160px] md:w-[220px] transition-all duration-300 z-0 hover:scale-95 hover:z-10 top-1/2 -translate-y-1/2 {ms.alignment === 'left' ? 'right-8 text-right origin-right' : 'left-8 text-left origin-left'}"
      >
        <div
          class="bg-white/90 backdrop-blur-md border border-slate-300 p-4 rounded-lg shadow-lg hover:shadow-xl transition-shadow {ms.alignment === 'left' ? 'rounded-tr-none' : 'rounded-tl-none'}"
        >
          <div class="text-amber-600 font-semibold font-mono text-sm mb-1 tracking-wide">
            {ms.year}
          </div>
          <h3 class="text-slate-800 font-bold text-lg leading-tight font-serif m-0">
            {ms.title}
          </h3>
          <p class="text-slate-500 text-xs mt-2 leading-relaxed m-0">
            {truncateWords(ms.description, 15)}
          </p>
          <div
            class="mt-3 text-xs text-amber-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 {ms.alignment === 'left' ? 'justify-end' : 'justify-start'}"
          >
            <span>Explore</span>
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  {/each}

  <!-- Clouds layers -->
  <div class="absolute inset-0 pointer-events-none z-40">
    <div bind:this={cloudFogRef} class="absolute inset-0 bg-gradient-to-t from-transparent via-stone-200/20 to-stone-100/35"></div>

    <div bind:this={cloudLeftRef} class="absolute top-0 left-0 w-[55%] h-[55%] will-change-transform transform-gpu">
      <InkClouds type="A" filterId="ink-wash-left" class="ink-cloud-float absolute top-[8%] left-[-10%] w-[70%] h-auto opacity-70 text-white/90" />
      <InkClouds type="C" filterId="ink-wash-left" class="ink-cloud-float absolute top-[35%] left-[5%] w-[50%] h-auto opacity-50 text-slate-100" />
      {#if !isMobile}
        <InkClouds type="B" filterId="ink-wash-left" class="ink-cloud-float absolute top-[55%] left-[20%] w-[45%] h-auto opacity-40 text-slate-200" />
      {/if}
    </div>

    <div bind:this={cloudRightRef} class="absolute top-0 right-0 w-[55%] h-[55%] will-change-transform transform-gpu">
      <InkClouds type="B" filterId="ink-wash-right" class="ink-cloud-float absolute top-[6%] right-[-8%] w-[75%] h-auto opacity-70 text-white/90" />
      <InkClouds type="A" filterId="ink-wash-right" class="ink-cloud-float absolute top-[32%] right-[10%] w-[45%] h-auto opacity-50 text-slate-100 scale-x-[-1]" />
      {#if !isMobile}
        <InkClouds type="C" filterId="ink-wash-right" class="ink-cloud-float absolute top-[52%] right-[25%] w-[40%] h-auto opacity-40 text-slate-200 scale-x-[-1]" />
      {/if}
    </div>

    <div class="absolute left-0 w-full top-[28.5%] flex items-center justify-center -translate-y-1/2 z-30 pointer-events-none">
      <div bind:this={cloudCoverLeftRef} class="relative w-[90%] md:w-[50%] h-auto -mr-[30%] md:-mr-[12%] flex items-center justify-center z-10 will-change-transform transform-gpu">
        <div class="absolute inset-0 rounded-full scale-110 bg-gradient-to-r from-stone-50/50 to-transparent blur-2xl"></div>
        <InkClouds type="B" filterId="ink-wash-middle" class="ink-cloud-float relative w-full h-auto text-white drop-shadow-xl" />
        <InkClouds type="C" filterId="ink-wash-middle" class="ink-cloud-float absolute top-[15%] left-[5%] w-[80%] h-auto text-slate-50/90 opacity-90" />
      </div>

      <div bind:this={cloudCoverRightRef} class="relative w-[90%] md:w-[50%] h-auto -ml-[30%] md:-ml-[12%] flex items-center justify-center z-20 will-change-transform transform-gpu">
        <div class="absolute inset-0 rounded-full scale-110 bg-gradient-to-l from-stone-50/50 to-transparent blur-2xl"></div>
        <InkClouds type="A" filterId="ink-wash-middle" class="ink-cloud-float relative w-full h-auto text-slate-50 drop-shadow-xl scale-x-[-1]" />
        <InkClouds type="B" filterId="ink-wash-middle" class="ink-cloud-float absolute top-[20%] right-[10%] w-[75%] h-auto text-white/90 opacity-90 scale-x-[-1]" />
      </div>
    </div>
  </div>

  <!-- Cabin -->
  <div bind:this={cabinRef} class="absolute z-10 will-change-transform transform-gpu opacity-0">
    <InkCabin />
    <button
      bind:this={cabinLinkRef}
      onclick={onCabinClick}
      class="absolute inset-0 z-20 cursor-pointer bg-transparent border-none p-0"
      aria-label="Enter Cabin"
      style="pointer-events: none;"
    ></button>
  </div>
</div>

<MilestoneModal milestone={activeMilestone} onClose={() => (activeMilestone = null)} />

<style>
  @keyframes hiker-bob {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-3px); }
  }

  @keyframes shadow-pulse {
    0%, 100% { transform: scaleX(1); opacity: 0.3; }
    50% { transform: scaleX(0.8); opacity: 0.2; }
  }

  :global(.animate-hiker-bob) {
    animation: hiker-bob 0.8s ease-in-out infinite;
  }

  :global(.animate-shadow-pulse) {
    animation: shadow-pulse 0.8s ease-in-out infinite;
  }

  :global(.ink-cloud-float) {
    will-change: transform;
    contain: layout style;
  }

  /* Tailwind CSS emulation rules */
  :global(.relative) { position: relative; }
  :global(.absolute) { position: absolute; }
  :global(.fixed) { position: fixed; }
  :global(.inset-0) { top: 0; right: 0; bottom: 0; left: 0; }
  :global(.top-0) { top: 0; }
  :global(.left-0) { left: 0; }
  :global(.right-0) { right: 0; }
  :global(.top-6) { top: 1.5rem; }
  :global(.left-6) { left: 1.5rem; }
  :global(.bottom-8) { bottom: 2rem; }
  :global(.right-8) { right: 2rem; }
  :global(.z-0) { z-index: 0; }
  :global(.z-10) { z-index: 10; }
  :global(.z-20) { z-index: 20; }
  :global(.z-30) { z-index: 30; }
  :global(.z-40) { z-index: 40; }
  :global(.z-50) { z-index: 50; }
  :global(.z-\[100\]) { z-index: 100; }

  :global(.w-full) { width: 100%; }
  :global(.h-full) { height: 100%; }
  :global(.h-\[100dvh\]) { height: 100dvh; }
  :global(.w-0) { width: 0; }
  :global(.h-0) { height: 0; }
  :global(.w-3) { width: 0.75rem; }
  :global(.w-3\.5) { width: 0.875rem; }
  :global(.h-3\.5) { height: 0.875rem; }
  :global(.w-4) { width: 1rem; }
  :global(.h-4) { height: 1rem; }
  :global(.w-5) { width: 1.25rem; }
  :global(.h-5) { height: 1.25rem; }
  :global(.w-12) { width: 3rem; }
  :global(.h-12) { height: 3rem; }
  :global(.w-48) { width: 12rem; }
  :global(.w-\[55\%\]) { width: 55%; }
  :global(.h-\[55\%\]) { height: 55%; }
  :global(.w-\[90\%\]) { width: 90%; }
  :global(.w-\[160px\]) { width: 160px; }
  :global(.max-w-2xl) { max-width: 42rem; }
  :global(.max-h-\[90vh\]) { max-height: 90vh; }

  :global(.flex) { display: flex; }
  :global(.flex-col) { flex-direction: column; }
  :global(.items-center) { align-items: center; }
  :global(.justify-center) { justify-content: center; }
  :global(.justify-start) { justify-content: flex-start; }
  :global(.justify-end) { justify-content: flex-end; }
  :global(.gap-1) { gap: 0.25rem; }
  :global(.gap-2) { gap: 0.5rem; }
  :global(.gap-3) { gap: 0.75rem; }
  :global(.gap-4) { gap: 1rem; }
  :global(.flex-1) { flex: 1 1 0%; }
  :global(.shrink-0) { flex-shrink: 0; }
  :global(.min-h-0) { min-height: 0; }

  :global(.overflow-hidden) { overflow: hidden; }
  :global(.overflow-y-auto) { overflow-y: auto; }
  :global(.pointer-events-none) { pointer-events: none; }
  :global(.cursor-pointer) { cursor: pointer; }
  :global(.select-none) { user-select: none; }
  :global(.invisible) { visibility: hidden; }

  :global(.bg-\[\#f4f1ec\]) { background-color: #f4f1ec; }
  :global(.bg-\[\#fdfbf7\]) { background-color: #fdfbf7; }
  :global(.bg-stone-900\/80) { background-color: rgba(28, 25, 23, 0.8); }
  :global(.bg-stone-800\/60) { background-color: rgba(41, 37, 36, 0.6); }
  :global(.bg-stone-100) { background-color: #f5f5f4; }
  :global(.bg-white\/90) { background-color: rgba(255, 255, 255, 0.9); }
  :global(.bg-white\/50) { background-color: rgba(255, 255, 255, 0.5); }
  :global(.bg-slate-900\/90) { background-color: rgba(15, 23, 42, 0.9); }
  :global(.bg-slate-50) { background-color: #f8fafc; }
  :global(.bg-black) { background-color: #000000; }
  :global(.bg-slate-800) { background-color: #1e293b; }
  :global(.bg-gradient-to-b) { background-image: linear-gradient(to bottom, var(--tw-gradient-stops)); }
  :global(.bg-gradient-to-t) { background-image: linear-gradient(to top, var(--tw-gradient-stops)); }
  :global(.bg-gradient-to-r) { background-image: linear-gradient(to right, var(--tw-gradient-stops)); }
  :global(.bg-gradient-to-l) { background-image: linear-gradient(to left, var(--tw-gradient-stops)); }
  :global(.bg-gradient-to-br) { background-image: linear-gradient(to bottom right, var(--tw-gradient-stops)); }
  
  :global(.from-\[\#f7f3ee\]) { --tw-gradient-from: #f7f3ee; --tw-gradient-stops: var(--tw-gradient-from), var(--tw-gradient-to, rgba(247, 243, 238, 0)); }
  :global(.via-\[\#ede8e0\]) { --tw-gradient-stops: var(--tw-gradient-from), #ede8e0, var(--tw-gradient-to, rgba(237, 232, 224, 0)); }
  :global(.to-\[\#e0d8cc\]) { --tw-gradient-to: #e0d8cc; }
  :global(.from-amber-500) { --tw-gradient-from: #f59e0b; --tw-gradient-stops: var(--tw-gradient-from), var(--tw-gradient-to, rgba(245, 158, 11, 0)); }
  :global(.to-amber-700) { --tw-gradient-to: #b45309; }
  :global(.from-stone-50\/50) { --tw-gradient-from: rgba(250, 250, 249, 0.5); --tw-gradient-stops: var(--tw-gradient-from), var(--tw-gradient-to, rgba(250, 250, 249, 0)); }
  :global(.to-transparent) { --tw-gradient-to: transparent; }

  :global(.text-amber-100) { color: #fef3c7; }
  :global(.text-amber-600) { color: #d97706; }
  :global(.text-stone-200) { color: #e7e5e4; }
  :global(.text-slate-800) { color: #1e293b; }
  :global(.text-slate-700) { color: #334155; }
  :global(.text-slate-600) { color: #475569; }
  :global(.text-slate-500) { color: #64748b; }
  :global(.text-slate-400) { color: #94a3b8; }
  :global(.text-slate-200) { color: #e2e8f0; }
  :global(.text-slate-100) { color: #f1f5f9; }
  :global(.text-slate-50) { color: #f8fafc; }
  :global(.text-slate-50\/90) { color: rgba(248, 250, 252, 0.9); }
  :global(.text-white) { color: #ffffff; }
  :global(.text-white\/90) { color: rgba(255, 255, 255, 0.9); }

  :global(.font-sans) { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
  :global(.font-serif) { font-family: 'Noto Serif TC', Georgia, serif; }
  :global(.font-mono) { font-family: 'SF Mono', Consolas, monospace; }
  :global(.font-semibold) { font-weight: 600; }
  :global(.font-bold) { font-weight: 700; }

  :global(.text-xs) { font-size: 0.75rem; line-height: 1rem; }
  :global(.text-sm) { font-size: 0.875rem; line-height: 1.25rem; }
  :global(.text-lg) { font-size: 1.125rem; line-height: 1.75rem; }
  :global(.text-xl) { font-size: 1.25rem; line-height: 1.75rem; }
  :global(.text-2xl) { font-size: 1.5rem; line-height: 2rem; }
  :global(.text-3xl) { font-size: 1.875rem; line-height: 2.25rem; }

  :global(.tracking-widest) { letter-spacing: 0.1em; }
  :global(.tracking-wide) { letter-spacing: 0.025em; }
  :global(.leading-tight) { line-height: 1.25; }
  :global(.leading-relaxed) { line-height: 1.625; }
  :global(.leading-snug) { line-height: 1.375; }
  :global(.text-left) { text-align: left; }
  :global(.text-right) { text-align: right; }
  :global(.italic) { font-style: italic; }
  :global(.uppercase) { text-transform: uppercase; }

  :global(.border) { border-width: 1px; }
  :global(.border-2) { border-width: 2px; }
  :global(.border-4) { border-width: 4px; }
  :global(.border-b-2) { border-bottom-width: 2px; }
  :global(.border-b-4) { border-bottom-width: 4px; }
  :global(.border-t-2) { border-top-width: 2px; }
  :global(.border-amber-900\/40) { border-color: rgba(120, 53, 15, 0.4); }
  :global(.border-stone-700\/40) { border-color: rgba(68, 64, 60, 0.4); }
  :global(.border-slate-100) { border-color: #f1f5f9; }
  :global(.border-slate-200) { border-color: #e2e8f0; }
  :global(.border-slate-300) { border-color: #cbd5e1; }
  :global(.border-slate-800) { border-color: #1e293b; }
  :global(.border-white) { border-color: #ffffff; }

  :global(.rounded-full) { border-radius: 9999px; }
  :global(.rounded-lg) { border-radius: 0.5rem; }
  :global(.rounded-sm) { border-radius: 0.125rem; }
  :global(.rounded-none) { border-radius: 0px; }
  :global(.rounded-tr-none) { border-top-right-radius: 0; }
  :global(.rounded-tl-none) { border-top-left-radius: 0; }

  :global(.p-3) { padding: 0.75rem; }
  :global(.p-4) { padding: 1rem; }
  :global(.p-6) { padding: 1.5rem; }
  :global(.px-4) { padding-left: 1rem; padding-right: 1rem; }
  :global(.px-8) { padding-left: 2rem; padding-right: 2rem; }
  :global(.py-2) { padding-top: 0.5rem; padding-bottom: 0.5rem; }
  :global(.mt-2) { margin-top: 0.5rem; }
  :global(.mt-3) { margin-top: 0.75rem; }
  :global(.mt-6) { margin-top: 1.5rem; }
  :global(.mb-1) { margin-bottom: 0.25rem; }
  :global(.mb-3) { margin-bottom: 0.75rem; }
  :global(.mb-4) { margin-bottom: 1rem; }
  :global(.mb-6) { margin-bottom: 1.5rem; }
  :global(.mb-8) { margin-bottom: 2rem; }
  :global(.m-0) { margin: 0; }
  :global(.top-1\/2) { top: 50%; }

  :global(.-translate-x-1\/2) { transform: translateX(-50%); }
  :global(.-translate-y-1\/2) { transform: translateY(-50%); }
  :global(.scale-x-\[-1\]) { transform: scaleX(-1); }
  :global(.scale-110) { transform: scale(1.1); }
  :global(.-mr-\[30\%\]) { margin-right: -30%; }
  :global(.-ml-\[30\%\]) { margin-left: -30%; }

  :global(.shadow-lg) { box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05); }
  :global(.shadow-md) { box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
  :global(.shadow-2xl) { box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); }
  :global(.drop-shadow-xl) { filter: drop-shadow(0 20px 13px rgba(0, 0, 0, 0.08)); }
  :global(.blur-2xl) { filter: blur(40px); }
  :global(.backdrop-blur-md) { backdrop-filter: blur(12px); }
  :global(.backdrop-blur-sm) { backdrop-filter: blur(4px); }
  :global(.opacity-0) { opacity: 0; }
  :global(.opacity-45) { opacity: 0.45; }
  :global(.opacity-50) { opacity: 0.5; }
  :global(.opacity-60) { opacity: 0.6; }
  :global(.opacity-70) { opacity: 0.7; }
  :global(.opacity-90) { opacity: 0.9; }
  :global(.mix-blend-multiply) { mix-blend-mode: multiply; }

  :global(.transition-all) { transition-property: all; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); transition-duration: 150ms; }
  :global(.transition-shadow) { transition-property: box-shadow; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); transition-duration: 150ms; }
  :global(.transition-opacity) { transition-property: opacity; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); transition-duration: 150ms; }
  :global(.transition-colors) { transition-property: color, background-color, border-color; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); transition-duration: 150ms; }

  :global(.hover\:scale-105:hover) { transform: scale(1.05); }
  :global(.hover\:scale-95:hover) { transform: scale(0.95); }
  :global(.hover\:bg-stone-900:hover) { background-color: #1c1917; }
  :global(.hover\:bg-stone-800:hover) { background-color: #292524; }
  :global(.hover\:bg-black:hover) { background-color: #000000; }
  :global(.hover\:text-slate-800:hover) { color: #1e293b; }
  :global(.hover\:border-slate-800:hover) { border-color: #1e293b; }
  :global(.group:hover .group-hover\:text-blue-600) { color: #2563eb; }

  :global(.group:hover .group-hover\:opacity-100) { opacity: 1; }

  @media (min-width: 768px) {
    :global(.md\:w-\[220px\]) { width: 220px; }
    :global(.md\:w-\[50\%\]) { width: 50%; }
    :global(.md\:-mr-\[12\%\]) { margin-right: -12%; }
    :global(.md\:-ml-\[12\%\]) { margin-left: -12%; }
  }
</style>
