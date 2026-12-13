import type { FiveElement } from '@/utils/baziCalculator';

export type ElementRatios = Record<FiveElement, number>;

export interface HeroParticleEngineOptions {
  canvas: HTMLCanvasElement;
  initialRatios: ElementRatios;
  seed?: number;
  debugSolo?: FiveElement | null;
  skipIntro?: boolean;
  onFirstFrame?: () => void;
}

/** Warm charcoal-obsidian ground (never pure #000, never blue/purple) */
export const HERO_BG_HEX = '#0E0D0B';

/**
 * High-contrast (>= 4:1 on #0E0D0B), restrained mineral palette.
 * Zero neon, zero bloom, zero starfield glints.
 */
export const ELEMENT_PARTICLE_COLORS: Record<
  FiveElement,
  { primary: string; secondary: string; accent: string; rgb: [number, number, number] }
> = {
  Wood: {
    primary: '#78BC8E',
    secondary: '#9ED6B0',
    accent: '#548C67',
    rgb: [120, 188, 142],
  },
  Fire: {
    primary: '#EB7B58',
    secondary: '#F7AF86',
    accent: '#9E9087',
    rgb: [235, 123, 88],
  },
  Earth: {
    primary: '#DEB982',
    secondary: '#BA945E',
    accent: '#F2E0BD',
    rgb: [222, 185, 130],
  },
  Metal: {
    primary: '#C4CBD4',
    secondary: '#8F98A4',
    accent: '#E9EEF5',
    rgb: [196, 203, 212],
  },
  Water: {
    primary: '#6DA2C8',
    secondary: '#93C0E0',
    accent: '#497596',
    rgb: [109, 162, 200],
  },
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

interface WoodBranch {
  points: Array<{ x: number; y: number }>;
  angle: number;
  speed: number;
  maxLen: number;
  width: number;
  subBranches: Array<{
    points: Array<{ x: number; y: number }>;
    angle: number;
    speed: number;
    maxLen: number;
    width: number;
  }>;
  hasForked: boolean;
}

interface WoodFiber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  points: Array<{ x: number; y: number }>;
  branches: WoodBranch[];
  angle: number;
  speed: number;
  maxLen: number;
  age: number;
  maxAge: number;
  width: number;
  swayPhase: number;
  swayFreq: number;
  branchCount: number;
  alpha: number;
}

interface FireEmber {
  x: number;
  y: number;
  trail: Array<{ x: number; y: number }>;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  driftPhase: number;
  flickerSpeed: number;
  isAsh: boolean;
}

interface EarthGrain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  tone: number;
  settled: boolean;
  settleTimer: number;
  alpha: number;
}

interface MetalSliver {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  width: number;
  angle: number;
  angularVel: number;
  sheenPhase: number;
  sheenSpeed: number;
  alpha: number;
  shapeSeed: number;
}

/** Organic sumi-ink plume sub-puff (replaces neat concentric contour rings) */
interface InkPlumeLobe {
  offsetAngle: number;
  driftDist: number;
  radiusScale: number;
  aspect: number;
  rot: number;
  density: number;
}

interface InkTendril {
  angle: number;
  lengthScale: number;
  curve: number;
  width: number;
  alphaScale: number;
}

interface WaterInkDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  growSpeed: number;
  life: number;
  maxLife: number; // Strictly 6-8 seconds before fading out cleanly
  lobes: InkPlumeLobe[];
  tendrils: InkTendril[];
}

interface PointerState {
  active: boolean;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
}

const INTRO_STAGGER: Record<FiveElement, number> = {
  Water: 0.0,
  Wood: 0.44,
  Fire: 0.88,
  Earth: 1.32,
  Metal: 1.76,
};

/**
 * Tactile Five-Element Canvas 2D Engine (Round 2 Balanced Edition).
 * - Strict cap of 6-8 Water ink plumes (each fades out in 6-8s, zero blue fog buildup).
 * - Organic irregular diffusing ink-in-water plumes (zero concentric contour rings).
 * - Zero star/cross sparkles on Metal (uses cold swept metallic sheen across angular facets).
 * - True proportional visual dominance across live & personal birthday states (count, scale, dune height, ambient tone).
 */
export class HeroParticleEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1440;
  private height = 840;
  private dpr = 1;
  private isMobile = false;
  private frameIntervalMs = 16.6;
  private lastFrameTs = 0;
  private rafId: number | null = null;
  private paused = false;
  private destroyed = false;
  private rng: () => number;

  private currentRatios: ElementRatios;
  private fromRatios: ElementRatios;
  private targetRatios: ElementRatios;
  private morphStartTs = 0;
  private morphDurationMs = 0;
  private morphPulse = 0;

  private introElapsed = 0;
  private introComplete = false;
  private elementReveal: Record<FiveElement, number> = {
    Wood: 1,
    Fire: 1,
    Earth: 1,
    Metal: 1,
    Water: 1,
  };

  private debugSolo: FiveElement | null = null;

  private woods: WoodFiber[] = [];
  private fires: FireEmber[] = [];
  private earths: EarthGrain[] = [];
  private metals: MetalSliver[] = [];
  private waters: WaterInkDrop[] = [];

  private duneBins = 128;
  private duneHeights: Float32Array = new Float32Array(128);
  private duneTargetHeights: Float32Array = new Float32Array(128);
  /** Pre-rendered offscreen feathered sumi-ink stamp (0 gradient allocations per frame!) */
  private inkStamp: HTMLCanvasElement;
  private cachedAmbientKey = '';
  private cachedAmbientGrad: CanvasGradient | null = null;

  private pointer: PointerState = {
    active: false,
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0,
    vx: 0,
    vy: 0,
  };

  private resizeObserver: ResizeObserver | null = null;
  private visibilityHandler: () => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerLeaveBound: () => void;
  private onTouchMoveBound: (e: TouchEvent) => void;
  private onTouchEndBound: () => void;
  private onFirstFrame?: () => void;
  private firstFrameFired = false;

  constructor(options: HeroParticleEngineOptions) {
    this.canvas = options.canvas;
    const context = this.canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = context;
    this.rng = mulberry32(options.seed ?? 20261211);
    this.currentRatios = { ...options.initialRatios };
    this.fromRatios = { ...options.initialRatios };
    this.targetRatios = { ...options.initialRatios };
    this.debugSolo = options.debugSolo ?? null;
    this.onFirstFrame = options.onFirstFrame;
    this.inkStamp = this.createInkStamp();

    this.resize();
    this.computeDuneTargets();

    const runIntro = !options.skipIntro && !this.debugSolo;
    if (runIntro) {
      this.introComplete = false;
      this.introElapsed = 0;
      this.elementReveal = { Water: 0.14, Wood: 0, Fire: 0, Earth: 0, Metal: 0 };
      this.duneHeights.fill(0);
      this.syncParticleQuotas(true);
      const introPrewarm = this.isMobile ? 6 : 16;
      for (let i = 0; i < introPrewarm; i++) {
        this.stepPhysics(1 / 30, true);
      }
    } else {
      this.introComplete = true;
      this.introElapsed = 4.0;
      this.elementReveal = { Water: 1, Wood: 1, Fire: 1, Earth: 1, Metal: 1 };
      this.duneHeights.set(this.duneTargetHeights);
      this.syncParticleQuotas(true);
      const prewarmTicks = this.isMobile ? 28 : 96;
      for (let i = 0; i < prewarmTicks; i++) {
        this.stepPhysics(1 / 30, false);
      }
    }

    this.onPointerMoveBound = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = this.canvas.getBoundingClientRect();
      this.updatePointer(e.clientX - rect.left, e.clientY - rect.top);
    };
    this.onPointerLeaveBound = () => {
      this.pointer.active = false;
    };
    this.onTouchMoveBound = (e: TouchEvent) => {
      if (!e.touches.length) return;
      const rect = this.canvas.getBoundingClientRect();
      const t = e.touches[0];
      this.updatePointer(t.clientX - rect.left, t.clientY - rect.top);
    };
    this.onTouchEndBound = () => {
      this.pointer.active = false;
    };

    window.addEventListener('pointermove', this.onPointerMoveBound, { passive: true });
    window.addEventListener('pointerleave', this.onPointerLeaveBound, { passive: true });
    this.canvas.addEventListener('touchmove', this.onTouchMoveBound, { passive: true });
    this.canvas.addEventListener('touchend', this.onTouchEndBound, { passive: true });
    this.canvas.addEventListener('touchcancel', this.onTouchEndBound, { passive: true });

    this.visibilityHandler = () => {
      if (document.hidden) this.pause();
      else this.resume();
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas);
    }
  }

  /** Pre-render one soft feathered sumi-ink cloud stamp once (avoids 50+ radial gradients/frame) */
  private createInkStamp(): HTMLCanvasElement {
    const size = 160;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    if (g) {
      const half = size / 2;
      const grad = g.createRadialGradient(half, half, size * 0.04, half, half, half);
      grad.addColorStop(0, 'rgba(147, 192, 224, 0.42)');
      grad.addColorStop(0.38, 'rgba(109, 162, 200, 0.32)');
      grad.addColorStop(0.68, 'rgba(73, 117, 150, 0.16)');
      grad.addColorStop(0.88, 'rgba(54, 92, 120, 0.05)');
      grad.addColorStop(1, 'rgba(14, 13, 11, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
    }
    return c;
  }

  /** Biased horizontal sampler concentrating visual weight in center & right 60% */
  private sampleSubjectX(): number {
    if (this.isMobile) {
      return this.width * (0.06 + this.rng() * 0.88);
    }
    if (this.rng() < 0.72) {
      return this.width * (0.35 + this.rng() * 0.62);
    }
    return this.width * (0.04 + this.rng() * 0.35);
  }

  private updatePointer(x: number, y: number) {
    if (!this.pointer.active) {
      this.pointer.prevX = x;
      this.pointer.prevY = y;
    } else {
      this.pointer.prevX = this.pointer.x;
      this.pointer.prevY = this.pointer.y;
    }
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.vx = clamp(x - this.pointer.prevX, -32, 32);
    this.pointer.vy = clamp(y - this.pointer.prevY, -32, 32);
    this.pointer.active = true;
  }

  public resize() {
    const rect = this.canvas.getBoundingClientRect();
    const nextW = Math.max(320, Math.round(rect.width || window.innerWidth));
    const nextH = Math.max(460, Math.round(rect.height || window.innerHeight));

    const lowCores =
      typeof navigator !== 'undefined' &&
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency <= 4;
    this.isMobile = nextW < 768 || lowCores;
    this.dpr = this.isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.frameIntervalMs = this.isMobile ? 42 : 16.6;

    if (
      this.width !== nextW ||
      this.height !== nextH ||
      this.canvas.width !== Math.round(nextW * this.dpr)
    ) {
      this.width = nextW;
      this.height = nextH;
      this.canvas.width = Math.round(nextW * this.dpr);
      this.canvas.height = Math.round(nextH * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.computeDuneTargets();
      if (this.introComplete) {
        this.duneHeights.set(this.duneTargetHeights);
      }
      this.syncParticleQuotas(false);
    }
  }

  public getDominantElement(): FiveElement {
    if (this.debugSolo) return this.debugSolo;
    const order: FiveElement[] = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
    let best: FiveElement = 'Water';
    let bestVal = -1;
    for (const el of order) {
      if (this.currentRatios[el] > bestVal) {
        bestVal = this.currentRatios[el];
        best = el;
      }
    }
    return best;
  }

  /** Element visual size boost strictly proportional to its current share */
  private getElementScaleFactor(el: FiveElement): number {
    if (this.debugSolo) return 1.15;
    const pct = this.currentRatios[el];
    // Low (<10%) -> 0.72x subtle; high (~40%+) -> 1.32x unmistakably dominant
    return clamp(0.68 + (pct / 100) * 1.45, 0.7, 1.38);
  }

  /**
   * Click interaction: drops a fresh ink plume (respecting strict 8-drop cap)
   * or bursts a cluster of the currently dominant element at (x, y).
   */
  public triggerClickBurst(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x > this.width || y > this.height) return;

    const dom = this.getDominantElement();
    if (dom === 'Water') {
      const drop = this.spawnWater(false, x, y);
      drop.maxRadius *= 1.18;
      this.waters.push(drop);
      while (this.waters.length > 8) this.waters.shift();
    } else if (dom === 'Wood') {
      for (let i = 0; i < 4; i++) {
        const f = this.spawnWood(false, x + (this.rng() - 0.5) * 48, y + (this.rng() - 0.5) * 20);
        f.speed *= 1.3;
        this.woods.push(f);
      }
      if (this.woods.length > 84) this.woods.splice(0, 4);
    } else if (dom === 'Fire') {
      for (let i = 0; i < 20; i++) {
        const e = this.spawnFire(false, x + (this.rng() - 0.5) * 34, y + (this.rng() - 0.5) * 26);
        const ang = -Math.PI / 2 + (this.rng() - 0.5) * 1.3;
        const spd = 34 + this.rng() * 54;
        e.vx = Math.cos(ang) * spd;
        e.vy = Math.sin(ang) * spd;
        e.isAsh = false;
        this.fires.push(e);
      }
      if (this.fires.length > 280) this.fires.splice(0, 20);
    } else if (dom === 'Earth') {
      for (let i = 0; i < 26; i++) {
        const g = this.spawnEarth(false, x + (this.rng() - 0.5) * 52, y + (this.rng() - 0.5) * 28);
        g.vx = (this.rng() - 0.5) * 48;
        g.vy = -12 + this.rng() * 34;
        this.earths.push(g);
      }
      if (this.earths.length > 360) this.earths.splice(0, 26);
    } else {
      for (let i = 0; i < 16; i++) {
        const m = this.spawnMetal(false, x + (this.rng() - 0.5) * 40, y + (this.rng() - 0.5) * 40);
        const ang = this.rng() * Math.PI * 2;
        const spd = 26 + this.rng() * 44;
        m.vx = Math.cos(ang) * spd;
        m.vy = Math.sin(ang) * spd;
        m.sheenPhase = Math.PI / 2;
        this.metals.push(m);
      }
      if (this.metals.length > 190) this.metals.splice(0, 16);
    }
  }

  public setRatios(nextRatios: ElementRatios, morphDurationMs = 1500) {
    this.fromRatios = { ...this.currentRatios };
    this.targetRatios = { ...nextRatios };
    this.morphStartTs = performance.now();
    this.morphDurationMs = Math.max(100, morphDurationMs);
    this.morphPulse = 1;
    this.computeDuneTargets(nextRatios);
  }

  public skipToSteadyState() {
    this.introComplete = true;
    this.introElapsed = 4.0;
    this.elementReveal = { Water: 1, Wood: 1, Fire: 1, Earth: 1, Metal: 1 };
    this.computeDuneTargets();
    this.duneHeights.set(this.duneTargetHeights);
    this.syncParticleQuotas(true);
    for (let i = 0; i < 90; i++) {
      this.stepPhysics(1 / 30, false);
    }
    this.renderFrame();
  }

  public setDebugSolo(element: FiveElement | null) {
    this.debugSolo = element;
    this.introComplete = true;
    this.introElapsed = 4.0;
    this.elementReveal = { Water: 1, Wood: 1, Fire: 1, Earth: 1, Metal: 1 };
    this.woods = [];
    this.fires = [];
    this.earths = [];
    this.metals = [];
    this.waters = [];
    this.computeDuneTargets();
    this.duneHeights.set(this.duneTargetHeights);
    this.syncParticleQuotas(true);
    for (let i = 0; i < 96; i++) {
      this.stepPhysics(1 / 30, false);
    }
    this.renderFrame();
  }

  public getEffectiveRatios(): ElementRatios {
    if (this.debugSolo) {
      return {
        Wood: this.debugSolo === 'Wood' ? 100 : 0,
        Fire: this.debugSolo === 'Fire' ? 100 : 0,
        Earth: this.debugSolo === 'Earth' ? 100 : 0,
        Metal: this.debugSolo === 'Metal' ? 100 : 0,
        Water: this.debugSolo === 'Water' ? 100 : 0,
      };
    }
    return this.currentRatios;
  }

  /**
   * Undulating Earth sand horizon scales directly with Earth's percentage!
   * Low Earth (~5%) -> low subtle ridge (~32px); High Earth (~35%+) -> tall sculpted dune (~175px).
   */
  private computeDuneTargets(ratiosOverride?: ElementRatios) {
    const r = ratiosOverride ?? this.getEffectiveRatios();
    const isSoloOther = this.debugSolo !== null && this.debugSolo !== 'Earth';
    if (isSoloOther || r.Earth <= 0) {
      this.duneTargetHeights.fill(0);
      return;
    }

    const earthFactor =
      this.debugSolo === 'Earth'
        ? 1.18
        : clamp(0.24 + Math.pow(r.Earth / 40, 0.9) * 0.95, 0.24, 1.25);
    const maxH = clamp(this.height * 0.22, 100, 195) * earthFactor;

    for (let b = 0; b < this.duneBins; b++) {
      const t = b / (this.duneBins - 1);
      const rightBias = 0.56 + 0.54 * Math.pow(t, 0.85);
      const undulation =
        0.62 +
        0.24 * Math.sin(t * Math.PI * 2.1 - 0.5) +
        0.14 * Math.cos(t * Math.PI * 4.4 + 0.7);
      this.duneTargetHeights[b] = clamp(maxH * rightBias * undulation * 0.76, 16, maxH);
    }
  }

  /**
   * Strict ratio-proportional quotas:
   * - Water is strictly capped at 6-8 ink plumes max on screen (never floods with blue fog).
   * - Dominant element gets a clear visual lead; low elements (<10%) stay genuinely sparse.
   */
  private getTargetCounts() {
    const r = this.getEffectiveRatios();
    const scale = this.isMobile ? 0.5 : 1;
    const dom = this.getDominantElement();

    // Super-linear ratio curve so 44% Fire vs 8% Wood reads immediately at a glance!
    const curve = (el: FiveElement) => {
      if (this.debugSolo) return this.debugSolo === el ? 1.4 : 0;
      const p = Math.max(0, r[el] / 100);
      if (p <= 0) return 0;
      const base = Math.pow(p, 1.25) * 2.1;
      return el === dom ? Math.max(0.75, base * 1.45) : base;
    };

    // Strict Water cap: 1..8 on desktop (1..5 on mobile), max 7 in solo mode!
    const waterMax = this.isMobile ? 5 : 8;
    const waterCount =
      this.debugSolo === 'Water'
        ? Math.min(waterMax, 7)
        : r.Water <= 0
          ? 0
          : clamp(Math.round((r.Water / 42) * waterMax), 1, waterMax);

    return {
      Wood:
        this.debugSolo === 'Wood'
          ? Math.round(58 * scale)
          : r.Wood > 0
            ? Math.max(2, Math.round(54 * curve('Wood') * scale))
            : 0,
      Fire:
        this.debugSolo === 'Fire'
          ? Math.round(220 * scale)
          : r.Fire > 0
            ? Math.max(4, Math.round(210 * curve('Fire') * scale))
            : 0,
      Earth:
        this.debugSolo === 'Earth'
          ? Math.round(310 * scale)
          : r.Earth > 0
            ? Math.max(8, Math.round(290 * curve('Earth') * scale))
            : 0,
      Metal:
        this.debugSolo === 'Metal'
          ? Math.round(155 * scale)
          : r.Metal > 0
            ? Math.max(4, Math.round(145 * curve('Metal') * scale))
            : 0,
      Water: waterCount,
    };
  }

  private syncParticleQuotas(initial: boolean) {
    const counts = this.getTargetCounts();

    while (this.woods.length < counts.Wood) this.woods.push(this.spawnWood(initial));
    if (this.woods.length > counts.Wood) this.woods.length = counts.Wood;

    while (this.fires.length < counts.Fire) this.fires.push(this.spawnFire(initial));
    if (this.fires.length > counts.Fire) this.fires.length = counts.Fire;

    while (this.earths.length < counts.Earth) this.earths.push(this.spawnEarth(initial));
    if (this.earths.length > counts.Earth) this.earths.length = counts.Earth;

    while (this.metals.length < counts.Metal) this.metals.push(this.spawnMetal(initial));
    if (this.metals.length > counts.Metal) this.metals.length = counts.Metal;

    while (this.waters.length < counts.Water) this.waters.push(this.spawnWater(initial));
    if (this.waters.length > counts.Water) this.waters.length = counts.Water;
  }

  private spawnWood(initial: boolean, customX?: number, customY?: number): WoodFiber {
    const x = customX ?? this.sampleSubjectX();
    const bin = clamp(Math.floor((x / this.width) * this.duneBins), 0, this.duneBins - 1);
    const groundY = this.height - Math.max(16, this.duneTargetHeights[bin] * 0.65);
    const y = customY ?? groundY - this.rng() * (this.height * 0.1);
    const maxAge = 10 + this.rng() * 8;
    const scale = this.getElementScaleFactor('Wood');
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      points: [{ x, y }],
      branches: [],
      angle: -Math.PI / 2 + (this.rng() - 0.5) * 0.22,
      speed: (42 + this.rng() * 30) * Math.min(1.25, scale),
      maxLen: Math.round((52 + this.rng() * 44) * Math.min(1.2, scale)),
      age: initial ? this.rng() * maxAge * 0.28 : 0,
      maxAge,
      width: clamp((1.65 + this.rng() * 1.35) * scale, 1.5, 3.3),
      swayPhase: this.rng() * Math.PI * 2,
      swayFreq: 0.65 + this.rng() * 0.8,
      branchCount: 0,
      alpha: 0.78 + this.rng() * 0.2,
    };
  }

  private spawnFire(initial: boolean, customX?: number, customY?: number): FireEmber {
    const x = customX ?? this.sampleSubjectX();
    const y =
      customY ??
      (initial
        ? this.height * (0.08 + this.rng() * 0.86)
        : this.height * (0.64 + this.rng() * 0.32));
    const maxLife = 3.8 + this.rng() * 4.4;
    const scale = this.getElementScaleFactor('Fire');
    return {
      x,
      y,
      trail: [{ x, y }],
      vx: (this.rng() - 0.5) * 22,
      vy: -(44 + this.rng() * 58),
      size: clamp((2.6 + this.rng() * 2.8) * scale, 2.2, 5.8),
      life: initial ? this.rng() * maxLife : 0,
      maxLife,
      driftPhase: this.rng() * Math.PI * 2,
      flickerSpeed: 6 + this.rng() * 7,
      isAsh: this.rng() < 0.2,
    };
  }

  private spawnEarth(initial: boolean, customX?: number, customY?: number): EarthGrain {
    const x = customX ?? (this.rng() < 0.7 ? this.sampleSubjectX() : this.width * this.rng());
    const y =
      customY ??
      (initial
        ? this.height * (0.02 + this.rng() * 0.88)
        : -6 - this.rng() * (this.height * 0.45));
    const scale = this.getElementScaleFactor('Earth');
    return {
      x,
      y,
      vx: (this.rng() - 0.5) * 10,
      vy: 28 + this.rng() * 46,
      size: clamp((2.3 + this.rng() * 2.7) * scale, 2.0, 5.4),
      tone: this.rng(),
      settled: false,
      settleTimer: 0,
      alpha: 0.8 + this.rng() * 0.18,
    };
  }

  private spawnMetal(_initial: boolean, customX?: number, customY?: number): MetalSliver {
    const x = customX ?? this.sampleSubjectX();
    const y = customY ?? this.height * (0.06 + this.rng() * 0.82);
    const scale = this.getElementScaleFactor('Metal');
    return {
      x,
      y,
      vx: (this.rng() - 0.5) * 15,
      vy: 4 + (this.rng() - 0.5) * 12,
      len: clamp((8.5 + this.rng() * 9.5) * scale, 7, 20),
      width: clamp((2.5 + this.rng() * 2.5) * scale, 2.2, 5.5),
      angle: this.rng() * Math.PI * 2,
      angularVel: (this.rng() - 0.5) * 1.55,
      sheenPhase: this.rng() * Math.PI * 2,
      sheenSpeed: 1.2 + this.rng() * 1.8,
      alpha: 0.72 + this.rng() * 0.24,
      shapeSeed: this.rng(),
    };
  }

  /**
   * Organic diffusing sumi-ink drop (6-8s lifespan, irregular drifting plumes + wisps).
   * Zero neat concentric contour rings.
   */
  private spawnWater(initial: boolean, customX?: number, customY?: number): WaterInkDrop {
    const maxLife = 6.0 + this.rng() * 2.0; // Strictly 6-8 seconds
    const life = initial ? this.rng() * maxLife * 0.75 : 0;
    const scale = this.getElementScaleFactor('Water');
    const maxRadius =
      ((this.isMobile ? 54 : 84) + this.rng() * (this.isMobile ? 40 : 62)) *
      Math.min(1.22, scale);

    // 6-8 irregular off-center ink clouds on desktop (4 on mobile to keep mobile frames < 25ms)
    const lobeCount = this.isMobile ? 4 : 6 + Math.floor(this.rng() * 3);
    const lobes: InkPlumeLobe[] = [];
    for (let i = 0; i < lobeCount; i++) {
      lobes.push({
        offsetAngle: (i / lobeCount) * Math.PI * 2 + (this.rng() - 0.5) * 0.8,
        driftDist: 0.16 + this.rng() * 0.54,
        radiusScale: 0.34 + this.rng() * 0.52,
        aspect: 0.62 + this.rng() * 0.68,
        rot: this.rng() * Math.PI,
        density: 0.11 + this.rng() * 0.14,
      });
    }

    // Irregular drifting smoky ink tendrils peeling off the plume edges
    const tendrilCount = 5 + Math.floor(this.rng() * 4);
    const tendrils: InkTendril[] = [];
    for (let i = 0; i < tendrilCount; i++) {
      tendrils.push({
        angle: this.rng() * Math.PI * 2,
        lengthScale: 0.55 + this.rng() * 0.7,
        curve: (this.rng() - 0.5) * 0.9,
        width: 1.5 + this.rng() * 3.5,
        alphaScale: 0.22 + this.rng() * 0.34,
      });
    }

    return {
      x: customX ?? this.sampleSubjectX(),
      y: customY ?? this.height * (0.12 + this.rng() * 0.66),
      vx: (this.rng() - 0.5) * 7,
      vy: (this.rng() - 0.5) * 6,
      radius: 10 + (life / maxLife) * maxRadius * 0.76,
      maxRadius,
      growSpeed: 14 + this.rng() * 14,
      life,
      maxLife,
      lobes,
      tendrils,
    };
  }

  private applyPointerWake(
    x: number,
    y: number,
    strength = 1
  ): { fx: number; fy: number } {
    if (!this.pointer.active) return { fx: 0, fy: 0 };
    const radius = this.isMobile ? 125 : 185;
    const dx = x - this.pointer.x;
    const dy = y - this.pointer.y;
    const distSq = dx * dx + dy * dy;
    if (distSq > radius * radius || distSq < 0.01) return { fx: 0, fy: 0 };
    const dist = Math.sqrt(distSq);
    const falloff = (1 - dist / radius) * (1 - dist / radius);
    const push = 18 * falloff * strength;
    const swirl = 3.0 * falloff * strength;
    return {
      fx: (dx / dist) * push + this.pointer.vx * swirl,
      fy: (dy / dist) * push + this.pointer.vy * swirl,
    };
  }

  private stepPhysics(dt: number, inIntroPrewarm: boolean) {
    if (!this.introComplete && !inIntroPrewarm) {
      this.introElapsed += dt;
      (['Water', 'Wood', 'Fire', 'Earth', 'Metal'] as FiveElement[]).forEach((el) => {
        const t = (this.introElapsed - INTRO_STAGGER[el]) / 0.5;
        this.elementReveal[el] = easeInOutCubic(clamp(t, 0, 1));
      });
      if (this.introElapsed >= 2.55) {
        this.introComplete = true;
      }
    }

    if (this.morphDurationMs > 0 && this.morphStartTs > 0) {
      const elapsed = performance.now() - this.morphStartTs;
      const t = clamp(elapsed / this.morphDurationMs, 0, 1);
      const eased = easeInOutCubic(t);
      (['Wood', 'Fire', 'Earth', 'Metal', 'Water'] as FiveElement[]).forEach((el) => {
        this.currentRatios[el] =
          this.fromRatios[el] + (this.targetRatios[el] - this.fromRatios[el]) * eased;
      });
      this.morphPulse = Math.sin(t * Math.PI);
      this.computeDuneTargets(this.currentRatios);
      this.syncParticleQuotas(false);
      if (t >= 1) {
        this.morphDurationMs = 0;
        this.morphPulse = 0;
      }
    }

    this.pointer.vx *= 0.88;
    this.pointer.vy *= 0.88;

    const cx = this.width * 0.62;
    const cy = this.height * 0.46;

    // --- WOOD ---
    if (this.elementReveal.Wood > 0.01) {
      for (let i = 0; i < this.woods.length; i++) {
        const f = this.woods[i];
        f.age += dt;
        if (f.age >= f.maxAge) {
          this.woods[i] = this.spawnWood(false);
          continue;
        }
        const wake = this.applyPointerWake(f.x, f.y, 0.9);
        f.vx = f.vx * 0.9 + wake.fx * dt * 2.4;
        f.vy = f.vy * 0.9 + wake.fy * dt * 2.4;

        if (f.points.length < f.maxLen) {
          const sway = Math.sin(f.age * f.swayFreq + f.swayPhase) * 0.22;
          const stepAngle = f.angle + sway;
          f.x += Math.cos(stepAngle) * f.speed * dt + f.vx * dt;
          f.y += Math.sin(stepAngle) * f.speed * dt + f.vy * dt;
          const last = f.points[f.points.length - 1];
          if (Math.hypot(f.x - last.x, f.y - last.y) >= 4.8) {
            f.points.push({ x: f.x, y: f.y });
          }

          const frac = f.points.length / f.maxLen;
          if ((f.branchCount === 0 && frac > 0.2) || (f.branchCount === 1 && frac > 0.46)) {
            f.branchCount += 1;
            const side = f.branchCount === 1 ? (this.rng() < 0.5 ? -1 : 1) : -1;
            for (let b = 0; b < 2; b++) {
              const dir = b === 0 ? side : -side;
              f.branches.push({
                points: [{ x: f.x, y: f.y }],
                angle: f.angle + dir * (0.38 + this.rng() * 0.3),
                speed: f.speed * 0.84,
                maxLen: 18 + Math.floor(this.rng() * 16),
                width: Math.max(1.3, f.width * 0.74),
                subBranches: [],
                hasForked: false,
              });
            }
          }
        } else {
          for (let p = 1; p < f.points.length; p++) {
            const pt = f.points[p];
            const w = this.applyPointerWake(pt.x, pt.y, 0.38);
            pt.x += w.fx * dt * 1.4;
            pt.y += w.fy * dt * 0.8;
          }
        }

        for (const br of f.branches) {
          if (br.points.length < br.maxLen) {
            const tip = br.points[br.points.length - 1];
            const nx = tip.x + Math.cos(br.angle) * br.speed * dt + f.vx * dt * 0.6;
            const ny = tip.y + Math.sin(br.angle) * br.speed * dt + f.vy * dt * 0.6;
            if (Math.hypot(nx - tip.x, ny - tip.y) >= 4.2) {
              br.points.push({ x: nx, y: ny });
            }
            if (!br.hasForked && br.points.length > Math.floor(br.maxLen * 0.55)) {
              br.hasForked = true;
              const subSide = this.rng() < 0.5 ? -1 : 1;
              br.subBranches.push({
                points: [{ x: nx, y: ny }],
                angle: br.angle + subSide * (0.35 + this.rng() * 0.22),
                speed: br.speed * 0.72,
                maxLen: 6 + Math.floor(this.rng() * 6),
                width: Math.max(1.0, br.width * 0.7),
              });
            }
          }
          for (const sub of br.subBranches) {
            if (sub.points.length < sub.maxLen) {
              const tip = sub.points[sub.points.length - 1];
              const nx = tip.x + Math.cos(sub.angle) * sub.speed * dt;
              const ny = tip.y + Math.sin(sub.angle) * sub.speed * dt;
              if (Math.hypot(nx - tip.x, ny - tip.y) >= 3.8) {
                sub.points.push({ x: nx, y: ny });
              }
            }
          }
        }
      }
    }

    // --- FIRE: clear rising ember trajectories cooling into ash ---
    if (this.elementReveal.Fire > 0.01) {
      for (let i = 0; i < this.fires.length; i++) {
        const e = this.fires[i];
        e.life += dt;
        if (e.life >= e.maxLife || e.y < -24) {
          this.fires[i] = this.spawnFire(false);
          continue;
        }
        const progress = e.life / e.maxLife;
        const wake = this.applyPointerWake(e.x, e.y, 1.35);
        const thermal = Math.sin(e.life * 2.6 + e.driftPhase) * 26;
        const buoyancy = e.isAsh || progress > 0.65 ? 0.45 : 1.15;

        if (this.morphPulse > 0.01) {
          e.vx += (cx - e.x) * 0.1 * this.morphPulse * dt;
          e.vy += (cy - e.y) * 0.1 * this.morphPulse * dt;
        }

        e.vx = e.vx * 0.92 + (thermal + wake.fx * 4.5) * dt;
        e.vy = e.vy * 0.96 + (-(28 * buoyancy) + wake.fy * 4.5) * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;

        e.trail.push({ x: e.x, y: e.y });
        if (e.trail.length > 6) e.trail.shift();
      }
    }

    // --- EARTH: settling sand + ratio-scaled horizon dune ---
    const earthReveal = this.elementReveal.Earth;
    if (earthReveal > 0.01) {
      for (let b = 0; b < this.duneBins; b++) {
        const goal = this.duneTargetHeights[b] * earthReveal;
        this.duneHeights[b] += (goal - this.duneHeights[b]) * Math.min(1, dt * 2.4);
      }

      for (let i = 0; i < this.earths.length; i++) {
        const g = this.earths[i];
        const wake = this.applyPointerWake(g.x, g.y, 1.2);

        if (g.settled) {
          g.settleTimer += dt;
          if (Math.hypot(wake.fx, wake.fy) > 2.0) {
            g.settled = false;
            g.vx = wake.fx * 5.5;
            g.vy = -Math.abs(wake.fy * 4.2) - 24;
          } else if (g.settleTimer > 3.8) {
            this.earths[i] = this.spawnEarth(false);
          }
          continue;
        }

        g.vx = g.vx * 0.94 + (wake.fx * 4.2 + Math.sin(g.y * 0.018) * 3.5) * dt;
        g.vy = Math.min(58, g.vy + 15 * dt + wake.fy * 3.2 * dt);
        g.x += g.vx * dt;
        g.y += g.vy * dt;

        if (g.x < 0) g.x += this.width;
        if (g.x > this.width) g.x -= this.width;

        const bin = clamp(Math.floor((g.x / this.width) * this.duneBins), 0, this.duneBins - 1);
        const floorY = this.height - this.duneHeights[bin];
        if (g.y >= floorY) {
          g.y = floorY + this.rng() * 4;
          g.settled = true;
          g.settleTimer = 0;
        }
      }
    }

    // --- METAL: tumbling cold angular shards with swept cool-light sheen ---
    if (this.elementReveal.Metal > 0.01) {
      for (let i = 0; i < this.metals.length; i++) {
        const m = this.metals[i];
        const wake = this.applyPointerWake(m.x, m.y, 1.3);

        if (this.morphPulse > 0.01) {
          m.vx += (cx - m.x) * 0.07 * this.morphPulse * dt;
          m.vy += (cy - m.y) * 0.07 * this.morphPulse * dt;
        }

        m.vx = m.vx * 0.95 + wake.fx * 4.2 * dt;
        m.vy = m.vy * 0.95 + wake.fy * 4.2 * dt;
        m.vx += (this.rng() - 0.5) * 1.8 * dt;
        m.vy += (4.5 - m.vy) * 0.08 * dt;

        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.angle += (m.angularVel + (wake.fx + wake.fy) * 0.05) * dt;
        m.sheenPhase += m.sheenSpeed * dt;

        if (m.x < -20) m.x = this.width + 20;
        if (m.x > this.width + 20) m.x = -20;
        if (m.y < -20) m.y = this.height + 20;
        if (m.y > this.height + 20) m.y = -20;
      }
    }

    // --- WATER: 6-8s lifespan organic dispersing ink plumes (strictly bounded) ---
    if (this.elementReveal.Water > 0.01) {
      for (let i = 0; i < this.waters.length; i++) {
        const w = this.waters[i];
        w.life += dt;
        if (w.life >= w.maxLife) {
          this.waters[i] = this.spawnWater(false);
          continue;
        }
        const wake = this.applyPointerWake(w.x, w.y, 1.0);
        w.vx = w.vx * 0.94 + wake.fx * 2.8 * dt;
        w.vy = w.vy * 0.94 + wake.fy * 2.8 * dt;
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        const remaining = Math.max(0, w.maxRadius - w.radius);
        w.radius += Math.min(w.growSpeed * dt, remaining * 0.72 * dt + 2.8 * dt);
      }
    }
  }

  public renderFrame() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // 1. Warm charcoal-obsidian ground (#0E0D0B)
    ctx.fillStyle = HERO_BG_HEX;
    ctx.fillRect(0, 0, w, h);

    // Subtle right-60% mineral tonal atmosphere driven directly by the current dominant element (cached)
    const dom = this.getDominantElement();
    const ambientKey = `${dom}:${w}x${h}:${this.isMobile ? 1 : 0}`;
    if (!this.cachedAmbientGrad || this.cachedAmbientKey !== ambientKey) {
      const domRgb = ELEMENT_PARTICLE_COLORS[dom].rgb;
      const g = ctx.createRadialGradient(
        w * (this.isMobile ? 0.54 : 0.66),
        h * 0.45,
        w * 0.05,
        w * (this.isMobile ? 0.54 : 0.66),
        h * 0.48,
        w * 0.8
      );
      g.addColorStop(0, `rgba(${domRgb[0]}, ${domRgb[1]}, ${domRgb[2]}, 0.34)`);
      g.addColorStop(0.38, 'rgba(90, 82, 70, 0.28)');
      g.addColorStop(0.75, 'rgba(52, 47, 40, 0.22)');
      g.addColorStop(1, 'rgba(22, 20, 17, 0.12)');
      this.cachedAmbientGrad = g;
      this.cachedAmbientKey = ambientKey;
    }
    ctx.fillStyle = this.cachedAmbientGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. WATER — organic dispersing sumi-ink plumes drawn via pre-rendered stamp (0 grad allocs/frame)
    const waterVis = this.elementReveal.Water;
    if (waterVis > 0.01 && this.waters.length > 0) {
      for (let i = 0; i < this.waters.length; i++) {
        const drop = this.waters[i];
        const progress = drop.life / drop.maxLife;
        const fadeIn = Math.min(1, progress * 5.0);
        const fadeOut = Math.max(0, 1 - Math.pow(progress, 1.45));
        const alpha = fadeIn * fadeOut * waterVis;
        if (alpha < 0.015) continue;

        for (const lobe of drop.lobes) {
          const dist = drop.radius * lobe.driftDist * (0.28 + progress * 1.05);
          const lx = drop.x + Math.cos(lobe.offsetAngle + progress * 0.32) * dist;
          const ly = drop.y + Math.sin(lobe.offsetAngle + progress * 0.32) * dist;
          const lr = Math.max(12, drop.radius * lobe.radiusScale * (0.78 + progress * 0.62));

          ctx.save();
          ctx.globalAlpha = clamp(alpha * lobe.density * 3.8, 0, 0.72);
          ctx.translate(lx, ly);
          ctx.rotate(lobe.rot + progress * 0.25);
          ctx.scale(1, lobe.aspect);
          ctx.drawImage(this.inkStamp, -lr, -lr, lr * 2, lr * 2);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    }

    // 3. EARTH — ratio-scaled undulating sandstone horizon + dense falling mineral sand
    const earthVis = this.elementReveal.Earth;
    if (earthVis > 0.01 && (this.earths.length > 0 || this.duneHeights[0] > 1)) {
      if (this.duneHeights[0] > 1) {
        // Back ridge for stratified depth
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let b = 0; b < this.duneBins; b++) {
          const bx = (b / (this.duneBins - 1)) * w;
          const backOffset = 14 + 10 * Math.sin((b / this.duneBins) * Math.PI * 3.1 + 1.2);
          const by = h - (this.duneHeights[b] + backOffset * earthVis);
          ctx.lineTo(bx, by);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = `rgba(174, 140, 94, ${(0.32 * earthVis).toFixed(3)})`;
        ctx.fill();

        // Primary sandstone horizon
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let b = 0; b < this.duneBins; b++) {
          const bx = (b / (this.duneBins - 1)) * w;
          const by = h - this.duneHeights[b];
          ctx.lineTo(bx, by);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        const duneGrad = ctx.createLinearGradient(0, h - 190, 0, h);
        duneGrad.addColorStop(0, `rgba(222, 185, 130, ${(0.66 * earthVis).toFixed(3)})`);
        duneGrad.addColorStop(0.55, `rgba(182, 146, 96, ${(0.76 * earthVis).toFixed(3)})`);
        duneGrad.addColorStop(1, `rgba(132, 105, 68, ${(0.84 * earthVis).toFixed(3)})`);
        ctx.fillStyle = duneGrad;
        ctx.fill();

        ctx.beginPath();
        for (let b = 0; b < this.duneBins; b++) {
          const bx = (b / (this.duneBins - 1)) * w;
          const by = h - this.duneHeights[b];
          if (b === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.strokeStyle = `rgba(242, 224, 189, ${(0.78 * earthVis).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Falling mineral sand grains (2-5px, warm sandstone & ochre)
      for (let i = 0; i < this.earths.length; i++) {
        const g = this.earths[i];
        const rgb =
          g.tone < 0.28
            ? '186, 148, 94'
            : g.tone < 0.72
              ? '222, 185, 130'
              : '242, 224, 189';
        const a = g.alpha * earthVis * (g.settled ? 0.85 : 1);
        ctx.fillStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
        ctx.fillRect(g.x - g.size * 0.5, g.y - g.size * 0.5, g.size, g.size * 0.88);
      }
    }

    // 4. WOOD — tall upward-growing fibers with visible organic forks
    const woodVis = this.elementReveal.Wood;
    if (woodVis > 0.01 && this.woods.length > 0) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < this.woods.length; i++) {
        const f = this.woods[i];
        if (f.points.length < 2) continue;
        const lifeRatio = f.age / f.maxAge;
        const fade =
          Math.min(1, lifeRatio * 4.5) * Math.max(0, 1 - Math.pow(lifeRatio, 2.6));
        const alpha = f.alpha * fade * woodVis;
        if (alpha < 0.02) continue;

        ctx.beginPath();
        ctx.moveTo(f.points[0].x, f.points[0].y);
        for (let p = 1; p < f.points.length; p++) {
          ctx.lineTo(f.points[p].x, f.points[p].y);
        }
        ctx.strokeStyle = `rgba(120, 188, 142, ${alpha.toFixed(3)})`;
        ctx.lineWidth = f.width;
        ctx.stroke();

        const tip = f.points[f.points.length - 1];
        ctx.fillStyle = `rgba(176, 222, 189, ${(alpha * 0.95).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, Math.max(1.6, f.width * 0.82), 0, Math.PI * 2);
        ctx.fill();

        for (const br of f.branches) {
          if (br.points.length < 2) continue;
          ctx.beginPath();
          ctx.moveTo(br.points[0].x, br.points[0].y);
          for (let p = 1; p < br.points.length; p++) {
            ctx.lineTo(br.points[p].x, br.points[p].y);
          }
          ctx.strokeStyle = `rgba(158, 214, 176, ${(alpha * 0.92).toFixed(3)})`;
          ctx.lineWidth = br.width;
          ctx.stroke();

          for (const sub of br.subBranches) {
            if (sub.points.length < 2) continue;
            ctx.beginPath();
            ctx.moveTo(sub.points[0].x, sub.points[0].y);
            for (let p = 1; p < sub.points.length; p++) {
              ctx.lineTo(sub.points[p].x, sub.points[p].y);
            }
            ctx.strokeStyle = `rgba(176, 222, 189, ${(alpha * 0.85).toFixed(3)})`;
            ctx.lineWidth = sub.width;
            ctx.stroke();
          }
        }
      }
    }

    // 5. METAL — tumbling angular cold-pewter shards with zero-allocation swept cool-light band
    const metalVis = this.elementReveal.Metal;
    if (metalVis > 0.01 && this.metals.length > 0) {
      for (let i = 0; i < this.metals.length; i++) {
        const m = this.metals[i];
        const sheenWave = Math.sin(m.sheenPhase);
        const catchLight = sheenWave > 0.68 ? (sheenWave - 0.68) / 0.32 : 0;

        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.angle);

        const skew = (m.shapeSeed - 0.5) * m.len * 0.28;
        ctx.beginPath();
        ctx.moveTo(-m.len * 0.54, -m.width * 0.22);
        ctx.lineTo(skew, -m.width * 0.58);
        ctx.lineTo(m.len * 0.54, m.width * 0.16);
        ctx.lineTo(-skew * 0.6, m.width * 0.54);
        ctx.closePath();

        // Matte brushed pewter body brightening smoothly as facet turns into light (0 grad allocs)
        const a = m.alpha * metalVis;
        const r = Math.round(176 + catchLight * 62);
        const g = Math.round(184 + catchLight * 58);
        const b = Math.round(196 + catchLight * 52);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(1, a + catchLight * 0.25).toFixed(3)})`;
        ctx.fill();

        // Sweeping cold-silver specular light band across the shard face (no cross/star rays!)
        if (catchLight > 0.2) {
          const bandX = (catchLight - 0.5) * m.len * 0.72;
          ctx.fillStyle = `rgba(242, 246, 252, ${(catchLight * 0.9 * metalVis).toFixed(3)})`;
          ctx.fillRect(bandX - 1.4, -m.width * 0.42, 2.8, m.width * 0.84);
        }
        ctx.restore();
      }
    }

    // 6. FIRE — dense, clear rising warm terracotta embers with curling trails cooling into ash
    const fireVis = this.elementReveal.Fire;
    if (fireVis > 0.01 && this.fires.length > 0) {
      ctx.lineCap = 'round';
      for (let i = 0; i < this.fires.length; i++) {
        const e = this.fires[i];
        const progress = e.life / e.maxLife;
        const flicker = 0.78 + 0.22 * Math.sin(e.life * e.flickerSpeed + e.driftPhase);
        const fadeOut = Math.max(0, 1 - Math.pow(progress, 1.7));
        const fadeIn = Math.min(1, progress * 6.5);
        const alpha = fadeIn * fadeOut * flicker * fireVis;
        if (alpha < 0.02) continue;

        const coolingToAsh = e.isAsh || progress > 0.65;
        if (coolingToAsh) {
          // Extinguishing warm charcoal-ash flake
          ctx.fillStyle = `rgba(162, 150, 140, ${(alpha * 0.78).toFixed(3)})`;
          ctx.fillRect(e.x - e.size * 0.45, e.y - e.size * 0.35, e.size * 0.95, e.size * 0.68);
        } else {
          // Clear rising ember trajectory streak
          if (e.trail.length >= 2) {
            ctx.beginPath();
            ctx.moveTo(e.trail[0].x, e.trail[0].y);
            for (let tIdx = 1; tIdx < e.trail.length; tIdx++) {
              ctx.lineTo(e.trail[tIdx].x, e.trail[tIdx].y);
            }
            ctx.strokeStyle = `rgba(235, 123, 88, ${(alpha * 0.62).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.2, e.size * 0.48);
            ctx.stroke();
          }

          // Warm matte terracotta-amber ember body
          const hot = progress < 0.32;
          ctx.fillStyle = hot
            ? `rgba(247, 175, 134, ${(alpha * 0.98).toFixed(3)})`
            : `rgba(235, 123, 88, ${(alpha * 0.95).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(
            e.x,
            e.y,
            e.size * 0.55,
            e.size * 0.88,
            Math.atan2(e.vy, e.vx) + Math.PI / 2,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
    }

    if (!this.firstFrameFired) {
      this.firstFrameFired = true;
      this.onFirstFrame?.();
    }
  }

  private loop = (ts: number) => {
    if (this.destroyed || this.paused) return;
    this.rafId = window.requestAnimationFrame(this.loop);

    if (this.lastFrameTs === 0) {
      this.lastFrameTs = ts;
      this.renderFrame();
      return;
    }

    const elapsed = ts - this.lastFrameTs;
    if (elapsed < this.frameIntervalMs) return;

    const dt = Math.min(0.06, elapsed / 1000);
    this.lastFrameTs = ts;
    this.stepPhysics(dt, false);
    this.renderFrame();
  };

  public start() {
    if (this.destroyed) return;
    this.paused = false;
    this.lastFrameTs = 0;
    this.renderFrame();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  public pause() {
    this.paused = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resume() {
    if (this.destroyed || !this.paused) return;
    this.paused = false;
    this.lastFrameTs = 0;
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  public destroy() {
    this.destroyed = true;
    this.pause();
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerleave', this.onPointerLeaveBound);
    this.canvas.removeEventListener('touchmove', this.onTouchMoveBound);
    this.canvas.removeEventListener('touchend', this.onTouchEndBound);
    this.canvas.removeEventListener('touchcancel', this.onTouchEndBound);
    document.removeEventListener('visibilitychange', this.visibilityHandler);
    this.resizeObserver?.disconnect();
  }
}
