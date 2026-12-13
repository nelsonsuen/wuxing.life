import type { FiveElement } from '@/utils/baziCalculator';

export type ElementRatios = Record<FiveElement, number>;
export type WashRenderMode = 'webgl' | 'canvas2d' | 'static';
export type WashPerfTier = 'full' | 'reduced' | 'static';

interface InkDrop {
  u: number;
  v: number;
  elementIdx: number;
  age: number;
  maxAge: number;
  maxRadius: number;
}

const ELEMENTS: FiveElement[] = ['Metal', 'Wood', 'Water', 'Fire', 'Earth'];

/**
 * High-luminance mineral pigments aligned with the Dark Element Wallpaper palette.
 * Metal = cool pewter-silver with pale champagne highlight; Earth = rich ochre/sienna;
 * avoids muddy brown fog while preserving rich #0E0D0B obsidian negative space.
 */
const MINERAL_PALETTE: Record<
  FiveElement,
  { core: [number, number, number]; hi: [number, number, number]; rim: [number, number, number] }
> = {
  Metal: {
    core: [152 / 255, 166 / 255, 182 / 255], // luminous cool pewter silver
    hi: [216 / 255, 226 / 255, 238 / 255],   // crisp silver sheen
    rim: [236 / 255, 212 / 255, 152 / 255],  // burnished pale brass edge highlight
  },
  Wood: {
    core: [54 / 255, 146 / 255, 92 / 255],   // vibrant malachite jade (aligned with Dark wallpaper)
    hi: [104 / 255, 198 / 255, 138 / 255],   // luminous botanical sage
    rim: [158 / 255, 232 / 255, 182 / 255],
  },
  Water: {
    core: [46 / 255, 134 / 255, 184 / 255],  // rich mineral cerulean
    hi: [102 / 255, 192 / 255, 234 / 255],   // luminous cerulean mist
    rim: [164 / 255, 224 / 255, 248 / 255],
  },
  Fire: {
    core: [210 / 255, 82 / 255, 56 / 255],   // vivid kiln terracotta
    hi: [242 / 255, 126 / 255, 92 / 255],    // luminous ember vermilion
    rim: [252 / 255, 182 / 255, 144 / 255],
  },
  Earth: {
    core: [194 / 255, 134 / 255, 52 / 255],  // rich sunlit raw ochre
    hi: [232 / 255, 178 / 255, 88 / 255],    // luminous warm ochre gold
    rim: [248 / 255, 216 / 255, 148 / 255],
  },
};

const INTRO_STAGGER: Record<FiveElement, number> = {
  Water: 0.0,
  Wood: 0.20,
  Fire: 0.42,
  Earth: 0.66,
  Metal: 0.90,
};

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Compact zero-library WebGL1 fragment shader for sharp, painterly ink-filament & rising
 * smoke-plume watercolor washes at 320x192 (desktop) / 160x240 (mobile).
 * - Domain-warped FBM + ridged filaments keep crisp organic edges (no muddy brown blur).
 * - Single-element reach capped <= 50% so #0E0D0B obsidian negative space breathes.
 * - Supports pointer push with spring rebound & up to 6 click-dropped ink blooms.
 */
const FRAG_SRC = `
precision mediump float;
varying vec2 vUv;

uniform float uTime;
uniform float uAspect;
uniform vec2 uPtr;
uniform float uPtrStr;
uniform float uWeights[5];
uniform vec2 uCenters[5];
uniform vec3 uCore[5];
uniform vec3 uHi[5];
uniform vec3 uRim[5];
uniform vec4 uDropGeo[6]; // x=u, y=v, z=radius, w=fade
uniform vec3 uDropCol[6];

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.54;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.04 + vec2(1.7, 3.1);
    a *= 0.48;
  }
  return v;
}

float ridged2(vec2 p) {
  float a = 1.0 - abs(vnoise(p) * 2.0 - 1.0);
  float b = 1.0 - abs(vnoise(p * 2.12 + vec2(3.7, -2.3)) * 2.0 - 1.0);
  return a * 0.64 + b * 0.36;
}

void main() {
  // Flip Y so v=0 is top (matching DOM clientY)
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);

  // Damped pointer push distortion
  vec2 dPtr = uv - uPtr;
  dPtr.x *= uAspect;
  float ptrDist2 = dot(dPtr, dPtr) + 0.004;
  float push = uPtrStr * exp(-ptrDist2 * 14.5) * 0.11;
  vec2 dirPtr = dPtr / sqrt(ptrDist2);
  vec2 pUv = uv + vec2(dirPtr.x / uAspect, dirPtr.y) * push;

  // Anisotropic vertical smoke-plume coordinates (gently rising upward)
  vec2 sp = vec2((pUv.x - 0.5) * uAspect, pUv.y - 0.5);
  float t = uTime * 0.16;

  // Two-stage domain warp creating organic curling ink filaments & smoke wisps
  vec2 q = vec2(
    fbm3(sp * 1.45 + vec2(t * 0.55, t * 0.85)),
    fbm3(sp * 1.45 + vec2(-t * 0.42 + 4.2, t * 0.95 + 1.9))
  ) - 0.5;

  vec2 r = vec2(
    fbm3(sp * 2.2 + q * 1.55 + vec2(t * 0.35, t * 1.15)),
    fbm3(sp * 2.2 + q * 1.55 + vec2(-t * 0.30 + 7.1, t * 1.05 - 2.4))
  ) - 0.5;

  float filament = pow(clamp(ridged2(sp * 2.45 + r * 1.30 + vec2(0.0, t * 1.05)), 0.0, 1.0), 1.85);
  float fineWisp = pow(clamp(ridged2(sp * 4.4 + q * 1.7 + vec2(t * 0.45, t * 1.4)), 0.0, 1.0), 2.0);

  // Warm obsidian base (#0E0D0B)
  vec3 baseCol = vec3(0.055, 0.051, 0.043);
  vec3 accum = vec3(0.0);
  float totalCov = 0.0;

  // Keep left text-zone subtly cleaner so headline legibility stays effortless
  float textShield = mix(0.68, 1.0, smoothstep(0.08, 0.54, uv.x));

  for (int i = 0; i < 5; i++) {
    float w = uWeights[i];
    if (w < 0.004) continue;

    // Warp each element's anchor with plume turbulence
    vec2 delta = (pUv - uCenters[i]) + q * 0.18 + r * 0.10;
    // Slight vertical elongation for rising ink plume feel
    delta.x *= uAspect * 1.05;
    delta.y *= 0.88;

    float d = length(delta);
    // Strict <= 50% visual reach cap with wide C1-smooth falloff (zero vertical stair-step edges)
    float reach = clamp(0.21 + w * 0.56, 0.19, 0.48);
    float coreField = 1.0 - smoothstep(reach * 0.06, reach * 1.18, d);

    // Wide, softly anti-aliased ink boundary + luminous smoky wisps
    float organicEdge = smoothstep(0.03, 0.84, coreField + (filament - 0.30) * 0.38 + (fineWisp - 0.24) * 0.14);
    float rimBand = smoothstep(0.10, 0.44, organicEdge) * (1.0 - smoothstep(0.48, 0.92, organicEdge));

    // Blend mineral pigment layers (aligned with Dark Wallpaper saturation & luminance)
    vec3 pig = mix(uCore[i], uHi[i], smoothstep(0.12, 0.86, coreField * 0.72 + filament * 0.52));
    pig = mix(pig, uRim[i], rimBand * 0.44 + fineWisp * organicEdge * 0.30);

    float alpha = organicEdge * clamp(0.56 + w * 0.88, 0.38, 0.94) * textShield;

    // C1-smooth soft-screen compositing (eliminates C0 max() channel-crossover vertical staircasing!)
    vec3 softBlend = accum + pig * (vec3(1.0) - accum * 0.68) * alpha * 0.86;
    accum = mix(accum, clamp(softBlend, 0.0, 1.0), clamp(alpha * 1.08, 0.0, 1.0)) + pig * (rimBand * alpha * 0.20);
    totalCov = clamp(totalCov + alpha * (1.0 - totalCov * 0.50), 0.0, 0.95);
  }

  // Composite luminous mineral plumes cleanly over warm obsidian
  vec3 col = mix(baseCol, accum, clamp(totalCov * 0.95, 0.0, 0.92));

  // Click-dropped expanding organic ink rings
  for (int j = 0; j < 6; j++) {
    float fade = uDropGeo[j].w;
    if (fade <= 0.004) continue;
    vec2 dd = uv - uDropGeo[j].xy;
    dd.x *= uAspect;
    float dist = length(dd) + (filament - 0.5) * 0.045;
    float rad = uDropGeo[j].z;
    float ring = exp(-pow((dist - rad) / (0.022 + rad * 0.18), 2.0));
    float inner = (1.0 - smoothstep(0.0, rad * 0.92, dist)) * 0.26;
    float dropAlpha = clamp((ring * 0.85 + inner) * fade, 0.0, 0.88);
    col = mix(col, max(col, uDropCol[j]), dropAlpha);
  }

  // Gentle top & bottom vignette so navbar and night-to-day transition breathe cleanly
  float vigTop = smoothstep(0.0, 0.14, uv.y);
  float vigBot = smoothstep(1.0, 0.84, uv.y);
  col = mix(baseCol, col, 0.48 + 0.52 * vigTop * vigBot);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

class FastNoise2D {
  private perm = new Uint8Array(512);
  private vals = new Float32Array(256);

  constructor(seed: number) {
    let a = seed >>> 0;
    const rng = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (let i = 0; i < 256; i++) {
      this.perm[i] = i;
      this.vals[i] = rng();
    }
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = this.perm[i];
      this.perm[i] = this.perm[j];
      this.perm[j] = tmp;
    }
    for (let i = 0; i < 256; i++) this.perm[i + 256] = this.perm[i];
  }

  public sample(x: number, y: number): number {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const p = this.perm;
    const vals = this.vals;
    const aa = vals[p[p[xi] + yi]];
    const ba = vals[p[p[xi + 1] + yi]];
    const ab = vals[p[p[xi] + yi + 1]];
    const bb = vals[p[p[xi + 1] + yi + 1]];
    return aa + (ba - aa) * u + (ab + (bb - ab) * u - (aa + (ba - aa) * u)) * v;
  }

  public ridged(x: number, y: number): number {
    const a = 1 - Math.abs(this.sample(x, y) * 2 - 1);
    const b = 1 - Math.abs(this.sample(x * 2.1 + 3.7, y * 2.1 - 2.3) * 2 - 1);
    return a * 0.64 + b * 0.36;
  }
}

export interface HeroWashOptions {
  canvas: HTMLCanvasElement;
  initialRatios: ElementRatios;
  reducedMotion?: boolean;
  skipIntro?: boolean;
  onFirstFrame?: () => void;
  onStaticFallback?: () => void;
}

/**
 * Dual-path Ambient Ink-Wash Background Engine (320x192 desktop / 160x240 mobile).
 * Primary route: Zero-library WebGL1 fragment shader (sharp smoke plumes & ink filaments, <1ms GPU).
 * Automatic fallback: Optimized Canvas 2D software renderer if WebGL context is unavailable.
 * Decoupled frame rate (15-24fps) so the independent detail particle layer runs freely at >=30fps.
 */
export class HeroWashBackground {
  private canvas: HTMLCanvasElement;
  private renderMode: WashRenderMode = 'webgl';
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  private ctx2d: CanvasRenderingContext2D | null = null;
  private imgData2d: ImageData | null = null;
  private noise2d = new FastNoise2D(20261212);

  private gridW = 480;
  private gridH = 270;
  private isMobile = false;
  private perfTier: WashPerfTier = 'full';
  private rafSamples: number[] = [];
  private lastRafTs = 0;
  private avgFrameMs = 0;
  private frameIntervalMs = 44; // ~22fps desktop, ~15fps mobile
  private lastTs = 0;
  private rafId: number | null = null;
  private paused = false;
  private destroyed = false;
  private reducedMotion = false;
  private firstFrameFired = false;
  private onFirstFrame?: () => void;
  private onStaticFallback?: () => void;

  private timeSec = 0;
  private introElapsed = 0;
  private introDone = false;
  private reveal: Record<FiveElement, number> = {
    Metal: 1,
    Wood: 1,
    Water: 1,
    Fire: 1,
    Earth: 1,
  };

  private currentRatios: ElementRatios;
  private fromRatios: ElementRatios;
  private targetRatios: ElementRatios;
  private morphStartTs = 0;
  private morphDurationMs = 0;

  // Damped pointer push & slow elastic rebound
  private ptrTargetU = 0.64;
  private ptrTargetV = 0.5;
  private ptrU = 0.64;
  private ptrV = 0.5;
  private ptrActive = false;
  private ptrStrength = 0;

  private drops: InkDrop[] = [];

  // Reusable typed uniform arrays
  private uWeightsArr = new Float32Array(5);
  private uCentersArr = new Float32Array(10);
  private uCoreArr = new Float32Array(15);
  private uHiArr = new Float32Array(15);
  private uRimArr = new Float32Array(15);
  private uDropGeoArr = new Float32Array(24);
  private uDropColArr = new Float32Array(18);

  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerLeaveBound: () => void;
  private onTouchMoveBound: (e: TouchEvent) => void;
  private onTouchEndBound: () => void;
  private onVisibilityBound: () => void;
  private resizeHandler: () => void;

  constructor(options: HeroWashOptions) {
    this.canvas = options.canvas;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.onFirstFrame = options.onFirstFrame;
    this.onStaticFallback = options.onStaticFallback;

    this.currentRatios = { ...options.initialRatios };
    this.fromRatios = { ...options.initialRatios };
    this.targetRatios = { ...options.initialRatios };

    this.configureResolution();

    // Populate static mineral palette uniform buffers
    ELEMENTS.forEach((el, idx) => {
      const p = MINERAL_PALETTE[el];
      this.uCoreArr[idx * 3] = p.core[0];
      this.uCoreArr[idx * 3 + 1] = p.core[1];
      this.uCoreArr[idx * 3 + 2] = p.core[2];
      this.uHiArr[idx * 3] = p.hi[0];
      this.uHiArr[idx * 3 + 1] = p.hi[1];
      this.uHiArr[idx * 3 + 2] = p.hi[2];
      this.uRimArr[idx * 3] = p.rim[0];
      this.uRimArr[idx * 3 + 1] = p.rim[1];
      this.uRimArr[idx * 3 + 2] = p.rim[2];
    });

    if (!this.initWebGL()) {
      this.initCanvas2DFallback();
    }

    if (this.reducedMotion || options.skipIntro) {
      this.introDone = true;
      this.introElapsed = 3.0;
      this.reveal = { Metal: 1, Wood: 1, Water: 1, Fire: 1, Earth: 1 };
    } else {
      // A1: Immediate multi-element color presence at t=0 (>=3 elements clearly visible <1s), staggered bloom completes <=1.8s
      this.introDone = false;
      this.introElapsed = 0;
      this.reveal = { Water: 0.68, Wood: 0.56, Fire: 0.52, Earth: 0.50, Metal: 0.56 };
    }

    this.onPointerMoveBound = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const u = (e.clientX - rect.left) / rect.width;
      const v = (e.clientY - rect.top) / rect.height;
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
        this.ptrTargetU = u;
        this.ptrTargetV = v;
        this.ptrActive = true;
      } else {
        this.ptrActive = false;
      }
    };
    this.onPointerLeaveBound = () => {
      this.ptrActive = false;
    };
    this.onTouchMoveBound = (e: TouchEvent) => {
      if (!e.touches.length) return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const t = e.touches[0];
      this.ptrTargetU = clamp((t.clientX - rect.left) / rect.width, 0, 1);
      this.ptrTargetV = clamp((t.clientY - rect.top) / rect.height, 0, 1);
      this.ptrActive = true;
    };
    this.onTouchEndBound = () => {
      this.ptrActive = false;
    };
    this.onVisibilityBound = () => {
      if (document.hidden) this.pause();
      else this.resume();
    };
    this.resizeHandler = () => {
      const prevW = this.gridW;
      const prevH = this.gridH;
      this.configureResolution();
      if (prevW !== this.gridW || prevH !== this.gridH) {
        if (this.gl) {
          this.gl.viewport(0, 0, this.gridW, this.gridH);
        } else if (this.ctx2d) {
          this.imgData2d = this.ctx2d.createImageData(this.gridW, this.gridH);
        }
        this.renderFrame();
      }
    };

    window.addEventListener('pointermove', this.onPointerMoveBound, { passive: true });
    window.addEventListener('pointerleave', this.onPointerLeaveBound, { passive: true });
    window.addEventListener('touchmove', this.onTouchMoveBound, { passive: true });
    window.addEventListener('touchend', this.onTouchEndBound, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityBound);
    window.addEventListener('resize', this.resizeHandler, { passive: true });
  }

  private configureResolution() {
    this.isMobile = window.innerWidth < 768;
    const scale = this.perfTier === 'reduced' ? 0.56 : 1.0;
    this.gridW = Math.round((this.isMobile ? 200 : 480) * scale);
    this.gridH = Math.round((this.isMobile ? 300 : 270) * scale);
    this.frameIntervalMs = this.isMobile ? (this.perfTier === 'reduced' ? 84 : 66) : (this.perfTier === 'reduced' ? 56 : 44);
    if (this.canvas.width !== this.gridW || this.canvas.height !== this.gridH) {
      this.canvas.width = this.gridW;
      this.canvas.height = this.gridH;
    }
  }

  private evaluateAdaptivePerf(frameMs: number) {
    if (this.perfTier === 'static' || this.reducedMotion) return;
    // Ignore tab-switch spikes > 250ms so backgrounding doesn't falsely downgrade
    if (frameMs <= 0 || frameMs > 250) return;
    this.rafSamples.push(frameMs);
    if (this.rafSamples.length < 30) return;

    const sum = this.rafSamples.reduce((a, b) => a + b, 0);
    const avg = sum / this.rafSamples.length;
    this.avgFrameMs = Math.round(avg * 10) / 10;
    this.rafSamples.length = 0;

    const budgetMs = this.isMobile ? 40 : 24;
    if (avg <= budgetMs) return;

    if (this.perfTier === 'full') {
      // Stage 1: Smoothly step down internal resolution without hiding canvas (zero jump)
      this.perfTier = 'reduced';
      this.configureResolution();
      if (this.gl) {
        this.gl.viewport(0, 0, this.gridW, this.gridH);
      } else if (this.ctx2d) {
        this.imgData2d = this.ctx2d.createImageData(this.gridW, this.gridH);
      }
      this.renderFrame();
    } else if (this.perfTier === 'reduced') {
      // Stage 2: Gracefully dissolve back to static CSS gradient + poster with zero layout jump
      this.perfTier = 'static';
      this.renderMode = 'static';
      this.pause();
      this.onStaticFallback?.();
    }
  }

  public getPerfState(): { tier: WashPerfTier; avgFrameMs: number; width: number; height: number } {
    return { tier: this.perfTier, avgFrameMs: this.avgFrameMs, width: this.gridW, height: this.gridH };
  }

  private initWebGL(): boolean {
    try {
      const gl = this.canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power',
        preserveDrawingBuffer: true,
      }) as WebGLRenderingContext | null;
      if (!gl) return false;

      const compile = (type: number, src: string): WebGLShader | null => {
        const s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          gl.deleteShader(s);
          return null;
        }
        return s;
      };

      const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) return false;

      const prog = gl.createProgram();
      if (!prog) return false;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteProgram(prog);
        return false;
      }

      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );
      const posLoc = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      const uNames = [
        'uTime',
        'uAspect',
        'uPtr',
        'uPtrStr',
        'uWeights',
        'uCenters',
        'uCore',
        'uHi',
        'uRim',
        'uDropGeo',
        'uDropCol',
      ];
      for (const name of uNames) {
        this.uniforms[name] = gl.getUniformLocation(prog, name);
      }

      gl.uniform3fv(this.uniforms.uCore, this.uCoreArr);
      gl.uniform3fv(this.uniforms.uHi, this.uHiArr);
      gl.uniform3fv(this.uniforms.uRim, this.uRimArr);
      gl.viewport(0, 0, this.gridW, this.gridH);

      this.gl = gl;
      this.program = prog;
      this.renderMode = 'webgl';
      return true;
    } catch {
      return false;
    }
  }

  private initCanvas2DFallback() {
    this.renderMode = 'canvas2d';
    // Keep software fallback lightweight if WebGL unavailable
    this.gridW = this.isMobile ? 96 : 180;
    this.gridH = this.isMobile ? 144 : 108;
    this.canvas.width = this.gridW;
    this.canvas.height = this.gridH;
    this.ctx2d = this.canvas.getContext('2d', { alpha: false });
    if (this.ctx2d) {
      this.imgData2d = this.ctx2d.createImageData(this.gridW, this.gridH);
    }
  }

  public getRenderMode(): WashRenderMode {
    return this.renderMode;
  }

  public getResolution(): { width: number; height: number } {
    return { width: this.gridW, height: this.gridH };
  }

  public getDominantElement(): FiveElement {
    let best: FiveElement = 'Water';
    let maxVal = -1;
    for (const el of ELEMENTS) {
      if (this.currentRatios[el] > maxVal) {
        maxVal = this.currentRatios[el];
        best = el;
      }
    }
    return best;
  }

  public setRatios(next: ElementRatios, morphMs = 1300) {
    this.fromRatios = { ...this.currentRatios };
    this.targetRatios = { ...next };
    if (this.reducedMotion || morphMs <= 0) {
      this.currentRatios = { ...next };
      this.morphDurationMs = 0;
      this.renderFrame();
      return;
    }
    this.morphStartTs = performance.now();
    this.morphDurationMs = morphMs;
  }

  public skipIntroAndSnap(ratios?: ElementRatios) {
    this.introDone = true;
    this.introElapsed = 3.0;
    this.reveal = { Metal: 1, Wood: 1, Water: 1, Fire: 1, Earth: 1 };
    if (ratios) {
      this.currentRatios = { ...ratios };
      this.fromRatios = { ...ratios };
      this.targetRatios = { ...ratios };
      this.morphDurationMs = 0;
    }
    this.renderFrame();
  }

  public dropInk(clientX: number, clientY: number) {
    if (this.reducedMotion) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const u = clamp((clientX - rect.left) / rect.width, 0, 1);
    const v = clamp((clientY - rect.top) / rect.height, 0, 1);
    const domIdx = Math.max(0, ELEMENTS.indexOf(this.getDominantElement()));
    this.drops.push({
      u,
      v,
      elementIdx: domIdx,
      age: 0,
      maxAge: 4.8,
      maxRadius: this.isMobile ? 0.34 : 0.28,
    });
    if (this.drops.length > 6) this.drops.shift();
  }

  private step(dt: number) {
    this.timeSec += dt;

    if (!this.introDone) {
      this.introElapsed += dt;
      for (const el of ELEMENTS) {
        const local = clamp((this.introElapsed - INTRO_STAGGER[el]) / 0.65, 0, 1);
        const floor = el === 'Water' ? 0.68 : el === 'Wood' ? 0.56 : el === 'Metal' ? 0.56 : el === 'Fire' ? 0.52 : 0.50;
        this.reveal[el] = lerp(floor, 1.0, easeInOutCubic(local));
      }
      if (this.introElapsed >= 1.65) {
        this.introDone = true;
        this.reveal = { Metal: 1, Wood: 1, Water: 1, Fire: 1, Earth: 1 };
      }
    }

    if (this.morphDurationMs > 0 && this.morphStartTs > 0) {
      const t = clamp((performance.now() - this.morphStartTs) / this.morphDurationMs, 0, 1);
      const eased = easeInOutCubic(t);
      for (const el of ELEMENTS) {
        this.currentRatios[el] = lerp(this.fromRatios[el], this.targetRatios[el], eased);
      }
      if (t >= 1) this.morphDurationMs = 0;
    }

    const targetStr = this.ptrActive ? 1 : 0;
    const rate = this.ptrActive ? 6.5 : 1.9;
    this.ptrStrength += (targetStr - this.ptrStrength) * (1 - Math.exp(-dt * rate));
    const posRate = 1 - Math.exp(-dt * 7.2);
    this.ptrU += (this.ptrTargetU - this.ptrU) * posRate;
    this.ptrV += (this.ptrTargetV - this.ptrV) * posRate;

    for (let i = this.drops.length - 1; i >= 0; i--) {
      this.drops[i].age += dt;
      if (this.drops[i].age >= this.drops[i].maxAge) {
        this.drops.splice(i, 1);
      }
    }
  }

  private computeFrameState() {
    let domIdx = 2;
    let domRaw = -1;
    for (let i = 0; i < 5; i++) {
      const el = ELEMENTS[i];
      const pct = Math.max(0, this.currentRatios[el] || 0);
      if (pct > domRaw) {
        domRaw = pct;
        domIdx = i;
      }
      // Strict <= 50% visual weight cap
      const norm = clamp(pct / 100, 0, 0.5);
      this.uWeightsArr[i] = norm * this.reveal[el];
    }

    const t = this.timeSec * 0.22;
    const basePos: Array<[number, number]> = [
      [0.72, 0.24], // Metal
      [0.44, 0.72], // Wood
      [0.64, 0.52], // Water
      [0.52, 0.34], // Fire
      [0.76, 0.74], // Earth
    ];

    for (let i = 0; i < 5; i++) {
      let cx = basePos[i][0];
      let cy = basePos[i][1];
      if (i === domIdx) {
        // Dominant plume anchors gracefully right-of-center so composition feels rich without obscuring text
        cx = this.isMobile ? 0.54 : 0.62;
        cy = 0.52;
      }
      this.uCentersArr[i * 2] = cx + Math.sin(t * (0.78 + i * 0.14) + i * 1.65) * 0.065;
      this.uCentersArr[i * 2 + 1] = cy + Math.cos(t * (0.66 + i * 0.12) + i * 2.15) * 0.058;
    }

    // Populate click-drop uniform arrays
    this.uDropGeoArr.fill(0);
    this.uDropColArr.fill(0);
    for (let j = 0; j < Math.min(6, this.drops.length); j++) {
      const d = this.drops[j];
      const p = d.age / d.maxAge;
      const rad = 0.015 + Math.pow(p, 0.6) * d.maxRadius;
      const fade = Math.sin(clamp(p / 0.16, 0, 1) * Math.PI * 0.5) * Math.pow(1 - p, 1.35);
      const pal = MINERAL_PALETTE[ELEMENTS[d.elementIdx]];
      this.uDropGeoArr[j * 4] = d.u;
      this.uDropGeoArr[j * 4 + 1] = d.v;
      this.uDropGeoArr[j * 4 + 2] = rad;
      this.uDropGeoArr[j * 4 + 3] = fade;
      this.uDropColArr[j * 3] = pal.rim[0];
      this.uDropColArr[j * 3 + 1] = pal.rim[1];
      this.uDropColArr[j * 3 + 2] = pal.rim[2];
    }
  }

  public renderFrame() {
    this.computeFrameState();

    if (this.gl && this.program) {
      const gl = this.gl;
      gl.uniform1f(this.uniforms.uTime, this.timeSec);
      gl.uniform1f(this.uniforms.uAspect, this.gridW / this.gridH);
      gl.uniform2f(this.uniforms.uPtr, this.ptrU, this.ptrV);
      gl.uniform1f(this.uniforms.uPtrStr, this.ptrStrength);
      gl.uniform1fv(this.uniforms.uWeights, this.uWeightsArr);
      gl.uniform2fv(this.uniforms.uCenters, this.uCentersArr);
      gl.uniform4fv(this.uniforms.uDropGeo, this.uDropGeoArr);
      gl.uniform3fv(this.uniforms.uDropCol, this.uDropColArr);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    } else if (this.ctx2d && this.imgData2d) {
      this.renderCanvas2DFrame();
    }

    if (!this.firstFrameFired) {
      this.firstFrameFired = true;
      this.onFirstFrame?.();
    }
  }

  private renderCanvas2DFrame() {
    if (!this.ctx2d || !this.imgData2d) return;
    const W = this.gridW;
    const H = this.gridH;
    const data = this.imgData2d.data;
    const aspect = W / H;
    const t = this.timeSec * 0.16;

    for (let y = 0; y < H; y++) {
      const v = (y + 0.5) / H;
      for (let x = 0; x < W; x++) {
        const u = (x + 0.5) / W;
        const sx = (u - 0.5) * aspect;
        const sy = v - 0.5;
        const filament = Math.pow(this.noise2d.ridged(sx * 2.5, sy * 2.5 + t * 0.9), 2.1);
        const textShield = u < 0.55 ? 0.65 + (u / 0.55) * 0.35 : 1;

        let r = 14 / 255;
        let g = 13 / 255;
        let b = 11 / 255;
        let cov = 0;

        for (let i = 0; i < 5; i++) {
          const w = this.uWeightsArr[i];
          if (w < 0.005) continue;
          const dx = (u - this.uCentersArr[i * 2]) * aspect * 1.08;
          const dy = (v - this.uCentersArr[i * 2 + 1]) * 0.86;
          const d = Math.hypot(dx, dy);
          const reach = clamp(0.18 + w * 0.56, 0.16, 0.47);
          const core = clamp(1 - (d - reach * 0.16) / (reach * 0.9), 0, 1);
          const edge = clamp((core + (filament - 0.34) * 0.45 - 0.18) / 0.48, 0, 1);
          if (edge <= 0.01) continue;
          const alpha = edge * clamp(0.46 + w * 0.85, 0.3, 0.88) * textShield;
          const pal = MINERAL_PALETTE[ELEMENTS[i]];
          const pr = lerp(pal.core[0], pal.hi[0], clamp(core * 0.7 + filament * 0.5, 0, 1));
          const pg = lerp(pal.core[1], pal.hi[1], clamp(core * 0.7 + filament * 0.5, 0, 1));
          const pb = lerp(pal.core[2], pal.hi[2], clamp(core * 0.7 + filament * 0.5, 0, 1));
          r = lerp(r, Math.max(r, pr), alpha * 0.85);
          g = lerp(g, Math.max(g, pg), alpha * 0.85);
          b = lerp(b, Math.max(b, pb), alpha * 0.85);
          cov = clamp(cov + alpha * (1 - cov * 0.6), 0, 0.92);
        }

        const idx = (y * W + x) * 4;
        data[idx] = Math.round(clamp(r, 0, 1) * 255);
        data[idx + 1] = Math.round(clamp(g, 0, 1) * 255);
        data[idx + 2] = Math.round(clamp(b, 0, 1) * 255);
        data[idx + 3] = 255;
      }
    }
    this.ctx2d.putImageData(this.imgData2d, 0, 0);
  }

  private loop = (ts: number) => {
    if (this.destroyed || this.paused) {
      this.rafId = null;
      return;
    }
    this.rafId = window.requestAnimationFrame(this.loop);

    if (this.lastRafTs > 0) {
      this.evaluateAdaptivePerf(ts - this.lastRafTs);
    }
    this.lastRafTs = ts;
    if (this.paused) return;

    if (this.lastTs === 0) {
      this.lastTs = ts;
      this.renderFrame();
      return;
    }
    const elapsed = ts - this.lastTs;
    if (elapsed < this.frameIntervalMs) return;
    const dt = Math.min(0.08, elapsed / 1000);
    this.lastTs = ts;
    this.step(dt);
    this.renderFrame();
  };

  public start() {
    if (this.destroyed) return;
    if (this.reducedMotion) {
      this.introDone = true;
      this.reveal = { Metal: 1, Wood: 1, Water: 1, Fire: 1, Earth: 1 };
      this.renderFrame();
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
    window.removeEventListener('resize', this.resizeHandler);
  }
}
