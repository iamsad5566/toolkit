// DefogVeil — Fingertip/cloth wiping defogging particle and mask system on cold glass
//
// Pure vanilla, zero dependencies: attaches a <canvas>, fills a translucent fog layer,
// erases fog (destination-out) when cursor (or touch) moves over, and erased areas gradually re-condense (decay) back into fog over time.

const isMobileUA = () =>
  typeof navigator !== 'undefined' &&
  /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

const DEFAULTS = {
  density: 0.82,       // Fog density (0..1)
  radius: 60,          // Wiper size (px)
  decay: 0.003,        // Speed of fog re-condensation (erased opacity decay per frame)
  fogColorRGB: [225, 230, 238], // Fog color RGB
};

export class DefogVeil {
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

    this.reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.w = 0;
    this.h = 0;
    this.mask = null;
    this.mctx = null;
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
    this.mask = null;
    this.mctx = null;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, Math.round(rect.width));
    this.h = Math.max(1, Math.round(rect.height));

    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const mw = this.canvas.width;
    const mh = this.canvas.height;
    if (!this.mask) {
      this.mask = document.createElement('canvas');
      this.mctx = this.mask.getContext('2d');
      this.mask.width = mw;
      this.mask.height = mh;
    } else if (this.mask.width !== mw || this.mask.height !== mh) {
      const prev = document.createElement('canvas');
      prev.width = this.mask.width;
      prev.height = this.mask.height;
      prev.getContext('2d').drawImage(this.mask, 0, 0);
      this.mask.width = mw;
      this.mask.height = mh;
      this.mctx.drawImage(prev, 0, 0, mw, mh);
    }
    this.mctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.reduceMotion) this._drawStatic();
  }

  setOptions(partial = {}) {
    this.opts = { ...this.opts, ...partial };
    if (this.reduceMotion) this._drawStatic();
  }

  _onPointer(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (this.px !== -9999 && this.py !== -9999) {
      const dx = x - this.px;
      const dy = y - this.py;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      const stepSize = Math.max(5, this.opts.radius * 0.33);
      if (dist > stepSize) {
        const steps = Math.min(30, Math.floor(dist / stepSize));
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          this._addPoint(this.px + dx * t, this.py + dy * t);
        }
      } else {
        this._addPoint(x, y);
      }
    } else {
      this._addPoint(x, y);
    }

    this.px = x;
    this.py = y;
  }

  _onLeave() {
    this.px = -9999;
    this.py = -9999;
  }

  _addPoint(x, y) {
    if (!this.mctx) return;
    const r = this.opts.radius;
    const g = this.mctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    this.mctx.globalCompositeOperation = 'source-over';
    this.mctx.fillStyle = g;
    this.mctx.beginPath();
    this.mctx.arc(x, y, r, 0, Math.PI * 2);
    this.mctx.fill();
  }

  _loop() {
    if (!this.running) return;
    this._step();
    this._draw();
    this.raf = requestAnimationFrame(this._loop);
  }

  _step() {
    if (!this.mctx) return;
    this.mctx.setTransform(1, 0, 0, 1, 0, 0);
    this.mctx.globalCompositeOperation = 'destination-out';
    this.mctx.fillStyle = `rgba(0,0,0,${this.opts.decay})`;
    this.mctx.fillRect(0, 0, this.mask.width, this.mask.height);
    this.mctx.globalCompositeOperation = 'source-over';
    this.mctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  _draw() {
    const ctx = this.ctx;

    ctx.clearRect(0, 0, this.w, this.h);

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(${this.opts.fogColorRGB.join(',')}, ${this.opts.density})`;
    ctx.fillRect(0, 0, this.w, this.h);

    if (this.mask) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(this.mask, 0, 0, this.w, this.h);
    }

    ctx.globalCompositeOperation = 'source-over';
  }

  _drawStatic() {
    this._draw();
  }
}

export default DefogVeil;
