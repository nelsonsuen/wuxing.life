import type { FiveElement } from '@/utils/baziCalculator';
import { pickElementalWhisper } from '@/data/elementalWhispers';
import {
  getWallpaperArchetype,
  WALLPAPER_ARCHETYPE_LIST,
  type PlatePairKey,
} from '@/data/wallpaperArchetypes';

export type ElementRatios = Record<FiveElement, number>;
export type WallpaperTheme = 'light' | 'dark';

/**
 * Feature flag for the Elemental Fortune Slip overlay (v6.0: temporarily OFF
 * until the age-tiered whisper library is ready; all slip code stays archived intact).
 */
export const ENABLE_FORTUNE_SLIP = false;

export interface ElementWallpaperOptions {
  seedKey: string;
  ratios: ElementRatios;
  chartName: string;
  chartSlug: string;
  /** Explicit Day-Master primary element (Wallpaper Row; preferred over ratio-only fallback) */
  primary?: FiveElement;
  /** Explicit secondary element (Wallpaper Column; preferred over ratio-only fallback) */
  secondary?: FiveElement;
  /** Explicit lowest/missing element */
  lowest?: FiveElement;
  /** Kept optional for backwards-compatibility */
  theme?: WallpaperTheme;
  /** Toggle for the tactile Elemental Fortune Slip overlay (gated by ENABLE_FORTUNE_SLIP) */
  showPaperSlip?: boolean;
  /** Explicit whisper line override; falls back to deterministic chart whisper */
  whisperText?: string;
  /** Cycle offset when the user clicks "Draw Another Line" */
  whisperOffset?: number;
  width?: number;
  height?: number;
}

/** Export dimensions: 1290 x 2796 (native modern iPhone/Android 9:19.5 lockscreen) */
export const WALLPAPER_EXPORT_W = 1290;
export const WALLPAPER_EXPORT_H = 2796;

const ELEMENTS_ORDER: FiveElement[] = ['Metal', 'Wood', 'Water', 'Fire', 'Earth'];

/**
 * All 25 curated native 1290×2796 abstract oil-and-ink master plates in /public/wallpapers/.
 */
export const AVAILABLE_MASTER_PLATES = new Set<string>(
  WALLPAPER_ARCHETYPE_LIST.map((entry) => entry.key)
);

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Extracts Primary (dominant), Secondary, and Lowest element from a Five-Element ratio map.
 */
export function rankElements(ratios: ElementRatios): {
  primary: FiveElement;
  secondary: FiveElement;
  lowest: FiveElement;
} {
  const sorted = [...ELEMENTS_ORDER].sort((a, b) => (ratios[b] || 0) - (ratios[a] || 0));
  const primary = sorted[0] ?? 'Wood';
  const secondCandidate = sorted[1] ?? primary;
  const secondary = (ratios[secondCandidate] || 0) >= 12 ? secondCandidate : primary;
  const lowest = sorted[sorted.length - 1] ?? 'Water';
  return { primary, secondary, lowest };
}

/**
 * Resolves the exact 1:1 master plate path across all 25 Primary (Day Master) × Secondary pairings
 * (with graceful fallback to ratio-only ranking when explicit Day-Master elements are omitted).
 */
export function resolveMasterPlatePath(
  ratios: ElementRatios,
  explicit?: { primary?: FiveElement; secondary?: FiveElement; lowest?: FiveElement }
): {
  plateKey: PlatePairKey;
  plateUrl: string;
  primary: FiveElement;
  secondary: FiveElement;
  lowest: FiveElement;
} {
  const ranked = rankElements(ratios);
  const primary = explicit?.primary ?? ranked.primary;
  const secondary = explicit?.secondary ?? ranked.secondary;
  const lowest = explicit?.lowest ?? ranked.lowest;
  const archetype = getWallpaperArchetype(primary, secondary);
  const plateKey = (AVAILABLE_MASTER_PLATES.has(archetype.key)
    ? archetype.key
    : 'wood-earth') as PlatePairKey;

  return {
    plateKey,
    plateUrl: `/wallpapers/${plateKey}.webp`,
    primary,
    secondary,
    lowest,
  };
}

// In-memory image cache so preview switches & exports are instantaneous
const plateImageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadPlateImage(url: string): Promise<HTMLImageElement> {
  const cached = plateImageCache.get(url);
  if (cached) return cached;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => {
      plateImageCache.delete(url);
      reject(new Error(`Failed to load master plate: ${url}`));
    };
    img.src = url;
  });

  plateImageCache.set(url, promise);
  return promise;
}

// --- Archived Fortune Slip rendering utilities (reactivated when ENABLE_FORTUNE_SLIP = true) ---

let cachedSlipGrainTile: HTMLCanvasElement | null = null;

function getSlipPaperGrainTile(): HTMLCanvasElement {
  if (cachedSlipGrainTile) return cachedSlipGrainTile;
  const S = 128;
  const tile = document.createElement('canvas');
  tile.width = S;
  tile.height = S;
  const ctx = tile.getContext('2d')!;
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const rng = createRng(0x534c4950); // 'SLIP'

  for (let i = 0; i < S * S; i++) {
    const n = Math.round(234 + rng() * 21);
    const idx = i * 4;
    d[idx] = Math.min(255, n + 1);
    d[idx + 1] = n;
    d[idx + 2] = Math.max(0, n - 2);
    d[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = 'rgba(130, 122, 110, 0.08)';
  ctx.lineWidth = 0.6;
  for (let i = 0; i < 42; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const len = 4 + rng() * 10;
    const ang = rng() * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  cachedSlipGrainTile = tile;
  return tile;
}

async function ensureSlipFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load('italic 500 44px "Cormorant Garamond"'),
      document.fonts.load('500 20px "Manrope"'),
    ]);
  } catch {
    // Graceful system serif/sans fallback
  }
}

function wrapBalancedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  if (ctx.measureText(text).width <= maxWidth) return [text];

  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= 2) return [text];

  let bestSplit = -1;
  let bestDiff = Infinity;

  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(' ');
    const l2 = words.slice(i).join(' ');
    const w1 = ctx.measureText(l1).width;
    const w2 = ctx.measureText(l2).width;
    if (w1 <= maxWidth && w2 <= maxWidth) {
      const diff = Math.abs(w1 - w2);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestSplit = i;
      }
    }
  }

  if (bestSplit !== -1) {
    return [words.slice(0, bestSplit).join(' '), words.slice(bestSplit).join(' ')];
  }

  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (current && ctx.measureText(next).width > maxWidth) {
      lines.push(current);
      current = w;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawTrackedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  trackingPx: number
): void {
  const chars = Array.from(text);
  if (chars.length === 0) return;

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + trackingPx * Math.max(0, chars.length - 1);

  let x = cx - totalWidth * 0.5;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i]!, x, cy);
    x += widths[i]! + trackingPx;
  }
}

function drawElementalFortuneSlip(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  whisperText: string,
  chartName: string
): void {
  const scale = W / WALLPAPER_EXPORT_W;
  const slipW = Math.round(W * 0.74);
  const padX = Math.round(68 * scale);
  const padTop = Math.round(52 * scale);
  const padBottom = Math.round(44 * scale);
  const maxTextW = slipW - padX * 2;

  const quoteFontSize = Math.max(15, Math.round(58 * scale));
  const quoteLineH = Math.round(quoteFontSize * 1.38);
  const spacerGapTop = Math.round(22 * scale);
  const spacerGapBottom = Math.round(22 * scale);
  const footerFontSize = Math.max(8, Math.round(22 * scale));
  const footerTracking = Math.max(1.4, footerFontSize * 0.24);

  ctx.save();
  ctx.font = `italic 500 ${quoteFontSize}px "Cormorant Garamond", Georgia, serif`;
  const lines = wrapBalancedLines(ctx, whisperText, maxTextW);

  const quoteBlockH = lines.length * quoteLineH;
  const slipH = Math.round(
    padTop + quoteBlockH + spacerGapTop + 1 + spacerGapBottom + footerFontSize + padBottom
  );

  const slipX = Math.round((W - slipW) * 0.5);
  const centerY = Math.round(H * 0.78);
  const slipY = Math.round(centerY - slipH * 0.5);
  const radius = Math.max(1.5, Math.round(2.5 * scale));

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
  ctx.shadowBlur = Math.round(36 * scale);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.round(10 * scale);
  ctx.fillStyle = 'rgba(244, 239, 230, 0.89)';
  ctx.beginPath();
  ctx.roundRect(slipX, slipY, slipW, slipH, radius);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(slipX, slipY, slipW, slipH, radius);
  ctx.clip();
  const grainPattern = ctx.createPattern(getSlipPaperGrainTile(), 'repeat');
  if (grainPattern) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.048;
    ctx.fillStyle = grainPattern;
    ctx.fillRect(slipX, slipY, slipW, slipH);
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(44, 44, 44, 0.14)';
  ctx.lineWidth = Math.max(1, 1.2 * scale);
  ctx.beginPath();
  ctx.roundRect(slipX, slipY, slipW, slipH, radius);
  ctx.stroke();

  const inset = Math.max(2.5, Math.round(8 * scale));
  ctx.strokeStyle = 'rgba(44, 44, 44, 0.20)';
  ctx.lineWidth = Math.max(0.8, 1.15 * scale);
  ctx.beginPath();
  ctx.roundRect(
    slipX + inset,
    slipY + inset,
    slipW - inset * 2,
    slipH - inset * 2,
    Math.max(1, radius - 1)
  );
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#262422';
  ctx.font = `italic 500 ${quoteFontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const firstLineY = slipY + padTop + quoteLineH * 0.5;
  lines.forEach((line, idx) => {
    ctx.fillText(line, W * 0.5, firstLineY + idx * quoteLineH);
  });

  const ruleY = slipY + padTop + quoteBlockH + spacerGapTop;
  const ruleHalfW = Math.round(36 * scale);
  ctx.strokeStyle = 'rgba(38, 36, 34, 0.22)';
  ctx.lineWidth = Math.max(0.8, 1.15 * scale);
  ctx.beginPath();
  ctx.moveTo(W * 0.5 - ruleHalfW, ruleY);
  ctx.lineTo(W * 0.5 + ruleHalfW, ruleY);
  ctx.stroke();

  const footerY = ruleY + spacerGapBottom + footerFontSize * 0.45;
  const archiveMark = `${chartName.trim().toUpperCase()} · WUXING.LIFE`;
  ctx.fillStyle = 'rgba(38, 36, 34, 0.62)';
  ctx.font = `500 ${footerFontSize}px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif`;
  drawTrackedCenteredText(ctx, archiveMark, W * 0.5, footerY, footerTracking);

  ctx.restore();
}

/**
 * Renders the native 1290×2796 abstract oil-and-ink master plate onto a Canvas2D target.
 * - Zero device chrome, zero clock, zero percentages, zero artificial color gradients.
 * - Fortune Slip is strictly gated by ENABLE_FORTUNE_SLIP (currently false).
 */
export async function renderElementWallpaperAsync(
  canvas: HTMLCanvasElement,
  options: ElementWallpaperOptions
): Promise<{
  plateKey: PlatePairKey;
  whisperText: string;
  renderMs: number;
}> {
  const t0 = performance.now();
  const W = options.width ?? WALLPAPER_EXPORT_W;
  const H = options.height ?? WALLPAPER_EXPORT_H;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const { plateKey, plateUrl, primary, secondary, lowest } = resolveMasterPlatePath(
    options.ratios,
    {
      primary: options.primary,
      secondary: options.secondary,
      lowest: options.lowest,
    }
  );
  const canonicalArchetype = getWallpaperArchetype(primary, secondary);
  const showSlip = ENABLE_FORTUNE_SLIP && options.showPaperSlip !== false;

  const [plateImg] = await Promise.all([
    loadPlateImage(plateUrl),
    showSlip ? ensureSlipFontsLoaded() : Promise.resolve(),
  ]);

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const rawW = plateImg.naturalWidth || plateImg.width;
  const rawH = plateImg.naturalHeight || plateImg.height;

  // All 25 v6.0 master plates are pre-sized native 1290×2796 full-bleed artwork:
  // cover-fit cleanly without artificial borders, gradients, or destructive cropping.
  const coverScale = Math.max(W / rawW, H / rawH);
  const drawW = Math.round(rawW * coverScale);
  const drawH = Math.round(rawH * coverScale);
  const drawX = Math.round((W - drawW) * 0.5);
  const drawY = Math.round((H - drawH) * 0.5);

  ctx.drawImage(plateImg, 0, 0, rawW, rawH, drawX, drawY, drawW, drawH);

  const whisper =
    options.whisperText?.trim() ||
    pickElementalWhisper(primary, lowest, options.seedKey, options.whisperOffset ?? 0).text;

  if (showSlip) {
    drawElementalFortuneSlip(ctx, W, H, whisper, options.chartName || canonicalArchetype.name);
  }

  return {
    plateKey,
    whisperText: whisper,
    renderMs: Number((performance.now() - t0).toFixed(1)),
  };
}

export async function exportElementWallpaperBlob(
  options: ElementWallpaperOptions
): Promise<{ blob: Blob | null; plateKey: PlatePairKey; whisperText: string }> {
  const offscreen = document.createElement('canvas');
  offscreen.width = WALLPAPER_EXPORT_W;
  offscreen.height = WALLPAPER_EXPORT_H;

  const { plateKey, whisperText } = await renderElementWallpaperAsync(offscreen, {
    ...options,
    width: WALLPAPER_EXPORT_W,
    height: WALLPAPER_EXPORT_H,
  });

  const blob = await new Promise<Blob | null>((resolve) =>
    offscreen.toBlob((b) => resolve(b), 'image/png')
  );

  return { blob, plateKey, whisperText };
}

export async function downloadElementWallpaper(
  options: ElementWallpaperOptions
): Promise<{ filename: string; plateKey: PlatePairKey }> {
  const { blob, plateKey } = await exportElementWallpaperBlob(options);
  const slug = (options.chartSlug || 'element').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  const filename = `wuxing-${slug}-lockscreen.png`;

  if (blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  return { filename, plateKey };
}
