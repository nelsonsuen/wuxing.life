import type { FiveElement } from '@/utils/baziCalculator';

export type ArtifactRatios = Record<FiveElement, number>;

export interface ArtifactHarmonic {
  freq: number;
  amp: number;
  phase: number;
}

export interface ArtifactSpec {
  seedKey: string;
  seed: number;
  dominant: FiveElement;
  secondary: FiveElement;
  lacking: FiveElement;
  ratios: ArtifactRatios;
  /** Form archetype determined by dominant element */
  formKind: 'canopy-stone' | 'ember-monolith' | 'sediment-stone' | 'meridian-disc' | 'ink-pebble';
  harmonics: ArtifactHarmonic[];
  layerCount: number;
  rotationRad: number;
  veinAngles: number[];
  grainPoints: Array<{ rNorm: number; theta: number; size: number }>;
  haloOffsets: number[];
}

const ARTIFACT_PALETTE: Record<
  FiveElement,
  { core: string; mid: string; rim: string; ink: string }
> = {
  Wood: { core: '#2E4C3A', mid: '#4E7B5E', rim: '#8BB399', ink: '#1E3126' },
  Fire: { core: '#7C3224', mid: '#B8533E', rim: '#DF9B7D', ink: '#461C14' },
  Earth: { core: '#6F583B', mid: '#A8895E', rim: '#D7C09E', ink: '#3F3222' },
  Metal: { core: '#565C64', mid: '#9BA0A8', rim: '#E5E1D8', ink: '#2F3338' },
  Water: { core: '#223A4E', mid: '#3F637F', rim: '#8CB0CA', ink: '#162634' },
};

/** FNV-1a 32-bit deterministic hash */
export function hashSeedKey(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Deterministic Mulberry32 PRNG */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pure deterministic artifact spec generator.
 * Same birthday + time ALWAYS produces the identical geometry, strata, veins, and grains.
 */
export function computeArtifactSpec(
  seedKey: string,
  ratios: ArtifactRatios,
  dominant: FiveElement,
  lacking: FiveElement
): ArtifactSpec {
  const seed = hashSeedKey(seedKey);
  const rng = createSeededRng(seed);

  const sorted = (['Wood', 'Fire', 'Earth', 'Metal', 'Water'] as FiveElement[]).sort(
    (a, b) => ratios[b] - ratios[a]
  );
  const secondary = sorted[1] ?? dominant;

  const formMap: Record<FiveElement, ArtifactSpec['formKind']> = {
    Wood: 'canopy-stone',
    Fire: 'ember-monolith',
    Earth: 'sediment-stone',
    Metal: 'meridian-disc',
    Water: 'ink-pebble',
  };

  // Organic harmonic contour shaped by elemental symmetry
  const baseIrregularity = dominant === 'Metal' ? 0.045 : dominant === 'Earth' ? 0.085 : 0.11;
  const harmonics: ArtifactHarmonic[] = [
    { freq: 2, amp: baseIrregularity * (0.6 + rng() * 0.8), phase: rng() * Math.PI * 2 },
    { freq: 3, amp: baseIrregularity * (0.45 + rng() * 0.75), phase: rng() * Math.PI * 2 },
    { freq: 5, amp: baseIrregularity * (0.2 + rng() * 0.45), phase: rng() * Math.PI * 2 },
    { freq: 7, amp: baseIrregularity * (0.08 + rng() * 0.2), phase: rng() * Math.PI * 2 },
  ];

  const layerCount = 4 + Math.floor(rng() * 3);
  const rotationRad = rng() * Math.PI * 2;

  const veinCount = Math.max(2, Math.min(7, 2 + Math.round((ratios.Wood + ratios.Metal) / 16)));
  const veinAngles: number[] = [];
  for (let i = 0; i < veinCount; i++) {
    veinAngles.push((i / veinCount) * Math.PI * 2 + (rng() - 0.5) * 0.45);
  }

  const grainCount = 42 + Math.round(ratios.Earth * 1.1);
  const grainPoints: Array<{ rNorm: number; theta: number; size: number }> = [];
  for (let i = 0; i < grainCount; i++) {
    grainPoints.push({
      rNorm: Math.sqrt(rng()) * 0.88,
      theta: rng() * Math.PI * 2,
      size: 0.6 + rng() * 1.4,
    });
  }

  const haloOffsets = [0.09 + rng() * 0.06, 0.2 + rng() * 0.09, 0.33 + rng() * 0.1];

  return {
    seedKey,
    seed,
    dominant,
    secondary,
    lacking,
    ratios: { ...ratios },
    formKind: formMap[dominant],
    harmonics,
    layerCount,
    rotationRad,
    veinAngles,
    grainPoints,
    haloOffsets,
  };
}

function traceHarmonicPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseRadius: number,
  harmonics: ArtifactHarmonic[],
  rotation: number,
  scaleX = 1,
  scaleY = 1
) {
  const steps = 96;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    let rMod = 1;
    for (const h of harmonics) {
      rMod += h.amp * Math.cos(h.freq * theta + h.phase);
    }
    const r = baseRadius * rMod;
    const x = cx + Math.cos(theta + rotation) * r * scaleX;
    const y = cy + Math.sin(theta + rotation) * r * scaleY;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/**
 * Renders the deterministic sculptural elemental artifact into a square region.
 */
export function drawGenerativeArtifact(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  spec: ArtifactSpec
) {
  const domPal = ARTIFACT_PALETTE[spec.dominant];
  const secPal = ARTIFACT_PALETTE[spec.secondary];
  const radius = size * 0.29;
  const scaleX = spec.formKind === 'sediment-stone' ? 1.12 : spec.formKind === 'canopy-stone' ? 0.92 : 1.03;
  const scaleY = spec.formKind === 'sediment-stone' ? 0.88 : spec.formKind === 'canopy-stone' ? 1.08 : 0.98;

  ctx.save();

  // 1. Subtle calibrated outer meridian ring (Metal / astronomical signature)
  ctx.strokeStyle = 'rgba(232, 228, 220, 0.16)';
  ctx.lineWidth = Math.max(0.8, size * 0.003);
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.43, 0, Math.PI * 2);
  ctx.stroke();

  // 12 subtle cardinal ticks on outer meridian
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const inner = size * (i % 3 === 0 ? 0.41 : 0.422);
    const outer = size * 0.438;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
    ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(232, 228, 220, 0.34)' : 'rgba(232, 228, 220, 0.15)';
    ctx.stroke();
  }

  // 2. Water / Ink outer diffusion halos
  for (let hIdx = 0; hIdx < spec.haloOffsets.length; hIdx++) {
    const off = spec.haloOffsets[hIdx];
    traceHarmonicPath(
      ctx,
      cx,
      cy,
      radius * (1 + off),
      spec.harmonics,
      spec.rotationRad + hIdx * 0.18,
      scaleX,
      scaleY
    );
    ctx.strokeStyle =
      hIdx === 0 ? `${domPal.rim}55` : `${secPal.mid}33`;
    ctx.lineWidth = Math.max(0.8, size * 0.0035);
    ctx.stroke();
  }

  // 3. Layered sculptural river-stone / ink-monolith body
  for (let layer = 0; layer < spec.layerCount; layer++) {
    const t = layer / Math.max(1, spec.layerCount - 1);
    const layerR = radius * (1 - t * 0.44);
    const offsetX = Math.cos(spec.rotationRad + layer * 0.9) * radius * 0.08 * t;
    const offsetY = Math.sin(spec.rotationRad + layer * 0.9) * radius * 0.08 * t;

    traceHarmonicPath(
      ctx,
      cx + offsetX,
      cy + offsetY,
      layerR,
      spec.harmonics,
      spec.rotationRad + layer * 0.14,
      scaleX,
      scaleY
    );

    const grad = ctx.createRadialGradient(
      cx + offsetX - layerR * 0.25,
      cy + offsetY - layerR * 0.28,
      layerR * 0.1,
      cx + offsetX,
      cy + offsetY,
      layerR * 1.15
    );
    if (layer === 0) {
      grad.addColorStop(0, domPal.mid);
      grad.addColorStop(0.68, domPal.core);
      grad.addColorStop(1, domPal.ink);
    } else if (layer === spec.layerCount - 1) {
      grad.addColorStop(0, `${domPal.rim}CC`);
      grad.addColorStop(1, `${secPal.core}66`);
    } else {
      grad.addColorStop(0, `${secPal.mid}66`);
      grad.addColorStop(1, `${domPal.core}88`);
    }
    ctx.fillStyle = grad;
    ctx.fill();
  }

  // 4. Tactile mineral sandstone / metallic grain clipped inside primary silhouette
  ctx.save();
  traceHarmonicPath(ctx, cx, cy, radius, spec.harmonics, spec.rotationRad, scaleX, scaleY);
  ctx.clip();

  for (const pt of spec.grainPoints) {
    const gx = cx + Math.cos(pt.theta) * radius * pt.rNorm * scaleX;
    const gy = cy + Math.sin(pt.theta) * radius * pt.rNorm * scaleY;
    ctx.fillStyle = 'rgba(244, 240, 232, 0.22)';
    const dotSize = Math.max(0.7, (pt.size / 240) * size);
    ctx.fillRect(gx, gy, dotSize, dotSize);
  }

  // Internal fine meridian / botanical veins
  ctx.strokeStyle = `${domPal.rim}88`;
  ctx.lineWidth = Math.max(0.75, size * 0.003);
  for (const angle of spec.veinAngles) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const midR = radius * 0.56;
    const endR = radius * 1.05;
    const ctrlAngle = angle + 0.22;
    ctx.quadraticCurveTo(
      cx + Math.cos(ctrlAngle) * midR,
      cy + Math.sin(ctrlAngle) * midR,
      cx + Math.cos(angle) * endR,
      cy + Math.sin(angle) * endR
    );
    ctx.stroke();
  }
  ctx.restore();

  // 5. Five proportional orbital phase dots around outer ring
  const elements: FiveElement[] = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
  elements.forEach((el, idx) => {
    const pct = spec.ratios[el];
    const ang = -Math.PI / 2 + (idx / 5) * Math.PI * 2;
    const px = cx + Math.cos(ang) * size * 0.43;
    const py = cy + Math.sin(ang) * size * 0.43;
    const dotR = Math.max(size * 0.011, size * (0.011 + (pct / 100) * 0.022));

    ctx.beginPath();
    ctx.arc(px, py, dotR, 0, Math.PI * 2);
    ctx.fillStyle = ARTIFACT_PALETTE[el].mid;
    ctx.fill();
    ctx.strokeStyle = el === spec.dominant ? '#F4F0E8' : 'rgba(244, 240, 232, 0.45)';
    ctx.lineWidth = Math.max(0.9, size * 0.004);
    ctx.stroke();
  });

  ctx.restore();
}

export interface WallpaperExportOptions {
  spec: ArtifactSpec;
  archetypeName: string;
  polarityElement: string;
  oneLine: string;
  dateLabel: string;
  filename: string;
}

/**
 * Generates and downloads a 1080x1920 (9:16) high-resolution PNG wallpaper.
 * Explicitly awaits document.fonts.ready before drawing any typography.
 */
export async function downloadWallpaperPng(options: WallpaperExportOptions): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.race([
        Promise.all([
          document.fonts.ready,
          document.fonts.load('500 64px "Zen Old Mincho"').catch(() => {}),
          document.fonts.load('400 24px "IBM Plex Mono"').catch(() => {}),
          document.fonts.load('400 28px "Manrope"').catch(() => {}),
        ]),
        new Promise((resolve) => window.setTimeout(resolve, 1800)),
      ]);
    } catch {
      // Proceed gracefully with system fallbacks if offline
    }
  }

  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Warm charcoal-obsidian ground (#0E0D0B)
  ctx.fillStyle = '#0E0D0B';
  ctx.fillRect(0, 0, W, H);

  // 2. Subtle seeded elemental background texture (consistent with birthday seed)
  const rng = createSeededRng(options.spec.seed ^ 0x51a7f3);
  const elements: FiveElement[] = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];

  // Delicate sedimentary sand horizon at bottom
  ctx.fillStyle = 'rgba(168, 137, 94, 0.14)';
  for (let i = 0; i < 160; i++) {
    const sx = rng() * W;
    const sy = H - 220 + rng() * 220;
    const sz = 1.5 + rng() * 2.5;
    ctx.fillRect(sx, sy, sz, sz);
  }

  // Seeded quiet elemental motes across canvas proportional to user's ratios
  for (const el of elements) {
    const count = Math.round(options.spec.ratios[el] * 1.4);
    const pal = ARTIFACT_PALETTE[el];
    for (let i = 0; i < count; i++) {
      const px = rng() * W;
      const py = rng() * H;
      if (el === 'Water') {
        ctx.beginPath();
        ctx.arc(px, py, 14 + rng() * 52, 0, Math.PI * 2);
        ctx.strokeStyle = `${pal.mid}26`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (el === 'Wood') {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + (rng() - 0.5) * 18, py - 24 - rng() * 48);
        ctx.strokeStyle = `${pal.mid}38`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (el === 'Metal') {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rng() * Math.PI);
        ctx.fillStyle = `${pal.rim}33`;
        ctx.fillRect(-6, -1.2, 12, 2.4);
        ctx.restore();
      } else {
        ctx.fillStyle = `${pal.mid}44`;
        ctx.beginPath();
        ctx.arc(px, py, 1.5 + rng() * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Thin archival gallery frame
  ctx.strokeStyle = 'rgba(244, 240, 232, 0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, W - 112, H - 112);

  // 3. Top archival metadata (clears mobile lock-screen clock zone nicely)
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9D968A';
  ctx.font = '400 22px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(`FIVE ELEMENTS  ·  ${options.dateLabel.toUpperCase()}`, W / 2, 430);

  // 4. Centerpiece Deterministic Generative Artifact
  drawGenerativeArtifact(ctx, W / 2, 830, 620, options.spec);

  // 5. Archetype Typography
  ctx.fillStyle = '#B8533E';
  ctx.font = '500 22px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(options.polarityElement.toUpperCase(), W / 2, 1235);

  ctx.fillStyle = '#F4F0E8';
  ctx.font = '500 72px "Zen Old Mincho", Georgia, serif';
  ctx.fillText(options.archetypeName, W / 2, 1320);

  // Wrap 1-sentence description cleanly across max 2 lines
  ctx.fillStyle = '#BEB7AA';
  ctx.font = '400 28px "Manrope", -apple-system, sans-serif';
  const words = options.oneLine.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > 760 && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  lines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, W / 2, 1388 + idx * 42);
  });

  // 6. Clean 5-Element Proportional Ratio Strip
  const barX = 160;
  const barY = 1525;
  const barW = W - 320;
  const barH = 12;
  let cursorX = barX;
  for (const el of elements) {
    const segW = (options.spec.ratios[el] / 100) * barW;
    ctx.fillStyle = ARTIFACT_PALETTE[el].mid;
    ctx.fillRect(cursorX, barY, segW, barH);
    cursorX += segW;
  }

  // Ratio labels below bar
  ctx.font = '400 20px "IBM Plex Mono", ui-monospace, monospace';
  const colW = barW / 5;
  elements.forEach((el, idx) => {
    const cx = barX + colW * idx + colW / 2;
    ctx.fillStyle = el === options.spec.dominant ? '#F4F0E8' : '#9D968A';
    ctx.fillText(`${el.toUpperCase()} ${options.spec.ratios[el]}%`, cx, barY + 48);
  });

  // 7. Quiet Colophon Footer
  ctx.fillStyle = '#746E64';
  ctx.font = '400 20px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('WUXING.LIFE  ·  ONE LIVING CALENDAR', W / 2, 1790);

  // Export PNG Blob & trigger download
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = options.filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
