import type { FiveElement } from '@/utils/baziCalculator';
import type { ElementRatios } from '@/scripts/heroWashBackground';

type ParticleKind = 'wood' | 'fire' | 'metal';

interface DetailParticle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  len: number;
  angle: number;
  spin: number;
  phase: number;
  age: number;
  life: number;
  forked: boolean;
  flashSeed: number;
}

export interface HeroDetailParticlesOptions {
  canvas: HTMLCanvasElement;
  initialRatios: ElementRatios;
  reducedMotion?: boolean;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Independent Crisp Fine-Detail Particle Overlay (>= 30fps, decoupled from 15-24fps ink-wash bg).
 * Renders sparse, razor-sharp tactile particles:
 *  - Wood: fine upward-curving botanical fiber filaments (occasional gentle fork)
 *  - Fire: rising warm terracotta embers that softly dim & extinguish
 *  - Metal: tumbling angular cool pewter-silver flecks with occasional brief specular glint
 * No stars, no neon bloom, zero layout impact, pauses automatically when hidden or out of view.
 */
export class HeroDetailParticles {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private width = 1280;
  private height = 760;
  private dpr = 1;
  private isMobile = false;
  private reducedMotion = false;

  private ratios: ElementRatios;
  private particles: DetailParticle[] = [];
  private maxParticles = 54;

  private ptrX = -9999;
  private ptrY = -9999;
  private ptrActive = false;

  private rafId: number | null = null;
  private paused = false;
  private destroyed = false;
  private lastTs = 0;
  private frameIntervalMs = 16; // >= 30fps (60fps desktop / ~36fps mobile)
  private fpsSamples: number[] = [];

  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerLeaveBound: () => void;
  private onTouchMoveBound: (e: TouchEvent) => void;
  private onTouchEndBound: () => void;
  private onVisibilityBound: () => void;
  private onResizeBound: () => void;

  constructor(options: HeroDetailParticlesOptions) {
    this.canvas = options.canvas;
    this.ctx = this.canvas.getContext('2d', { alpha: true });
    this.ratios = { ...options.initialRatios };
    this.reducedMotion = Boolean(options.reducedMotion);

    this.resize();
    this.seedInitialParticles();

    this.onPointerMoveBound = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = this.canvas.getBoundingClientRect();
      this.ptrX = e.clientX - rect.left;
      this.ptrY = e.clientY - rect.top;
      this.ptrActive = this.ptrX >= 0 && this.ptrX <= rect.width && this.ptrY >= 0 && this.ptrY <= rect.height;
    };
    this.onPointerLeaveBound = () => {
      this.ptrActive = false;
    };
    this.onTouchMoveBound = (e: TouchEvent) => {
      if (!e.touches.length) return;
      const rect = this.canvas.getBoundingClientRect();
      const t = e.touches[0];
      this.ptrX = t.clientX - rect.left;
      this.ptrY = t.clientY - rect.top;
      this.ptrActive = true;
    };
    this.onTouchEndBound = () => {
      this.ptrActive = false;
    };
    this.onVisibilityBound = () => {
      if (document.hidden) this.pause();
      else this.resume();
    };
    this.onResizeBound = () => this.resize();

    window.addEventListener('pointermove', this.onPointerMoveBound, { passive: true });
    window.addEventListener('pointerleave', this.onPointerLeaveBound, { passive: true });
    window.addEventListener('touchmove', this.onTouchMoveBound, { passive: true });
    window.addEventListener('touchend', this.onTouchEndBound, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityBound);
    window.addEventListener('resize', this.onResizeBound, { passive: true });
  }

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect.width || window.innerWidth));
    this.height = Math.max(480, Math.round(rect.height || window.innerHeight));
    this.isMobile = window.innerWidth < 768;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.25 : 1.5);
    this.maxParticles = this.isMobile ? 28 : 54;
    this.frameIntervalMs = this.isMobile ? 26 : 16; // ~38fps mobile, ~60fps desktop (always >= 30fps!)

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    if (this.ctx) {
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
  }

  private pickKind(): ParticleKind {
    // Weight Wood fibers, Fire embers, and Metal flecks by live/personal chart proportions
    const wWood = Math.max(6, (this.ratios.Wood || 0) * 1.15);
    const wFire = Math.max(6, (this.ratios.Fire || 0) * 1.15 + (this.ratios.Earth || 0) * 0.25);
    const wMetal = Math.max(6, (this.ratios.Metal || 0) * 1.2 + (this.ratios.Water || 0) * 0.35);
    const total = wWood + wFire + wMetal;
    const r = Math.random() * total;
    if (r < wWood) return 'wood';
    if (r < wWood + wFire) return 'fire';
    return 'metal';
  }

  private createParticle(kind: ParticleKind, startX?: number, startY?: number): DetailParticle {
    // Bias density subtly toward center-right visual stage so text column stays clean
    const x =
      startX !== undefined
        ? startX
        : this.isMobile
          ? Math.random() * this.width
          : this.width * (0.24 + Math.random() * 0.74);

    if (kind === 'wood') {
      return {
        kind,
        x,
        y: startY !== undefined ? startY : this.height * (0.35 + Math.random() * 0.65),
        vx: (Math.random() - 0.5) * 8,
        vy: -(14 + Math.random() * 18),
        size: 1.0 + Math.random() * 0.8,
        len: 18 + Math.random() * 26,
        angle: -Math.PI / 2 + (Math.random() - 0.5) * 0.35,
        spin: (Math.random() - 0.5) * 0.22,
        phase: Math.random() * Math.PI * 2,
        age: Math.random() * 2.5,
        life: 6.5 + Math.random() * 5.0,
        forked: Math.random() < 0.42,
        flashSeed: Math.random() * 10,
      };
    }

    if (kind === 'fire') {
      return {
        kind,
        x,
        y: startY !== undefined ? startY : this.height * (0.45 + Math.random() * 0.55),
        vx: (Math.random() - 0.5) * 16,
        vy: -(24 + Math.random() * 34),
        size: 1.5 + Math.random() * 2.1,
        len: 4 + Math.random() * 6,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 1.4,
        phase: Math.random() * Math.PI * 2,
        age: Math.random() * 1.8,
        life: 3.4 + Math.random() * 3.4,
        forked: false,
        flashSeed: Math.random() * 10,
      };
    }

    // Metal: crisp tumbling cool pewter-silver flecks
    return {
      kind: 'metal',
      x,
      y: startY !== undefined ? startY : Math.random() * this.height * 0.9,
      vx: (Math.random() - 0.5) * 12,
      vy: 6 + Math.random() * 14,
      size: 2.0 + Math.random() * 2.6,
      len: 3.5 + Math.random() * 3.0,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 2.0),
      phase: Math.random() * Math.PI * 2,
      age: Math.random() * 2.0,
      life: 5.5 + Math.random() * 5.0,
      forked: false,
      flashSeed: Math.random() * 12,
    };
  }

  private seedInitialParticles() {
    this.particles = [];
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push(this.createParticle(this.pickKind()));
    }
  }

  public setRatios(next: ElementRatios) {
    this.ratios = { ...next };
  }

  public burstAt(clientX: number, clientY: number, dominant: FiveElement) {
    if (this.reducedMotion) return;
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const kind: ParticleKind =
      dominant === 'Wood' ? 'wood' : dominant === 'Fire' || dominant === 'Earth' ? 'fire' : 'metal';

    for (let i = 0; i < 8; i++) {
      const p = this.createParticle(kind, x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 18);
      const a = Math.random() * Math.PI * 2;
      const spd = 28 + Math.random() * 52;
      p.vx = Math.cos(a) * spd;
      p.vy = Math.sin(a) * spd - (kind === 'fire' ? 28 : 10);
      p.age = 0;
      this.particles.push(p);
    }
    while (this.particles.length > this.maxParticles + 18) {
      this.particles.shift();
    }
  }

  public getMeasuredFps(): number {
    if (!this.fpsSamples.length) return 0;
    const avg = this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length;
    return Math.round(avg);
  }

  private step(dt: number, nowSec: number) {
    // Keep target count aligned with viewport size
    while (this.particles.length < this.maxParticles) {
      this.particles.push(this.createParticle(this.pickKind()));
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life || p.y < -40 || p.y > this.height + 40 || p.x < -40 || p.x > this.width + 40) {
        const fresh = this.createParticle(this.pickKind());
        fresh.age = 0;
        this.particles[i] = fresh;
        continue;
      }

      // Gentle ambient drift
      const sway = Math.sin(nowSec * 1.3 + p.phase) * (p.kind === 'fire' ? 14 : 7);
      p.x += (p.vx + sway) * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;

      // Damped pointer wake push
      if (this.ptrActive) {
        const dx = p.x - this.ptrX;
        const dy = p.y - this.ptrY;
        const dist2 = dx * dx + dy * dy;
        const rad = 135;
        if (dist2 < rad * rad && dist2 > 1) {
          const dist = Math.sqrt(dist2);
          const force = (1 - dist / rad) * 140 * dt;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }
      }

      // Soft velocity damping back to natural buoyancy
      p.vx *= Math.exp(-dt * 1.4);
      const targetVy = p.kind === 'wood' ? -18 : p.kind === 'fire' ? -34 : 10;
      p.vy += (targetVy - p.vy) * (1 - Math.exp(-dt * 1.1));
    }
  }

  private draw(nowSec: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const normAge = clamp(p.age / p.life, 0, 1);
      const fadeIn = clamp(normAge / 0.14, 0, 1);
      const fadeOut = clamp((1 - normAge) / 0.24, 0, 1);
      const alpha = fadeIn * fadeOut;
      if (alpha < 0.02) continue;

      // Keep left headline column calm so particles frame rather than distract text
      const leftAtten = this.isMobile ? 1 : clamp((p.x / this.width - 0.12) / 0.32, 0.25, 1);
      const finalAlpha = alpha * leftAtten;

      if (p.kind === 'wood') {
        // Fine upward botanical fiber strand with optional gentle fork
        const curve = Math.sin(nowSec * 1.1 + p.phase) * 5.5;
        const endX = p.x + Math.cos(p.angle) * p.len + curve;
        const endY = p.y + Math.sin(p.angle) * p.len;
        const midX = (p.x + endX) * 0.5 - curve * 0.45;
        const midY = (p.y + endY) * 0.5;

        ctx.save();
        ctx.strokeStyle = `rgba(132, 206, 158, ${(finalAlpha * 0.62).toFixed(3)})`;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.quadraticCurveTo(midX, midY, endX, endY);
        ctx.stroke();

        if (p.forked) {
          ctx.strokeStyle = `rgba(166, 224, 184, ${(finalAlpha * 0.44).toFixed(3)})`;
          ctx.lineWidth = p.size * 0.72;
          ctx.beginPath();
          ctx.moveTo(midX, midY);
          ctx.lineTo(midX + (p.phase > 3.14 ? 7 : -7), midY - p.len * 0.34);
          ctx.stroke();
        }
        ctx.restore();
      } else if (p.kind === 'fire') {
        // Ascending terracotta/amber ember that cools and extinguishes into warm ash
        const heat = clamp(1 - normAge * 1.15, 0, 1);
        const r = Math.round(176 + heat * 74);
        const g = Math.round(86 + heat * 96);
        const b = Math.round(64 + heat * 54);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx) + Math.PI * 0.5);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(finalAlpha * (0.45 + heat * 0.48)).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.58, p.size * (0.9 + heat * 0.6), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Tumbling angular pewter-silver metal fleck with occasional crisp specular glint (NO star shape)
        const tumble = Math.cos(p.angle * 1.6);
        const glint = Math.pow(Math.max(0, Math.sin(nowSec * 2.4 + p.flashSeed)), 18);
        const scaleX = Math.max(0.24, Math.abs(tumble));

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle * 0.55);
        ctx.scale(scaleX, 1);
        const lum = Math.round(196 + glint * 56);
        ctx.fillStyle = `rgba(${lum}, ${Math.min(255, lum + 5)}, ${Math.min(255, lum + 12)}, ${(finalAlpha * (0.42 + glint * 0.55)).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.85, -p.size * 0.15);
        ctx.lineTo(p.size * 0.35, p.size);
        ctx.lineTo(-p.size * 0.78, p.size * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  private loop = (ts: number) => {
    if (this.destroyed || this.paused) {
      this.rafId = null;
      return;
    }
    this.rafId = window.requestAnimationFrame(this.loop);

    if (this.lastTs === 0) {
      this.lastTs = ts;
      this.draw(ts / 1000);
      return;
    }
    const elapsed = ts - this.lastTs;
    if (elapsed < this.frameIntervalMs) return;

    const dt = Math.min(0.06, elapsed / 1000);
    this.lastTs = ts;

    if (elapsed > 0) {
      this.fpsSamples.push(1000 / elapsed);
      if (this.fpsSamples.length > 30) this.fpsSamples.shift();
    }

    const nowSec = ts / 1000;
    this.step(dt, nowSec);
    this.draw(nowSec);
  };

  public start() {
    if (this.destroyed) return;
    if (this.reducedMotion) {
      this.draw(1.0);
      return;
    }
    this.paused = false;
    if (this.rafId === null) {
      this.lastTs = 0;
      this.rafId = window.requestAnimationFrame(this.loop);
    }
  }

  public pause() {
    this.paused = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resume() {
    if (this.destroyed || this.reducedMotion) return;
    if (!this.paused && this.rafId !== null) return;
    this.paused = false;
    this.lastTs = 0;
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  public destroy() {
    this.destroyed = true;
    this.pause();
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerleave', this.onPointerLeaveBound);
    window.removeEventListener('touchmove', this.onTouchMoveBound);
    window.removeEventListener('touchend', this.onTouchEndBound);
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
    window.removeEventListener('resize', this.onResizeBound);
  }
}
