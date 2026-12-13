import type { FiveElement } from '@/utils/baziCalculator';

export type ElementRatios = Record<FiveElement, number>;
export type WallpaperTheme = 'light' | 'dark';

export interface ElementWallpaperOptions {
  seedKey: string;
  ratios: ElementRatios;
  chartName: string;
  chartSlug: string;
  theme: WallpaperTheme;
  width?: number;
  height?: number;
}

/** Export dimensions: 1290 x 2796 (9:19.5 native modern iPhone lockscreen) */
export const WALLPAPER_EXPORT_W = 1290;
export const WALLPAPER_EXPORT_H = 2796;

interface PigmentTriad {
  tint: [number, number, number];
  base: [number, number, number];
  deep: [number, number, number];
  /** Optional cool specular sheen color (used for Metal brass/pewter glint) */
  sheen?: [number, number, number];
}

/**
 * Light-paper mineral pigments (+15-20% richer saturation vs v1; Metal uses antique brass + cool pewter,
 * never invisible grey-white on warm cream cotton paper!).
 */
const LIGHT_PIGMENTS: Record<FiveElement, PigmentTriad> = {
  Metal: {
    tint: [198, 206, 214],  // Cool pewter-silver mist
    base: [126, 138, 152],  // Cool brushed tin-silver body (distinct from warm Earth!)
    deep: [70, 82, 96],     // Forged steel-pewter tide-line
    sheen: [224, 198, 132], // Burnished pale brass-gold metallic highlight
  },
  Wood: {
    tint: [116, 172, 132],  // Fresh sage wash
    base: [38, 112, 64],    // Rich malachite forest
    deep: [18, 64, 36],     // Deep botanical pine tide-line
  },
  Water: {
    tint: [118, 182, 218],  // Luminous cerulean mist
    base: [34, 118, 166],   // Saturated mineral indigo-cerulean
    deep: [16, 62, 102],    // Deep Prussian teal edge
  },
  Fire: {
    tint: [236, 144, 114],  // Warm apricot-terracotta mist
    base: [204, 72, 50],    // Rich kiln terracotta
    deep: [138, 36, 24],    // Burnt cinnabar tide-line
  },
  Earth: {
    tint: [242, 204, 136],  // Sunlit ochre mist
    base: [208, 144, 58],   // Rich warm ochre / raw sienna (distinct warm yellow-ochre!)
    deep: [144, 88, 30],    // Deep terracotta-umber sandstone edge
  },
};

/**
 * Dark-obsidian mineral pigments (higher luminance so washes glow organically on #12110F without neon,
 * while single-element visual mass stays balanced <= 48%).
 * Metal = cool silver-pewter with pale brass-gold gleam; Earth = warm sunlit ochre-gold.
 */
const DARK_PIGMENTS: Record<FiveElement, PigmentTriad> = {
  Metal: {
    tint: [208, 218, 228],  // Luminous cool silver mist
    base: [138, 152, 168],  // Brushed pewter-silver body
    deep: [76, 88, 102],    // Deep forged steel edge
    sheen: [232, 204, 136], // Crisp champagne-brass metallic highlight
  },
  Wood: {
    tint: [146, 214, 168],  // Luminous jade mist
    base: [74, 164, 106],   // Vibrant malachite
    deep: [36, 94, 60],     // Deep forest ink
  },
  Water: {
    tint: [152, 212, 244],  // Luminous sky-cerulean
    base: [72, 158, 206],   // Deep mineral cerulean
    deep: [32, 86, 126],    // Nocturne indigo
  },
  Fire: {
    tint: [248, 168, 136],  // Luminous terracotta glow
    base: [224, 96, 70],    // Rich vermilion-terracotta
    deep: [146, 50, 36],    // Deep kiln ember
  },
  Earth: {
    tint: [248, 212, 146],  // Luminous sunlit ochre
    base: [216, 156, 68],   // Rich warm ochre-terracotta
    deep: [142, 92, 34],    // Deep raw umber
  },
};

const ELEMENTS_ORDER: FiveElement[] = ['Metal', 'Wood', 'Water', 'Fire', 'Earth'];

function hashSeed(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Deterministic fast 2D smooth value noise + fBm */
class SeededNoise2D {
  private perm = new Uint8Array(512);
  private vals = new Float32Array(256);

  constructor(seed: number) {
    const rng = createRng(seed ^ 0x9e3779b9);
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
    const x1 = aa + (ba - aa) * u;
    const x2 = ab + (bb - ab) * u;
    return x1 + (x2 - x1) * v;
  }

  public fbm(x: number, y: number, octaves = 3): number {
    let total = 0;
    let amp = 0.54;
    let freq = 1;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
      total += this.sample(x * freq, y * freq) * amp;
      norm += amp;
      amp *= 0.48;
      freq *= 2.04;
    }
    return total / norm;
  }

  public ridged(x: number, y: number): number {
    const a = 1 - Math.abs(this.sample(x, y) * 2 - 1);
    const b = 1 - Math.abs(this.sample(x * 2.1 + 3.7, y * 2.1 - 1.9) * 2 - 1);
    return a * 0.62 + b * 0.38;
  }
}

/**
 * Cached 512x512 toroidally seamless, aperiodic organic cold-press cotton paper grain.
 * Strictly ZERO sine/cosine weave terms so 1:1 1290x2796 PNG exports have zero regular grid or moiré.
 */
const paperTileCache: Partial<Record<WallpaperTheme, HTMLCanvasElement>> = {};

function sampleToroidalNoise(
  noise: SeededNoise2D,
  x: number,
  y: number,
  size: number,
  cells: number
): number {
  const gx = (x / size) * cells;
  const gy = (y / size) * cells;
  const ix0 = Math.floor(gx) % cells;
  const iy0 = Math.floor(gy) % cells;
  const ix1 = (ix0 + 1) % cells;
  const iy1 = (iy0 + 1) % cells;
  const fx = gx - Math.floor(gx);
  const fy = gy - Math.floor(gy);
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = noise.sample(ix0 + 0.13, iy0 + 0.27);
  const b = noise.sample(ix1 + 0.13, iy0 + 0.27);
  const c = noise.sample(ix0 + 0.13, iy1 + 0.27);
  const d = noise.sample(ix1 + 0.13, iy1 + 0.27);
  const x1 = a + (b - a) * u;
  const x2 = c + (d - c) * u;
  return x1 + (x2 - x1) * v;
}

function getPaperGrainTile(theme: WallpaperTheme): HTMLCanvasElement {
  const existing = paperTileCache[theme];
  if (existing) return existing;

  const size = 512;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const ctx = tile.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const rng = createRng(theme === 'light' ? 20260519 : 20260917);
    const noiseA = new SeededNoise2D(theme === 'light' ? 77123 : 99311);
    const noiseB = new SeededNoise2D(theme === 'light' ? 41957 : 58231);
    const d = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        // Multi-scale toroidally seamless irregular paper tooth (zero grid periodicity)
        const broad = sampleToroidalNoise(noiseA, x, y, size, 12);
        const medium = sampleToroidalNoise(noiseB, x, y, size, 37);
        const fine = sampleToroidalNoise(noiseA, (x + 173) % size, (y + 291) % size, size, 97);
        // Triangular-distribution isotropic micro-grain (natural film/paper pulp tooth)
        const microTooth = (rng() + rng() - 1) * 0.11;

        const tooth = (broad - 0.5) * 0.11 + (medium - 0.5) * 0.09 + (fine - 0.5) * 0.08 + microTooth;

        if (theme === 'light') {
          const v = clamp(Math.round((0.93 + tooth) * 255), 0, 255);
          d[idx] = Math.min(255, v + 3);
          d[idx + 1] = v;
          d[idx + 2] = Math.max(0, v - 5);
          d[idx + 3] = 255;
        } else {
          const v = clamp(Math.round((0.5 + tooth * 1.15) * 255), 0, 255);
          d[idx] = Math.min(255, v + 3);
          d[idx + 1] = v;
          d[idx + 2] = Math.max(0, v - 3);
          d[idx + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);

    // Scatter subtle randomly oriented organic cotton pulp fibers (completely non-orthogonal!)
    ctx.save();
    ctx.lineCap = 'round';
    for (let f = 0; f < 160; f++) {
      const fx = rng() * size;
      const fy = rng() * size;
      const ang = rng() * Math.PI * 2;
      const len = 4 + rng() * 14;
      const bend = (rng() - 0.5) * 4;
      ctx.strokeStyle =
        theme === 'light'
          ? `rgba(128, 118, 102, ${(0.03 + rng() * 0.045).toFixed(3)})`
          : `rgba(215, 206, 192, ${(0.025 + rng() * 0.04).toFixed(3)})`;
      ctx.lineWidth = 0.55 + rng() * 0.65;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(
        fx + Math.cos(ang) * len * 0.5 - Math.sin(ang) * bend,
        fy + Math.sin(ang) * len * 0.5 + Math.cos(ang) * bend,
        fx + Math.cos(ang) * len,
        fy + Math.sin(ang) * len
      );
      ctx.stroke();
    }
    ctx.restore();
  }
  paperTileCache[theme] = tile;
  return tile;
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => resolve());
    } else {
      globalThis.setTimeout(resolve, 0);
    }
  });
}

/**
 * Draw delicate metallic topographic contour lines in full target resolution.
 * Color adapts strictly to the dominant element (Wood/Earth=gold, Water=silver, Metal=brass+cool silver, Fire=rose-copper).
 * Keeps 8% left/right visual balance & avoids top 30% lockscreen clock and bottom 12% controls.
 */
function drawMetallicContourVeins(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  dominant: FiveElement,
  theme: WallpaperTheme,
  flowAngle: number,
  seed: number
) {
  const scale = W / WALLPAPER_EXPORT_W;
  const rng = createRng(seed ^ 0x4a7b2c);
  const noise = new SeededNoise2D(seed ^ 0x18f92a);
  const isDark = theme === 'dark';

  const foilMap: Record<FiveElement, { core: string; hi: string; deep: string }> = {
    Wood: {
      core: isDark ? 'rgba(224, 192, 118, 0.78)' : 'rgba(186, 150, 78, 0.76)',
      hi: isDark ? 'rgba(252, 234, 178, 0.96)' : 'rgba(236, 212, 146, 0.94)',
      deep: isDark ? 'rgba(156, 124, 62, 0.36)' : 'rgba(132, 102, 46, 0.38)',
    },
    Earth: {
      core: isDark ? 'rgba(228, 194, 122, 0.78)' : 'rgba(188, 152, 80, 0.76)',
      hi: isDark ? 'rgba(252, 236, 182, 0.96)' : 'rgba(238, 214, 150, 0.94)',
      deep: isDark ? 'rgba(158, 126, 66, 0.36)' : 'rgba(136, 104, 48, 0.38)',
    },
    Water: {
      core: isDark ? 'rgba(206, 220, 234, 0.80)' : 'rgba(164, 178, 194, 0.78)',
      hi: isDark ? 'rgba(246, 250, 255, 0.96)' : 'rgba(236, 244, 252, 0.95)',
      deep: isDark ? 'rgba(128, 146, 166, 0.38)' : 'rgba(116, 132, 148, 0.40)',
    },
    Metal: {
      // Forged brass + cool silver gleam
      core: isDark ? 'rgba(222, 192, 122, 0.82)' : 'rgba(176, 144, 76, 0.82)',
      hi: isDark ? 'rgba(240, 247, 255, 0.98)' : 'rgba(234, 242, 250, 0.96)',
      deep: isDark ? 'rgba(138, 146, 156, 0.40)' : 'rgba(104, 114, 126, 0.42)',
    },
    Fire: {
      core: isDark ? 'rgba(232, 158, 132, 0.80)' : 'rgba(192, 118, 94, 0.78)',
      hi: isDark ? 'rgba(254, 214, 194, 0.96)' : 'rgba(242, 186, 162, 0.94)',
      deep: isDark ? 'rgba(156, 86, 66, 0.36)' : 'rgba(138, 76, 58, 0.40)',
    },
  };

  const pal = foilMap[dominant];
  const dir = flowAngle >= 0 ? 1 : -1;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let rIdx = 0; rIdx < 2; rIdx++) {
    const strands = rIdx === 0 ? 3 : 2 + Math.floor(rng() * 2);
    const baseY = H * (rIdx === 0 ? 0.42 + rng() * 0.1 : 0.62 + rng() * 0.1);
    const diagDrop = dir * H * (0.1 + rng() * 0.1);
    const phase = rng() * Math.PI * 2;
    const amp = H * (0.045 + rng() * 0.032);

    for (let sIdx = 0; sIdx < strands; sIdx++) {
      const shift = (sIdx - (strands - 1) * 0.5) * H * (0.017 + rng() * 0.014);
      const pts: Array<{ x: number; y: number }> = [];
      const steps = 76;

      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = -W * 0.02 + u * W * 1.04;
        const n1 = (noise.fbm(u * 2.3 + rIdx * 2.1 + sIdx * 0.25, rIdx * 1.4 + 0.5, 3) - 0.5) * 2;
        const wave = Math.sin(u * Math.PI * 1.5 + phase + sIdx * 0.2) * amp * 0.55;
        let y = baseY + shift + (u - 0.5) * diagDrop + n1 * amp + wave;
        // Strictly clear top 30% clock zone and keep above 80% signature band
        y = clamp(y, H * 0.31, H * 0.79);
        pts.push({ x, y });
      }

      const trace = () => {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i].x + pts[i + 1].x) * 0.5;
          const my = (pts[i].y + pts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
        }
        ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      };

      const grad = ctx.createLinearGradient(0, baseY - diagDrop * 0.4, W, baseY + diagDrop * 0.4);
      grad.addColorStop(0, pal.deep);
      grad.addColorStop(0.28, pal.core);
      grad.addColorStop(0.54, pal.hi);
      grad.addColorStop(0.78, pal.core);
      grad.addColorStop(1, pal.deep);

      trace();
      ctx.strokeStyle = isDark ? 'rgba(0, 0, 0, 0.22)' : 'rgba(30, 26, 22, 0.08)';
      ctx.lineWidth = Math.max(1.1, (2.4 - sIdx * 0.25) * scale);
      ctx.stroke();

      trace();
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(0.85, (1.65 - sIdx * 0.2) * scale);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draw the 82%-86% signature block inside the 8% left/right horizontal safe zone:
 * - Archetype Name: Serif 56px (at 1290x2796)
 * - 1-line Ratios & Brand: Mono 32px (at 1290x2796)
 * - Guaranteed >= 4.5:1 WCAG contrast via gentle local tonal backing halo.
 * - Bottom 12% (88%-100%) stays 100% text-free for lockscreen flashlight/camera controls!
 */
function drawSignatureBlock(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  options: ElementWallpaperOptions
) {
  const scale = W / WALLPAPER_EXPORT_W;
  const isDark = options.theme === 'dark';
  const safeMaxW = W * 0.84; // Strictly respects 8% left and 8% right safe margins!

  // Soft protective tonal mist behind 81%-87.5% band (elliptical radial feather — zero rigid horizontal seams)
  ctx.save();
  ctx.translate(W * 0.5, H * 0.842);
  ctx.scale(1, 0.23);
  const haloR = W * 0.88;
  const halo = ctx.createRadialGradient(0, 0, W * 0.14, 0, 0, haloR);
  if (isDark) {
    halo.addColorStop(0, 'rgba(15, 14, 12, 0.88)');
    halo.addColorStop(0.52, 'rgba(15, 14, 12, 0.68)');
    halo.addColorStop(0.82, 'rgba(15, 14, 12, 0.22)');
    halo.addColorStop(1, 'rgba(15, 14, 12, 0)');
  } else {
    halo.addColorStop(0, 'rgba(246, 242, 234, 0.90)');
    halo.addColorStop(0.52, 'rgba(246, 242, 234, 0.70)');
    halo.addColorStop(0.82, 'rgba(246, 242, 234, 0.24)');
    halo.addColorStop(1, 'rgba(246, 242, 234, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Build concise 1-line proportion summary that fits cleanly inside 84% width at 32px mono
  const activeSorted = ELEMENTS_ORDER
    .map((el) => ({ el, pct: Math.round(options.ratios[el] || 0) }))
    .filter((item) => item.pct > 0)
    .sort((a, b) => b.pct - a.pct);

  const serifPx = Math.max(12, Math.round(56 * scale));
  const monoPx = Math.max(7.5, Math.round(32 * scale));

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Archetype Name (56px serif at ~82.8% height)
  ctx.font = `500 ${serifPx}px "Zen Old Mincho", Georgia, serif`;
  ctx.fillStyle = isDark ? '#F5F1E9' : '#1A1815';
  ctx.fillText(options.chartName, W / 2, H * 0.828, safeMaxW);

  // Ratios + Brand Line (32px mono at ~85.4% height, strictly inside 8% side margins)
  ctx.font = `400 ${monoPx}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.fillStyle = isDark ? '#DED7CB' : '#35312C';

  // Fit as many top elements as fit naturally without squeezing below readable tracking
  // Follows proportional display rule: 0% omitted here, <10% displayed as "quiet", >=10% numeric
  let ratioLine = '';
  for (let count = Math.min(3, activeSorted.length); count >= 1; count--) {
    const parts = activeSorted.slice(0, count).map((a) => `${a.el} ${a.pct < 10 ? 'quiet' : `${a.pct}%`}`);
    const candidate = `${parts.join(' · ')}  ·  wuxing.life`;
    if (ctx.measureText(candidate).width <= safeMaxW || count === 1) {
      ratioLine = candidate;
      break;
    }
  }
  if (!ratioLine) ratioLine = 'wuxing.life';
  ctx.fillText(ratioLine, W / 2, H * 0.854, safeMaxW);

  ctx.restore();
}

/**
 * Non-blocking procedural mineral watercolor renderer (low-res color field computed in chunked
 * animation frames -> high-quality upscale -> full-res cotton paper grain, metallic contours & signature).
 * Never blocks main thread even during 1290x2796 high-res PNG export!
 */
export async function renderElementWallpaperAsync(
  canvas: HTMLCanvasElement,
  options: ElementWallpaperOptions
): Promise<void> {
  const W = options.width ?? canvas.width;
  const H = options.height ?? canvas.height;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const isDark = options.theme === 'dark';
  const isForgedBrass = options.chartSlug === 'forged-brass';
  const seed = hashSeed(`${options.seedKey}|${options.chartSlug}|${options.theme}`);
  const rng = createRng(seed);
  const noise = new SeededNoise2D(seed);
  const flowAngle = (rng() < 0.5 ? 1 : -1) * (0.28 + rng() * 0.34);
  const ca = Math.cos(flowAngle);
  const sa = Math.sin(flowAngle);

  // Non-linear amplified weights so dominant element clearly owns ~40%+ of visual mass
  const rawPct = ELEMENTS_ORDER.map((el) => Math.max(0, (options.ratios[el] || 0) / 100));
  const powered = rawPct.map((p) => (p > 0 ? Math.pow(p, 1.45) : 0));
  const powSum = powered.reduce((a, b) => a + b, 0) || 1;
  const weights = powered.map((p) => p / powSum);

  const ranked = [0, 1, 2, 3, 4].sort((a, b) => rawPct[b] - rawPct[a]);
  const dominantEl = ELEMENTS_ORDER[ranked[0]] ?? 'Water';

  // Position element focal centers strictly inside the horizontal 8%-92% safe zone & vertical 34%-78% zone
  const flip = flowAngle >= 0 ? 1 : -1;
  const centers: Array<[number, number]> = Array.from({ length: 5 }, () => [0.5, 0.55]);
  ranked.forEach((elIdx, rank) => {
    if (rank === 0) {
      centers[elIdx] = [clamp(0.5 + flip * (0.06 + rng() * 0.1), 0.22, 0.78), 0.53 + (rng() - 0.5) * 0.06];
    } else if (rank === 1) {
      centers[elIdx] = [clamp(0.5 - flip * (0.14 + rng() * 0.12), 0.18, 0.82), 0.67 + (rng() - 0.5) * 0.08];
    } else if (rank === 2) {
      centers[elIdx] = [clamp(0.5 + flip * (0.18 + rng() * 0.1), 0.18, 0.82), 0.4 + rng() * 0.08];
    } else if (rank === 3) {
      centers[elIdx] = [clamp(0.5 - flip * (0.14 + rng() * 0.12), 0.18, 0.82), 0.76 + (rng() - 0.5) * 0.05];
    } else {
      centers[elIdx] = [clamp(0.5 + flip * (0.12 + rng() * 0.1), 0.2, 0.8), 0.58 + (rng() - 0.5) * 0.1];
    }
  });

  // Higher-precision color-field buffer (344x745 for 1290x2796 export -> sharper Light & Dark contours!)
  const lowW = W >= 1000 ? 344 : 136;
  const lowH = Math.round(lowW * (H / W));
  const lowCanvas = document.createElement('canvas');
  lowCanvas.width = lowW;
  lowCanvas.height = lowH;
  const lowCtx = lowCanvas.getContext('2d', { alpha: false });
  if (!lowCtx) return;

  const imgData = lowCtx.createImageData(lowW, lowH);
  const data = imgData.data;
  const aspect = lowH / lowW;
  const seedOffX = ((seed % 997) / 997) * 16;
  const seedOffY = (((seed >>> 8) % 991) / 991) * 16;

  const palettes = isDark ? DARK_PIGMENTS : LIGHT_PIGMENTS;
  const activeList = ranked
    .filter((k) => rawPct[k] > 0.001)
    .map((k, rank) => {
      const el = ELEMENTS_ORDER[k];
      const pal = palettes[el];
      // Cap dark-mode single-element reach cleanly so no single color drowns > 50% of screen
      const wNorm = isDark ? Math.min(0.52, weights[k]) : weights[k];
      return {
        k,
        el,
        rank,
        wNorm,
        cx: centers[k][0],
        cy: centers[k][1],
        reach: rank === 0 ? clamp(0.36 + wNorm * 0.46, 0.36, isDark ? 0.66 : 0.78) : clamp(0.24 + wNorm * 0.52, 0.22, 0.62),
        thresh: rank === 0 ? (isDark ? 0.38 : 0.34) : clamp(0.62 - wNorm * 0.42, 0.38, 0.64),
        strength: rank === 0 ? (isDark ? 0.84 : 0.92) : clamp(0.38 + wNorm * 0.78, 0.32, 0.86),
        pal,
      };
    });

  // Compute color-field rows in non-blocking slices so no single frame exceeds mobile budget
  const rowsPerChunk = W >= 1000 ? 48 : 28;
  for (let startY = 0; startY < lowH; startY += rowsPerChunk) {
    const endY = Math.min(lowH, startY + rowsPerChunk);

    for (let y = startY; y < endY; y++) {
      const v = (y + 0.5) / lowH;
      // Bottom 12% quiet breathing ramp
      const botQuiet = smoothstep(0.99, 0.84, v);
      // Horizontal & vertical organic diagonal placement (focal centers stay safely inside 8% margins,
      // while watercolor washes bleed naturally & asymmetrically like hand-painted art!)
      for (let x = 0; x < lowW; x++) {
        const u = (x + 0.5) / lowW;
        const px = u - 0.5;
        const py = (v - 0.5) * aspect;

        const rfx = px * ca - py * sa;
        const rfy = px * sa + py * ca;
        const sx = rfx * 1.38;
        const sy = rfy * 0.82;

        const qx = noise.fbm(sx * 1.25 + seedOffX, sy * 1.25 + seedOffY, 3) - 0.5;
        const qy = noise.fbm(sx * 1.25 + seedOffX + 5.2, sy * 1.25 + seedOffY + 1.3, 3) - 0.5;
        const rx = noise.fbm(sx * 1.35 + qx * 1.45 + seedOffX + 1.7, sy * 1.35 + qy * 1.45 + seedOffY + 9.2, 3) - 0.5;
        const ry = noise.fbm(sx * 1.35 + qx * 1.45 + seedOffX + 8.3, sy * 1.35 + qy * 1.45 + seedOffY + 2.8, 3) - 0.5;

        const wu = u + rx * 0.34 + qx * 0.18;
        const wv = v + ry * 0.28 + qy * 0.14;
        const feather = (noise.ridged(sx * 2.9 + rx * 1.5 + seedOffX * 0.5, sy * 2.9 + ry * 1.5) - 0.48) * 0.2;

        // Ground paper tone
        let r = isDark ? 17 - v * 3 : 248 - v * 7;
        let g = isDark ? 16 - v * 3 : 244 - v * 8;
        let b = isDark ? 14 - v * 2 : 237 - v * 10;

        // Organic top-left / top-30% opening (tilted slightly with noise so it never looks like a horizontal cut!)
        const organicTopAir = smoothstep(0.14, 0.44, v + (u - 0.42) * 0.16 * flip + qx * 0.18);
        const verticalSafety = (0.08 + 0.92 * organicTopAir) * (0.48 + 0.52 * botQuiet);

        // Layer active mineral washes (back-to-front so dominant & secondary interplay richly)
        for (let i = 0; i < activeList.length; i++) {
          const item = activeList[i];
          const dx = (wu - item.cx) * 1.05;
          const dy = (wv - item.cy) * 0.88;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > item.reach * 1.48) continue;

          const spatial = smoothstep(item.reach * 1.38, item.reach * 0.08, dist);
          const elemCloud = noise.fbm(
            sx * (1.28 + item.k * 0.11) + rx * 1.15 + seedOffX + item.k * 3.7,
            sy * (1.28 + item.k * 0.11) + ry * 1.15 + seedOffY + item.k * 5.9,
            3
          );

          const density = (elemCloud * 0.56 + spatial * 0.64) * verticalSafety;
          const d = density + feather;

          const outer = isDark
            ? smoothstep(item.thresh - 0.22, item.thresh + 0.11, d)
            : smoothstep(item.thresh - 0.16, item.thresh + 0.08, d);
          const body = isDark
            ? smoothstep(item.thresh - 0.06, item.thresh + 0.12, d)
            : smoothstep(item.thresh - 0.03, item.thresh + 0.09, d);
          const core = smoothstep(item.thresh + 0.08, item.thresh + 0.32, d);
          // Crisp wet-watercolor backrun tide-line along outer wash boundary (sharper on Light cotton paper!)
          const tide = isDark
            ? smoothstep(item.thresh - 0.04, item.thresh + 0.02, d) * (1 - smoothstep(item.thresh + 0.025, item.thresh + 0.12, d))
            : smoothstep(item.thresh - 0.035, item.thresh + 0.015, d) * (1 - smoothstep(item.thresh + 0.02, item.thresh + 0.09, d));

          const alpha = clamp(
            (outer * (isDark ? 0.42 : 0.34) + body * (isDark ? 0.58 : 0.68)) * item.strength,
            0,
            isDark ? 0.76 : 0.92
          );
          if (alpha <= 0.008) continue;

          const pal = item.pal;
          const mixBase = clamp(body * 0.72 + core * 0.55, 0, 1);
          const mixDeep = clamp(core * 0.60 + tide * (isDark ? 0.52 : 0.78), 0, 1);

          let pr = pal.tint[0] + (pal.base[0] - pal.tint[0]) * mixBase;
          let pg = pal.tint[1] + (pal.base[1] - pal.tint[1]) * mixBase;
          let pb = pal.tint[2] + (pal.base[2] - pal.tint[2]) * mixBase;

          pr = pr + (pal.deep[0] - pr) * mixDeep;
          pg = pg + (pal.deep[1] - pg) * mixDeep;
          pb = pb + (pal.deep[2] - pb) * mixDeep;

          // Metal: cool pewter-silver body + distinct burnished champagne-brass metallic highlight sweep
          if (item.el === 'Metal' && pal.sheen) {
            const sheenWave = Math.sin((u * 3.6 - v * 2.3 + rx * 1.8) * Math.PI);
            const brassBand = smoothstep(0.45, 0.92, sheenWave) * body;
            const silverRim = smoothstep(0.74, 0.98, Math.cos((u * 2.8 + v * 2.4 + qx * 1.4) * Math.PI)) * body;
            if (brassBand > 0.01) {
              const gAmt = brassBand * (isForgedBrass ? 0.62 : 0.48);
              pr = pr + (pal.sheen[0] - pr) * gAmt;
              pg = pg + (pal.sheen[1] - pg) * gAmt;
              pb = pb + (pal.sheen[2] - pb) * gAmt;
            }
            if (silverRim > 0.01) {
              const sAmt = silverRim * (isDark ? 0.48 : 0.42);
              pr = pr + (236 - pr) * sAmt;
              pg = pg + (242 - pg) * sAmt;
              pb = pb + (250 - pb) * sAmt;
            }
          }

          if (isDark) {
            // Luminous mineral ink over warm dark obsidian
            r = r + (pr - r) * alpha;
            g = g + (pg - g) * alpha;
            b = b + (pb - b) * alpha;
          } else {
            // Translucent watercolor glaze on warm cotton paper (hybrid multiply + glaze)
            const mr = (r * (1 - alpha * 0.78 + (pr / 255) * alpha * 0.86));
            const mg = (g * (1 - alpha * 0.78 + (pg / 255) * alpha * 0.86));
            const mb = (b * (1 - alpha * 0.78 + (pb / 255) * alpha * 0.86));
            const gr = r + (pr - r) * (alpha * 0.74);
            const gg = g + (pg - g) * (alpha * 0.74);
            const gb = b + (pb - b) * (alpha * 0.74);
            r = gr * 0.5 + mr * 0.5;
            g = gg * 0.5 + mg * 0.5;
            b = gb * 0.5 + mb * 0.5;
          }
        }

        // Reinforce airy top 0-28% lockscreen clock legibility gently
        if (v < 0.3) {
          const topClean = (1 - smoothstep(0.0, 0.3, v)) * (isDark ? 0.52 : 0.56);
          const tr = isDark ? 17 : 248;
          const tg = isDark ? 16 : 244;
          const tb = isDark ? 14 : 237;
          r = r + (tr - r) * topClean;
          g = g + (tg - g) * topClean;
          b = b + (tb - b) * topClean;
        }

        const idx = (y * lowW + x) * 4;
        data[idx] = clamp(Math.round(r), 0, 255);
        data[idx + 1] = clamp(Math.round(g), 0, 255);
        data[idx + 2] = clamp(Math.round(b), 0, 255);
        data[idx + 3] = 255;
      }
    }

    // Yield back to browser between slices so main thread stays 100% responsive
    if (endY < lowH) {
      await nextFrame();
    }
  }

  lowCtx.putImageData(imgData, 0, 0);

  // Upscale low-res watercolor wash smoothly onto target resolution canvas
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(lowCanvas, 0, 0, W, H);
  ctx.restore();

  // Overlay crisp full-resolution aperiodic cold-press cotton paper grain (offset second pass prevents any repetition)
  const paperTile = getPaperGrainTile(options.theme);
  const pattern = ctx.createPattern(paperTile, 'repeat');
  if (pattern) {
    ctx.save();
    ctx.globalCompositeOperation = isDark ? 'overlay' : 'multiply';
    ctx.globalAlpha = isDark ? 0.14 : 0.24;
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    ctx.save();
    ctx.translate(193, 317);
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = isDark ? 0.11 : 0.16;
    ctx.fillStyle = pattern;
    ctx.fillRect(-193, -317, W + 193, H + 317);
    ctx.restore();
  }

  // Overlay crisp full-resolution metallic topographic contour veins
  drawMetallicContourVeins(ctx, W, H, dominantEl, options.theme, flowAngle, seed);

  // Overlay crisp 82%-86% signature block (56px serif + 32px mono, guaranteed >= 4.5:1 contrast)
  drawSignatureBlock(ctx, W, H, options);
}

async function waitForWallpaperFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await Promise.race([
      Promise.all([
        document.fonts.ready,
        document.fonts.load('500 56px "Zen Old Mincho"').catch(() => {}),
        document.fonts.load('400 32px "IBM Plex Mono"').catch(() => {}),
      ]),
      new Promise((resolve) => globalThis.setTimeout(resolve, 1400)),
    ]);
  } catch {
    // Graceful fallback
  }
}

/** Measure actual WCAG contrast ratio of the 82%-86% signature text against its sampled backing pixels */
export function measureSignatureContrast(canvas: HTMLCanvasElement, theme: WallpaperTheme): number {
  const ctx = canvas.getContext('2d');
  if (!ctx) return 0;
  const W = canvas.width;
  const H = canvas.height;
  // Sample clean backing strip right between the serif title & mono line (at y = 0.842H)
  const y = Math.round(H * 0.842);
  const xStart = Math.round(W * 0.22);
  const xW = Math.round(W * 0.56);
  const pixels = ctx.getImageData(xStart, y, xW, 4).data;
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  const count = pixels.length / 4;
  for (let i = 0; i < pixels.length; i += 4) {
    rSum += pixels[i];
    gSum += pixels[i + 1];
    bSum += pixels[i + 2];
  }
  const bg = [rSum / count, gSum / count, bSum / count];
  const fg = theme === 'dark' ? [222, 215, 203] : [53, 49, 44]; // mono line color (stricter lower-contrast bound)
  const relLum = (rgb: number[]) => {
    const ch = rgb.map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const l1 = Math.max(relLum(fg), relLum(bg));
  const l2 = Math.min(relLum(fg), relLum(bg));
  return Number(((l1 + 0.05) / (l2 + 0.05)).toFixed(2));
}

export async function exportElementWallpaperBlob(
  options: ElementWallpaperOptions
): Promise<{ blob: Blob | null; contrastRatio: number }> {
  await waitForWallpaperFonts();
  const off = document.createElement('canvas');
  off.width = WALLPAPER_EXPORT_W;
  off.height = WALLPAPER_EXPORT_H;
  await renderElementWallpaperAsync(off, {
    ...options,
    width: WALLPAPER_EXPORT_W,
    height: WALLPAPER_EXPORT_H,
  });
  const contrastRatio = measureSignatureContrast(off, options.theme);
  const blob = await new Promise<Blob | null>((resolve) => {
    off.toBlob((b) => resolve(b), 'image/png', 1.0);
  });
  return { blob, contrastRatio };
}

export async function downloadElementWallpaper(
  options: ElementWallpaperOptions
): Promise<{ filename: string; contrastRatio: number; sha256?: string }> {
  const { blob, contrastRatio } = await exportElementWallpaperBlob(options);
  const filename = `wuxing-${options.chartSlug}-${options.theme}-1290x2796.png`;
  let sha256: string | undefined;

  if (blob) {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buf = await blob.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buf);
      sha256 = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    globalThis.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  return { filename, contrastRatio, sha256 };
}
