// WiperVeil — Rainy windshield + dual wipers from in-car perspective.
//
// Pure vanilla, zero dependencies. Single <canvas> layering 3 things:
//   1. Realistic rainy night highway background (driving on right, large vehicle, no road reflection, enhanced light source halo).
//   2. Rain streaks, water droplets, flowing drops and trails on glass, no heavy fog, realistically affected by rain intensity.
//   3. Dual wipers (realistic sedan wiper system), extending beyond screen boundary, wiping from flat resting position at bottom-right to top-left.

const isMobileUA = () =>
  typeof navigator !== 'undefined' &&
  /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

const DEFAULTS = {
  rain: 0.5,        // Rain intensity (0..1): droplet/water film density, rewetting speed
  speed: 0.5,       // Vehicle speed (0..1): highway forward speed
  wiperSpeed: 0.045,// Wiper swing speed
  decay: 0.02,      // Glass rewetting rate (mask fade-back ratio per frame)
};

export class WiperVeil {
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
    this.film = null;
    this.fctx = null;

    this.dashes = [];
    this.props = [];
    this.drops = [];
    this.staticDroplets = [];
    this.oncomingCars = [];
    this.carAhead = null;
    this._sceneReady = false;

    this.wiperT = -Math.PI / 2;
    this.lastWiperT = -Math.PI / 2;

    this.raf = 0;
    this.running = false;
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

    this.running = true;
    if (this.reduceMotion) this._drawStatic();
    else this.raf = requestAnimationFrame(this._loop);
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
    this.mask = this.mctx = this.film = this.fctx = null;
    this.dashes = this.props = this.drops = this.staticDroplets = this.oncomingCars = [];
    this.carAhead = null;
  }

  setOptions(partial = {}) {
    this.opts = { ...this.opts, ...partial };
    if (this.reduceMotion) this._drawStatic();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, Math.round(rect.width));
    this.h = Math.max(1, Math.round(rect.height));
    const pw = Math.round(this.w * this.dpr);
    const ph = Math.round(this.h * this.dpr);

    this.canvas.width = pw;
    this.canvas.height = ph;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (!this.mask) {
      this.mask = document.createElement('canvas');
      this.mctx = this.mask.getContext('2d');
      this.mask.width = pw;
      this.mask.height = ph;
    } else if (this.mask.width !== pw || this.mask.height !== ph) {
      const prev = document.createElement('canvas');
      prev.width = this.mask.width;
      prev.height = this.mask.height;
      prev.getContext('2d').drawImage(this.mask, 0, 0);
      this.mask.width = pw;
      this.mask.height = ph;
      this.mctx.drawImage(prev, 0, 0, pw, ph);
    }
    if (!this.film) {
      this.film = document.createElement('canvas');
      this.fctx = this.film.getContext('2d');
    }
    this.film.width = pw;
    this.film.height = ph;
    this.mctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.fctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this._initScene();
    if (this.reduceMotion) this._drawStatic();
  }

  _initScene() {
    if (this._sceneReady) return;
    this.dashes = [];
    for (let i = 0; i < 16; i++) this.dashes.push({ z: i / 16 });
    
    this.props = [];
    const n = this.isMobile ? 12 : 22;
    for (let i = 0; i < n; i++) this.props.push(this._spawnProp(Math.random()));
    this.props.sort((a, b) => a.z - b.z);

    this.staticDroplets = [];
    const numStatic = this.isMobile ? 550 : 1200;
    for (let i = 0; i < numStatic; i++) {
      this.staticDroplets.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.6 + Math.pow(Math.random(), 3) * 2.2,
        threshold: Math.random(),
      });
    }

    this.oncomingCars = [];
    this.carAhead = {
      z: 0.52,
      wobble: Math.random() * 100,
      xDrift: 0
    };

    this._sceneReady = true;
  }

  _spawnProp(z) {
    const t = Math.random();
    return {
      z,
      side: Math.random() < 0.5 ? -1 : 1,
      type: t < 0.45 ? 'streetlight' : 'tree',
      lo: 1.15 + Math.random() * 0.35,
      hj: 0.85 + Math.random() * 0.35,
    };
  }

  _persp(z) {
    const horizonY = this.h * 0.44;
    const p = Math.pow(z, 1.8);
    return {
      p,
      y: horizonY + (this.h - horizonY) * p,
      halfW: this.w * (0.018 + 0.92 * p),
      cx: this.w / 2,
      horizonY,
    };
  }

  _loop() {
    if (!this.running) return;
    this._step();
    this._draw();
    this.raf = requestAnimationFrame(this._loop);
  }

  _step() {
    const { rain, speed, wiperSpeed, decay } = this.opts;
    const adv = 0.0025 + speed * 0.016;

    for (const d of this.dashes) {
      d.z += adv;
      if (d.z > 1) d.z -= 1;
    }
    let resorted = false;
    for (const pr of this.props) {
      pr.z += adv;
      if (pr.z > 1) { Object.assign(pr, this._spawnProp(pr.z - 1)); resorted = true; }
    }
    if (resorted) this.props.sort((a, b) => a.z - b.z);

    this.lastWiperT = this.wiperT;
    this.wiperT += wiperSpeed;
    this._stampWiper();

    this._decayMask(decay * (0.08 + rain * 0.35));

    if (this.carAhead) {
      this.carAhead.wobble += 0.005;
      this.carAhead.z = 0.52 + Math.sin(this.carAhead.wobble * 1.1) * 0.09;
      this.carAhead.xDrift = Math.sin(this.carAhead.wobble * 0.65) * 0.05;
    }

    const spawnChance = 0.004 + rain * 0.008;
    if (Math.random() < spawnChance && this.oncomingCars.length < 3) {
      this.oncomingCars.push({
        z: 0.01,
        speed: 0.012 + Math.random() * 0.008,
      });
    }

    for (let i = this.oncomingCars.length - 1; i >= 0; i--) {
      const car = this.oncomingCars[i];
      car.z += (car.speed + speed * 0.01) * (1 + car.z * 1.6);
      if (car.z > 1.0) {
        this.oncomingCars.splice(i, 1);
      }
    }

    const maxDrops = this.isMobile ? 120 : 250;
    const dropSpawnProb = rain * 0.8;
    if (Math.random() < dropSpawnProb && this.drops.length < maxDrops) {
      this.drops.push({
        x: Math.random() * this.w,
        y: Math.random() * this.h * 0.95,
        r: 1.2 + Math.random() * (1.8 + rain * 4.5),
        vy: 0,
        path: [],
      });
    }

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      if (d.r > 3.0) {
        d.vy += 0.03 + rain * 0.03 + speed * 0.01;
        d.x += Math.sin(d.y * 0.06) * 0.25;
        d.y += d.vy;
        d.path.push({ x: d.x, y: d.y });
        if (d.path.length > 20) d.path.shift();

        if (this.mctx) {
          this.mctx.globalCompositeOperation = 'destination-out';
          this.mctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
          this.mctx.beginPath();
          this.mctx.arc(d.x, d.y, d.r * 1.5, 0, Math.PI * 2);
          this.mctx.fill();
        }
      } else {
        d.y += 0.03 + rain * 0.02;
      }
      if (d.y > this.h + 10) this.drops.splice(i, 1);
    }
  }

  _stampWiper() {
    const { w, h } = this;
    const fromPhase = (Math.sin(this.lastWiperT) + 1) / 2;
    const toPhase = (Math.sin(this.wiperT) + 1) / 2;
    const steps = Math.max(1, Math.ceil(Math.abs(toPhase - fromPhase) / 0.02));

    const m = this.mctx;
    m.globalCompositeOperation = 'source-over';
    m.strokeStyle = 'rgba(255, 255, 255, 1)';
    m.lineCap = 'round';

    const pivotX1 = w * 0.22;
    const pivotY1 = h * 1.08;
    const len1 = h * 1.35;
    const thetaStart1 = 0.05;
    const thetaEnd1 = 1.95;

    const pivotX2 = w * 0.58;
    const pivotY2 = h * 1.08;
    const len2 = h * 1.15;
    const thetaStart2 = 0.05;
    const thetaEnd2 = 1.70;

    for (let i = 0; i <= steps; i++) {
      const p = fromPhase + (toPhase - fromPhase) * (i / steps);

      const theta1 = thetaStart1 + p * (thetaEnd1 - thetaStart1);
      m.lineWidth = len1 * 0.125;
      m.beginPath();
      m.moveTo(pivotX1, pivotY1);
      m.lineTo(pivotX1 + len1 * Math.cos(theta1), pivotY1 - len1 * Math.sin(theta1));
      m.stroke();

      const theta2 = thetaStart2 + p * (thetaEnd2 - thetaStart2);
      m.lineWidth = len2 * 0.12;
      m.beginPath();
      m.moveTo(pivotX2, pivotY2);
      m.lineTo(pivotX2 + len2 * Math.cos(theta2), pivotY2 - len2 * Math.sin(theta2));
      m.stroke();
    }
  }

  _decayMask(amount) {
    const m = this.mctx;
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalCompositeOperation = 'destination-out';
    m.fillStyle = `rgba(0,0,0,${Math.min(0.5, amount)})`;
    m.fillRect(0, 0, this.mask.width, this.mask.height);
    m.globalCompositeOperation = 'source-over';
    m.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  _draw() {
    const ctx = this.ctx;
    const { w, h } = this;

    this._drawRoad(ctx);
    this._drawFilm();

    this.fctx.save();
    this.fctx.setTransform(1, 0, 0, 1, 0, 0);
    this.fctx.globalCompositeOperation = 'destination-out';
    this.fctx.drawImage(this.mask, 0, 0);
    this.fctx.restore();

    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.film, 0, 0, w, h);

    this._drawWiper(ctx);
  }

  _drawRoad(ctx) {
    const { w, h } = this;
    const horizonY = h * 0.44;
    const cx = w / 2;

    let sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, '#090b12');
    sky.addColorStop(1, '#191f2c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizonY + 1);

    ctx.fillStyle = 'rgba(10, 14, 24, 0.28)';
    for (let i = 0; i < 4; i++) {
      const cxCloud = (i * 0.3) * w;
      const cyCloud = horizonY * 0.35;
      const rxCloud = w * 0.25;
      const ryCloud = horizonY * 0.4;
      ctx.beginPath();
      ctx.ellipse(cxCloud, cyCloud, rxCloud, ryCloud, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#0f121b';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    const seg = 10;
    for (let i = 0; i <= seg; i++) {
      const x = (w * i) / seg;
      const bump = Math.sin(i * 1.3) * 14 + Math.sin(i * 0.5) * 6;
      ctx.lineTo(x, horizonY - 14 - Math.abs(bump));
    }
    ctx.lineTo(w, horizonY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0b0c12';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let i = 0; i <= seg; i++) {
      const x = (w * i) / seg;
      const bump = Math.sin(i * 2.2 + 1.2) * 8 + Math.cos(i * 0.7) * 4;
      ctx.lineTo(x, horizonY - 7 - Math.abs(bump));
    }
    ctx.lineTo(w, horizonY);
    ctx.closePath();
    ctx.fill();

    const blink = Date.now() * 0.003;
    ctx.fillStyle = Math.sin(blink) > 0 ? 'rgba(255, 45, 45, 0.85)' : 'rgba(255, 45, 45, 0.2)';
    ctx.beginPath();
    ctx.arc(w * 0.16, horizonY - 15, 1.2, 0, Math.PI * 2);
    ctx.arc(w * 0.82, horizonY - 21, 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = Math.sin(blink + 1.2) > 0 ? 'rgba(255, 175, 45, 0.8)' : 'rgba(255, 175, 45, 0.15)';
    ctx.beginPath();
    ctx.arc(w * 0.38, horizonY - 11, 1.0, 0, Math.PI * 2);
    ctx.arc(w * 0.62, horizonY - 18, 1.0, 0, Math.PI * 2);
    ctx.fill();

    let grass = ctx.createLinearGradient(0, horizonY, 0, h);
    grass.addColorStop(0, '#171d18');
    grass.addColorStop(1, '#0c110d');
    ctx.fillStyle = grass;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    const topHalf = w * 0.02;
    const botHalf = w * 0.9;
    
    let road = ctx.createLinearGradient(0, horizonY, 0, h);
    road.addColorStop(0, '#1a1d21');
    road.addColorStop(0.5, '#121417');
    road.addColorStop(1, '#0a0a0c');
    ctx.fillStyle = road;
    ctx.beginPath();
    ctx.moveTo(cx - 1.3 * topHalf, horizonY);
    ctx.lineTo(cx + 0.7 * topHalf, horizonY);
    ctx.lineTo(cx + 0.7 * botHalf, h);
    ctx.lineTo(cx - 1.3 * botHalf, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(180, 185, 190, 0.22)';
    ctx.beginPath();
    ctx.moveTo(cx - 1.3 * topHalf, horizonY);
    ctx.lineTo(cx - 1.3 * topHalf - w * 0.005, horizonY);
    ctx.lineTo(cx - 1.3 * botHalf - w * 0.02, h);
    ctx.lineTo(cx - 1.3 * botHalf, h);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx + 0.7 * topHalf, horizonY);
    ctx.lineTo(cx + 0.7 * topHalf + w * 0.005, horizonY);
    ctx.lineTo(cx + 0.7 * botHalf + w * 0.02, h);
    ctx.lineTo(cx + 0.7 * botHalf, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(210, 180, 90, 0.45)';
    for (const d of this.dashes) {
      const a = this._persp(d.z);
      const b = this._persp(Math.min(1, d.z + 0.045));
      const wa = Math.max(0.6, w * 0.01 * a.p);
      const wb = Math.max(0.6, w * 0.01 * b.p);

      const cxLineA = cx - a.halfW * 0.3;
      const cxLineB = cx - b.halfW * 0.3;

      ctx.beginPath();
      ctx.moveTo(cxLineA - wa, a.y);
      ctx.lineTo(cxLineA + wa, a.y);
      ctx.lineTo(cxLineB + wb, b.y);
      ctx.lineTo(cxLineB - wb, b.y);
      ctx.closePath();
      ctx.fill();
    }

    for (const pr of this.props) {
      const a = this._persp(pr.z);
      const roadCx = cx - a.halfW * 0.3;
      const x = roadCx + pr.side * a.halfW * pr.lo;
      if (x < -60 || x > w + 60) continue;
      const s = a.p;

      if (pr.type === 'streetlight') {
        const ph = h * 0.55 * s * pr.hj;
        const pw2 = Math.max(1, w * 0.005 * s);
        
        ctx.fillStyle = '#0c0d10';
        ctx.fillRect(x - pw2 / 2, a.y - ph, pw2, ph);

        const armLen = w * 0.055 * s;
        const xLight = x - pr.side * armLen;
        ctx.strokeStyle = '#0c0d10';
        ctx.lineWidth = Math.max(1, pw2 * 0.7);
        ctx.beginPath();
        ctx.moveTo(x, a.y - ph);
        ctx.quadraticCurveTo(x - pr.side * armLen * 0.5, a.y - ph * 1.04, xLight, a.y - ph);
        ctx.stroke();

        ctx.fillStyle = '#1c1f24';
        ctx.beginPath();
        ctx.arc(xLight, a.y - ph, Math.max(2, pw2 * 1.5), 0, Math.PI, true);
        ctx.fill();

        ctx.fillStyle = '#ffaa33';
        ctx.beginPath();
        ctx.arc(xLight, a.y - ph, Math.max(1.5, pw2 * 0.8), 0, Math.PI * 2);
        ctx.fill();

        const streetlightGlowRadius = Math.max(12, w * 0.11 * s);
        let halo = ctx.createRadialGradient(xLight, a.y - ph, 0, xLight, a.y - ph, streetlightGlowRadius);
        halo.addColorStop(0, 'rgba(255, 160, 40, 0.65)');
        halo.addColorStop(0.3, 'rgba(255, 160, 40, 0.22)');
        halo.addColorStop(1, 'rgba(255, 160, 40, 0)');
        
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(xLight, a.y - ph, streetlightGlowRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

      } else {
        const th = h * 0.46 * s * pr.hj;
        const tw = th * 0.65;

        ctx.fillStyle = '#0a0908';
        const trunkW = Math.max(1.2, tw * 0.12);
        ctx.fillRect(x - trunkW / 2, a.y - th * 0.2, trunkW, th * 0.2);

        ctx.fillStyle = '#0f1712';
        ctx.beginPath();
        ctx.moveTo(x - tw * 0.5, a.y - th * 0.2);
        ctx.lineTo(x + tw * 0.5, a.y - th * 0.2);
        ctx.lineTo(x, a.y - th * 0.58);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#0c130e';
        ctx.beginPath();
        ctx.moveTo(x - tw * 0.38, a.y - th * 0.44);
        ctx.lineTo(x + tw * 0.38, a.y - th * 0.44);
        ctx.lineTo(x, a.y - th * 0.78);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#080c09';
        ctx.beginPath();
        ctx.moveTo(x - tw * 0.25, a.y - th * 0.68);
        ctx.lineTo(x + tw * 0.25, a.y - th * 0.68);
        ctx.lineTo(x, a.y - th);
        ctx.closePath();
        ctx.fill();
      }
    }

    if (this.carAhead) {
      const a = this._persp(this.carAhead.z);
      const carX = cx + a.halfW * (0.2 + this.carAhead.xDrift);
      const carY = a.y;
      const wCar = w * 0.235 * a.p;
      const hCar = wCar * 0.62;

      if (carX > -120 && carX < w + 120) {
        ctx.fillStyle = '#08090b';
        ctx.beginPath();
        ctx.moveTo(carX - wCar * 0.49, carY - hCar * 0.08);
        ctx.lineTo(carX - wCar * 0.49, carY - hCar * 0.65);
        ctx.quadraticCurveTo(carX - wCar * 0.47, carY - hCar * 0.74, carX - wCar * 0.38, carY - hCar * 0.74);
        ctx.lineTo(carX - wCar * 0.31, carY - hCar * 1.34);
        ctx.quadraticCurveTo(carX - wCar * 0.29, carY - hCar * 1.38, carX - wCar * 0.23, carY - hCar * 1.38);
        ctx.lineTo(carX + wCar * 0.23, carY - hCar * 1.38);
        ctx.quadraticCurveTo(carX + wCar * 0.29, carY - hCar * 1.38, carX + wCar * 0.31, carY - hCar * 1.34);
        ctx.lineTo(carX + wCar * 0.38, carY - hCar * 0.74);
        ctx.quadraticCurveTo(carX + wCar * 0.47, carY - hCar * 0.74, carX + wCar * 0.49, carY - hCar * 0.65);
        ctx.lineTo(carX + wCar * 0.49, carY - hCar * 0.08);
        ctx.closePath();
        ctx.fill();

        ctx.fillRect(carX - wCar * 0.36, carY - hCar * 0.08, wCar * 0.16, hCar * 0.16);
        ctx.fillRect(carX + wCar * 0.20, carY - hCar * 0.08, wCar * 0.16, hCar * 0.16);

        ctx.fillStyle = '#08090b';
        ctx.beginPath();
        ctx.ellipse(carX - wCar * 0.46, carY - hCar * 0.82, wCar * 0.065, hCar * 0.075, -Math.PI / 10, 0, Math.PI * 2);
        ctx.ellipse(carX + wCar * 0.46, carY - hCar * 0.82, wCar * 0.065, hCar * 0.075, Math.PI / 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#010203';
        ctx.beginPath();
        ctx.moveTo(carX - wCar * 0.27, carY - hCar * 1.28);
        ctx.lineTo(carX + wCar * 0.27, carY - hCar * 1.28);
        ctx.lineTo(carX + wCar * 0.32, carY - hCar * 0.78);
        ctx.lineTo(carX - wCar * 0.32, carY - hCar * 0.78);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#030405';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(carX - wCar * 0.48, carY - hCar * 0.28);
        ctx.lineTo(carX + wCar * 0.48, carY - hCar * 0.28);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(carX - wCar * 0.31, carY - hCar * 0.72);
        ctx.lineTo(carX - wCar * 0.31, carY - hCar * 0.28);
        ctx.moveTo(carX + wCar * 0.31, carY - hCar * 0.72);
        ctx.lineTo(carX + wCar * 0.31, carY - hCar * 0.28);
        ctx.stroke();

        ctx.fillStyle = '#040506';
        ctx.fillRect(carX - wCar * 0.11, carY - hCar * 0.39, wCar * 0.22, hCar * 0.14);
        ctx.fillStyle = '#edf2f7';
        ctx.fillRect(carX - wCar * 0.09, carY - hCar * 0.37, wCar * 0.18, hCar * 0.10);
        ctx.fillStyle = '#1c1e22';
        ctx.fillRect(carX - wCar * 0.06, carY - hCar * 0.33, wCar * 0.12, 1.5);
        ctx.fillRect(carX - wCar * 0.06, carY - hCar * 0.30, wCar * 0.08, 1.5);

        ctx.fillStyle = 'rgba(220, 235, 210, 0.45)';
        ctx.fillRect(carX - wCar * 0.09, carY - hCar * 0.41, wCar * 0.18, hCar * 0.04);

        ctx.fillStyle = '#22252a';
        ctx.beginPath();
        ctx.arc(carX - wCar * 0.26, carY, wCar * 0.026, 0, Math.PI * 2);
        ctx.arc(carX + wCar * 0.26, carY, wCar * 0.026, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(carX - wCar * 0.26, carY, wCar * 0.015, 0, Math.PI * 2);
        ctx.arc(carX + wCar * 0.26, carY, wCar * 0.015, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#8a0b0b';
        ctx.fillRect(carX - wCar * 0.42, carY - hCar * 0.22, wCar * 0.08, hCar * 0.04);
        ctx.fillRect(carX + wCar * 0.34, carY - hCar * 0.22, wCar * 0.08, hCar * 0.04);

        ctx.fillStyle = '#ff1c1c';
        const rxL = carX - wCar * 0.37;
        const rxR = carX + wCar * 0.37;
        const ry = carY - hCar * 0.48;

        ctx.beginPath();
        ctx.moveTo(carX - wCar * 0.47, carY - hCar * 0.52);
        ctx.lineTo(carX - wCar * 0.28, carY - hCar * 0.52);
        ctx.lineTo(carX - wCar * 0.30, carY - hCar * 0.44);
        ctx.lineTo(carX - wCar * 0.47, carY - hCar * 0.44);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(carX + wCar * 0.28, carY - hCar * 0.52);
        ctx.lineTo(carX + wCar * 0.47, carY - hCar * 0.52);
        ctx.lineTo(carX + wCar * 0.47, carY - hCar * 0.44);
        ctx.lineTo(carX + wCar * 0.30, carY - hCar * 0.44);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ff1c1c';
        ctx.fillRect(carX - wCar * 0.09, carY - hCar * 1.31, wCar * 0.18, hCar * 0.045);

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const tailGlow = Math.max(10.0, w * 0.075 * a.p);
        
        let glowGradL = ctx.createRadialGradient(rxL, ry, 0, rxL, ry, tailGlow);
        glowGradL.addColorStop(0, 'rgba(255, 20, 20, 0.65)');
        glowGradL.addColorStop(0.3, 'rgba(255, 20, 20, 0.25)');
        glowGradL.addColorStop(1, 'rgba(255, 20, 20, 0)');
        
        let glowGradR = ctx.createRadialGradient(rxR, ry, 0, rxR, ry, tailGlow);
        glowGradR.addColorStop(0, 'rgba(255, 20, 20, 0.65)');
        glowGradR.addColorStop(0.3, 'rgba(255, 20, 20, 0.25)');
        glowGradR.addColorStop(1, 'rgba(255, 20, 20, 0)');

        let glowGradCenter = ctx.createRadialGradient(carX, carY - hCar * 1.29, 0, carX, carY - hCar * 1.29, tailGlow * 0.6);
        glowGradCenter.addColorStop(0, 'rgba(255, 20, 20, 0.52)');
        glowGradCenter.addColorStop(0.3, 'rgba(255, 20, 20, 0.16)');
        glowGradCenter.addColorStop(1, 'rgba(255, 20, 20, 0)');

        ctx.fillStyle = glowGradL;
        ctx.beginPath();
        ctx.arc(rxL, ry, tailGlow, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = glowGradR;
        ctx.beginPath();
        ctx.arc(rxR, ry, tailGlow, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = glowGradCenter;
        ctx.beginPath();
        ctx.arc(carX, carY - hCar * 1.29, tailGlow * 0.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    for (const car of this.oncomingCars) {
      const a = this._persp(car.z);
      const carX = cx - a.halfW * 0.8;
      const carY = a.y;
      const wCar = w * 0.075 * a.p;
      const hCar = wCar * 0.65;
      const rxL = carX - wCar * 0.3;
      const rxR = carX + wCar * 0.3;

      if (carX > -50 && carX < w + 50) {
        ctx.fillStyle = '#080a0d';
        ctx.beginPath();
        ctx.rect(carX - wCar / 2, carY - hCar, wCar, hCar * 0.72);
        ctx.rect(carX - wCar * 0.35, carY - hCar * 1.4, wCar * 0.7, hCar * 0.68);
        ctx.fill();

        ctx.fillStyle = '#ffffed';
        ctx.beginPath();
        ctx.arc(rxL, carY - hCar * 0.45, Math.max(1.5, wCar * 0.12), 0, Math.PI * 2);
        ctx.arc(rxR, carY - hCar * 0.45, Math.max(1.5, wCar * 0.12), 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const glowRadius = Math.max(12, w * 0.08 * a.p);
        
        let glowGradL = ctx.createRadialGradient(rxL, carY - hCar * 0.45, 0, rxL, carY - hCar * 0.45, glowRadius);
        glowGradL.addColorStop(0, 'rgba(255, 253, 226, 0.55)');
        glowGradL.addColorStop(0.3, 'rgba(255, 253, 226, 0.2)');
        glowGradL.addColorStop(1, 'rgba(255, 253, 226, 0)');

        let glowGradR = ctx.createRadialGradient(rxR, carY - hCar * 0.45, 0, rxR, carY - hCar * 0.45, glowRadius);
        glowGradR.addColorStop(0, 'rgba(255, 253, 226, 0.55)');
        glowGradR.addColorStop(0.3, 'rgba(255, 253, 226, 0.2)');
        glowGradR.addColorStop(1, 'rgba(255, 253, 226, 0)');

        ctx.fillStyle = glowGradL;
        ctx.beginPath();
        ctx.arc(rxL, carY - hCar * 0.45, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = glowGradR;
        ctx.beginPath();
        ctx.arc(rxR, carY - hCar * 0.45, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        if (car.z > 0.75 && car.z < 0.95) {
          const flashIntensity = (1 - Math.abs(car.z - 0.85) / 0.1) * 0.075;
          if (flashIntensity > 0) {
            ctx.fillStyle = `rgba(255, 252, 235, ${flashIntensity})`;
            ctx.fillRect(0, 0, w, h);
          }
        }
      }
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 0.85;
    const numRain = 40 + Math.floor(this.opts.rain * 70);
    for (let i = 0; i < numRain; i++) {
      const rx = (Math.sin(i * 876.5) * 0.5 + 0.5) * w;
      const ry = ((i * 123.4 + Date.now() * 0.35) % h);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 22);
      ctx.stroke();
    }
  }

  _drawFilm() {
    const f = this.fctx;
    const { w, h, opts } = this;
    f.clearRect(0, 0, w, h);

    f.globalCompositeOperation = 'source-over';
    f.fillStyle = 'rgba(20, 26, 36, 0.04)';
    f.fillRect(0, 0, w, h);

    f.fillStyle = 'rgba(230, 240, 255, 0.28)';
    for (const d of this.staticDroplets) {
      if (d.threshold > opts.rain) continue;
      const dx = d.x * w;
      const dy = d.y * h;
      const dr = d.r;

      f.beginPath();
      f.arc(dx, dy, dr, 0, Math.PI * 2);
      f.fill();

      if (dr > 1.8) {
        f.fillStyle = 'rgba(255, 255, 255, 0.55)';
        f.beginPath();
        f.arc(dx - dr * 0.35, dy - dr * 0.35, dr * 0.3, 0, Math.PI * 2);
        f.fill();
        f.fillStyle = 'rgba(230, 240, 255, 0.28)';
      }
    }

    for (const d of this.drops) {
      if (d.r > 3.0 && d.path && d.path.length > 1) {
        f.beginPath();
        f.moveTo(d.path[0].x, d.path[0].y);
        for (let j = 1; j < d.path.length; j++) {
          f.lineTo(d.path[j].x, d.path[j].y);
        }
        f.strokeStyle = `rgba(235, 245, 255, ${0.08 + opts.rain * 0.12})`;
        f.lineWidth = d.r * 0.7;
        f.lineCap = 'round';
        f.lineJoin = 'round';
        f.stroke();
      }
    }

    for (const d of this.drops) {
      const g = f.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.3, 0, d.x, d.y, d.r);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
      g.addColorStop(0.55, 'rgba(215, 230, 250, 0.36)');
      g.addColorStop(1, 'rgba(100, 120, 140, 0.08)');
      f.fillStyle = g;
      f.beginPath();
      f.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      f.fill();
    }
  }

  _drawWiper(ctx) {
    const { w, h } = this;
    const phase = (Math.sin(this.wiperT) + 1) / 2;

    const pivotX1 = w * 0.22;
    const pivotY1 = h * 1.08;
    const len1 = h * 1.35;
    const thetaStart1 = 0.05;
    const thetaEnd1 = 1.95;
    const theta1 = thetaStart1 + phase * (thetaEnd1 - thetaStart1);
    this._drawSingleWiper(ctx, pivotX1, pivotY1, len1, theta1);

    const pivotX2 = w * 0.58;
    const pivotY2 = h * 1.08;
    const len2 = h * 1.15;
    const thetaStart2 = 0.05;
    const thetaEnd2 = 1.70;
    const theta2 = thetaStart2 + phase * (thetaEnd2 - thetaStart2);
    this._drawSingleWiper(ctx, pivotX2, pivotY2, len2, theta2);
  }

  _drawSingleWiper(ctx, px, py, len, theta) {
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    const jointX = px + len * 0.45 * cosT;
    const jointY = py - len * 0.45 * sinT;

    const bladeStartX = px + len * 0.32 * cosT;
    const bladeStartY = py - len * 0.32 * sinT;
    const bladeEndX = px + len * 0.98 * cosT;
    const bladeEndY = py - len * 0.98 * sinT;

    ctx.save();
    ctx.lineCap = 'round';

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(bladeStartX + 3, bladeStartY + 4);
    ctx.lineTo(bladeEndX + 3, bladeEndY + 4);
    ctx.stroke();

    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(px + 2, py + 3);
    ctx.lineTo(jointX + 2, jointY + 3);
    ctx.stroke();

    ctx.strokeStyle = '#0a0b0d';
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(bladeStartX, bladeStartY);
    ctx.lineTo(bladeEndX, bladeEndY);
    ctx.stroke();

    ctx.strokeStyle = '#20232a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(bladeStartX, bladeStartY);
    ctx.lineTo(bladeEndX, bladeEndY);
    ctx.stroke();

    ctx.strokeStyle = '#15181e';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(jointX, jointY);
    ctx.stroke();

    ctx.strokeStyle = '#4e5663';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px - 1.2 * sinT, py - 1.2 * cosT);
    ctx.lineTo(jointX - 1.2 * sinT, jointY - 1.2 * cosT);
    ctx.stroke();

    ctx.fillStyle = '#060708';
    ctx.beginPath();
    ctx.arc(px, py, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a4049';
    ctx.beginPath();
    ctx.arc(px - 2, py - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawStatic() {
    this.wiperT = -Math.PI / 2;
    this.lastWiperT = -Math.PI / 2;
    this._stampWiper();
    this._decayMask(0);

    for (let i = 0; i < 60; i++) {
      this.drops.push({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        r: 1 + Math.random() * 3,
        vy: 0,
        path: []
      });
    }
    this._draw();
  }
}

export default WiperVeil;
