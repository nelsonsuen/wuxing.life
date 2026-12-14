import type { FiveElement } from '@/utils/baziCalculator';

/**
 * Curated Elemental Fortune Slips (v5.1)
 *
 * Editorial voice: Modern Eastern philosophy meets Aesop / Kinfolk minimalism.
 * Rules:
 * - 100% English (zero Chinese characters, zero percentages, zero clichés)
 * - Strictly 6–12 words per line
 * - Tailored to the user's real elemental tension (dominant + lowest/missing element)
 */

export const ELEMENTAL_WHISPERS_BY_DOMINANT: Record<FiveElement, readonly string[]> = {
  Wood: [
    'Grow upward, yet let the ground hold your weight.',
    'Even the fastest branch pauses to gather light.',
    'Roots move in silence long before the canopy opens.',
    'Bend with the crosswind, never with the hurry.',
    'A clear clearing gives the next season room to rise.',
  ],
  Water: [
    'Still water sees far; a quiet ember keeps it moving.',
    'Depth does not need to announce its current.',
    'Follow the low path until the wider shore appears.',
    'What yields around the stone eventually shapes the valley.',
    'Let the surface settle before you read the reflection.',
  ],
  Fire: [
    'Not every spark is meant to become a blaze.',
    'Hold your warmth close until the room is ready.',
    'Brighter is rarely clearer; tend the steady coal instead.',
    'Let dusk cool what noon left unfinished.',
    'Light travels farthest when it is not rushing.',
  ],
  Earth: [
    'What is built to endure still needs room to breathe.',
    'Steady hands shape more than hurried ones.',
    'Weight becomes anchor only when the air can move.',
    'Keep the table clear for what actually belongs.',
    'Patience is a form of architecture, not delay.',
  ],
  Metal: [
    'Precision clears the path; softness makes it worth walking.',
    'Leave space between the edges for light to enter.',
    'Remove one unnecessary thing before adding another.',
    'Clean boundaries protect what warmth needs to grow.',
    'True clarity never raises its voice to be heard.',
  ],
};

/**
 * Tension-specific lead whispers keyed by `${dominant}-${lowest}`.
 * Placed first in the candidate pool when a chart carries that exact elemental tension.
 */
export const ELEMENTAL_TENSION_WHISPERS: Partial<Record<`${FiveElement}-${FiveElement}`, string>> = {
  'Wood-Earth': 'Grow upward, yet let the ground hold your weight.',
  'Wood-Metal': 'Trim one stray branch so the main trunk climbs true.',
  'Wood-Water': 'Even tall cedar drinks quietly from unseen rain.',
  'Wood-Fire': 'Green wood warms slowly, then burns clean and long.',

  'Water-Fire': 'Still water sees far; a quiet ember keeps it moving.',
  'Water-Earth': 'A river finds its voice only within steady banks.',
  'Water-Wood': 'Give the tide something living to nourish along the shore.',
  'Water-Metal': 'Clear vessels keep deep currents from scattering.',

  'Fire-Water': 'A steady flame keeps cool water near the hearth.',
  'Fire-Earth': 'Ash and clay turn fleeting heat into lasting craft.',
  'Fire-Metal': 'Focus the glare until only the cleanest edge remains.',
  'Fire-Wood': 'Feed the flame sparingly so tomorrow still has timber.',

  'Earth-Wood': 'What is built to endure still needs room to breathe.',
  'Earth-Water': 'Dry clay softens the moment you invite rain in.',
  'Earth-Metal': 'Carve away the excess until the stone feels light.',
  'Earth-Fire': 'A quiet kiln turns patient earth into warm stoneware.',

  'Metal-Fire': 'Precision clears the path; softness makes it worth walking.',
  'Metal-Wood': 'Let something unscripted soften the clean line.',
  'Metal-Water': 'Even tempered steel rests easier beside moving water.',
  'Metal-Earth': 'Sharp discernment lands gently when anchored in solid ground.',
};

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Returns the deduplicated ordered pool of curated whispers (4–6 lines) for a chart.
 */
export function getElementalWhisperPool(dominant: FiveElement, lowest?: FiveElement): string[] {
  const pool: string[] = [];
  if (lowest && lowest !== dominant) {
    const tensionLine = ELEMENTAL_TENSION_WHISPERS[`${dominant}-${lowest}`];
    if (tensionLine) pool.push(tensionLine);
  }
  for (const line of ELEMENTAL_WHISPERS_BY_DOMINANT[dominant]) {
    if (!pool.includes(line)) pool.push(line);
  }
  return pool;
}

/**
 * Deterministically picks an editorial whisper from the chart's pool, with an
 * interactive cycle offset for the "Draw Another Line" micro-button.
 */
export function pickElementalWhisper(
  dominant: FiveElement,
  lowest: FiveElement | undefined,
  seedKey: string,
  cycleOffset = 0
): { text: string; index: number; total: number } {
  const pool = getElementalWhisperPool(dominant, lowest);
  const baseIdx = hashSeed(`${seedKey}|${dominant}|${lowest ?? ''}`) % pool.length;
  const idx = ((baseIdx + cycleOffset) % pool.length + pool.length) % pool.length;
  return {
    text: pool[idx] ?? pool[0]!,
    index: idx,
    total: pool.length,
  };
}
