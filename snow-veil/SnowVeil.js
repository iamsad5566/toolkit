// SnowVeil — A snowfall layer that can be pushed aside by the cursor.
//
// Pure vanilla, zero dependencies: attaches a <canvas>, fills transparent background falling snow,
// cursor (or touch) acts like a warm breeze pushing snow away to reveal any underlying DOM below the canvas.
// "What is revealed" is not the engine's concern — it only handles snow and pushing; whatever is placed below is up to the consumer.
//
// Usage:
//   const veil = new SnowVeil(canvas, { density: 1 });
//   veil.start();
//   // ...
//   veil.destroy();

const isMobileUA = () =>
  typeof navigator !== 'undefined' &&
  /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

const DEFAULTS = {
  // Snowflake count per 10,000 px². Actual count = density × area × tier factor.
  density: 1,
  color: '#e9eef1',
  // Cursor repulsion field
  radius: 120,        // px, radius of clearing
  force: 0.9,         // Repulsion force (proportional to radius)
  // Falling snow
  fallSpeed: 1,       // Global fall speed multiplier
  wind: 0.2,          // Horizontal base drift (px/frame)
  maxParticles: 1200, // Safety cap
};

export class SnowVeil {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {Partial<typeof DEFAULTS>} [options]
   */
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = { ...DEFAULTS, ...options };

    this.isMobile = isMobileUA();
    this.dpr = Math.min(
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      this.isMobile ? 1.5 : 2
    );
    this.tierScale = this.isMobile ? 0.5 : 1;

    this.reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.w = 0;
    this.h = 0;
    this.particles = [];
    this.raf = 0;
    this.running = false;

    this.px = -9999;
    this.py = -9999;

    this._onPointer = this._onPointer.bind(this);
    this._onLeave = this._onLeave.bind(this);
    this._loop = this._loop.bind(this);

    this._ro = null;
  }

  start() {
    if (this.running) return;
    this.resize();

    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.canvas);
    } else if (typeof window !== 'undefined') {
      this._winResize = () => this.resize();
      window.addEventListener('resize', this._winResize);
    }

    const t = this.canvas;
    t.addEventListener('pointermove', this._onPointer, { passive: true });
    t.addEventListener('pointerdown', this._onPointer, { passive: true });
    t.addEventListener('pointerleave', this._onLeave, { passive: true });
    t.addEventListener('pointercancel', this._onLeave, { passive: true });

    this.running = true;

    if (this.reduceMotion) {
      this._drawStatic();
    } else {
      this.raf = requestAnimationFrame(this._loop);
    }
  }

  stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  destroy() {
    this.stop();
    if (this._ro) this._ro.disconnect();
    if (this._winResize) window.removeEventListener('resize', this._winResize);
    const t = this.canvas;
    t.removeEventListener('pointermove', this._onPointer);
    t.removeEventListener('pointerdown', this._onPointer);
    t.removeEventListener('pointerleave', this._onLeave);
    t.removeEventListener('pointercancel', this._onLeave);
    this.particles = [];
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, Math.round(rect.width));
    this.h = Math.max(1, Math.round(rect.height));

    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this._rebuild();
    if (this.reduceMotion) this._drawStatic();
  }

  _targetCount() {
    const area = this.w * this.h;
    const n = (area / 10000) * this.opts.density * this.tierScale;
    return Math.min(this.opts.maxParticles, Math.max(12, Math.round(n)));
  }

  _rebuild() {
    const target = this._targetCount();
    const arr = this.particles;
    if (arr.length > target) arr.length = target;
    while (arr.length < target) arr.push(this._spawn(true));
  }

  _spawn(anywhere) {
    const depth = 0.35 + Math.random() * 0.65;
    return {
      x: Math.random() * this.w,
      y: anywhere ? Math.random() * this.h : -8,
      depth,
      r: 0.8 + depth * 2.4,
      fall: 0.35 + depth * 1.15,
      vx: (Math.random() - 0.5) * 0.4,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.005 + Math.random() * 0.02,
      sway: 0.3 + depth * 0.7,
      alpha: 0.35 + depth * 0.5,
    };
  }

  setOptions(partial = {}) {
    const densityChanged =
      'density' in partial && partial.density !== this.opts.density;
    this.opts = { ...this.opts, ...partial };
    if (densityChanged) this._rebuild();
    if (this.reduceMotion) this._drawStatic();
  }

  _onPointer(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.px = e.clientX - rect.left;
    this.py = e.clientY - rect.top;
  }
  _onLeave() {
    this.px = -9999;
    this.py = -9999;
  }

  _loop() {
    if (!this.running) return;
    this._step();
    this._draw();
    this.raf = requestAnimationFrame(this._loop);
  }

  _step() {
    const { radius, force, wind } = this.opts;
    const R2 = radius * radius;
    const { w, h, px, py } = this;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];

      const dx = p.x - px;
      const dy = p.y - py;
      const d2 = dx * dx + dy * dy;
      if (d2 < R2) {
        const d = Math.sqrt(d2) || 0.0001;
        const f = (1 - d / radius) * radius * force * 0.06 * p.depth;
        p.x += (dx / d) * f;
        p.y += (dy / d) * f;
      }

      p.phase += p.phaseSpeed;
      p.y += p.fall * this.opts.fallSpeed;
      p.x += p.vx + wind + Math.sin(p.phase) * p.sway * 0.3;

      if (p.y > h + 8) {
        Object.assign(p, this._spawn(false));
        p.x = Math.random() * w;
      } else if (p.x < -12) {
        p.x = w + 12;
      } else if (p.x > w + 12) {
        p.x = -12;
      }
    }
  }

  _draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.fillStyle = this.opts.color;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawStatic() {
    this._draw();
  }
}

export default SnowVeil;
