import type { FiveElement } from '@/utils/baziCalculator';

export interface ArchetypeProfile {
  stem: string;
  slug: string;
  name: string;
  polarity: 'Yang' | 'Yin';
  element: FiveElement;
  tagline: string;
  oneLine: string;
  ogDescription: string;
  /** Substantive editorial blocks for /reading/[slug] pages */
  nature: string;
  inBalance: string;
  outOfBalance: string;
  spacePrescription: string;
  materials: string[];
  dailyRhythm: string;
  balancingElement: FiveElement;
  accentHex: string;
}

/**
 * Pure-English 10 Day Master Archetypes (mapped 1:1 from the 10 Heavenly Stems).
 * Zero unexplained Chinese characters for Western 18-35 readers.
 */
export const ARCHETYPES: ArchetypeProfile[] = [
  {
    stem: '甲',
    slug: 'tall-cedar',
    name: 'Tall Cedar',
    polarity: 'Yang',
    element: 'Wood',
    tagline: 'Upright momentum and patient vertical reach',
    oneLine: 'You carry upright creative momentum and thrive when given clean room to grow.',
    ogDescription: 'Tall Cedar (Yang Wood) — A Five-Element profile shaped by vertical clarity, honest structure, and quiet expansion.',
    nature: 'Tall Cedar represents Yang Wood: the steady upward pull of a forest canopy toward morning light. Rather than reacting to every passing trend, you prefer to plant yourself in work that compounds over seasons. People feel a quiet dependability in your direction.',
    inBalance: 'When your elemental mix is steady, you initiate new chapters cleanly, mentor without controlling, and turn raw ideas into durable habits.',
    outOfBalance: 'When stretched too thin or boxed into rigid routines, upright Wood turns brittle—showing up as creative restlessness, frustration with slow rooms, or tension in the shoulders and jaw.',
    spacePrescription: 'Keep sightlines tall and unobstructed. Place a single architectural plant or oiled walnut tray near natural window light so your workspace echoes upward movement.',
    materials: ['American Black Walnut', 'Raw Linen', 'Living Fiddle-Leaf Foliage', 'Hinoki Cedar'],
    dailyRhythm: 'Protect the first twenty minutes after waking from incoming screens. Step outside near trees or open a window before making decisions.',
    balancingElement: 'Metal',
    accentHex: '#4E7B5E',
  },
  {
    stem: '乙',
    slug: 'spring-vine',
    name: 'Spring Vine',
    polarity: 'Yin',
    element: 'Wood',
    tagline: 'Graceful adaptability and persistent creative flow',
    oneLine: 'You bend without breaking and flourish in light-filled, living spaces.',
    ogDescription: 'Spring Vine (Yin Wood) — A Five-Element profile defined by quiet resilience, social attunement, and organic creativity.',
    nature: 'Spring Vine is Yin Wood: subtle, observant, and far stronger than it first appears. Where louder temperaments push head-on against obstacles, you find the sunlit seam around them. Your strength lies in weaving relationships, aesthetics, and timing together.',
    inBalance: 'At ease, you bring effortless warmth to studios and friendships, adapting to change without losing your personal voice.',
    outOfBalance: 'In harsh or overly clinical spaces, Spring Vine can scatter its energy—saying yes to too many commitments and forgetting to anchor its own priorities.',
    spacePrescription: 'Soften sharp right angles with organic curves—woven textiles, trailing greenery, and warm natural wood tones that invite unhurried focus.',
    materials: ['Bent Ash Wood', 'Sage Botanicals', 'Unbleached Cotton', 'Matte Jade'],
    dailyRhythm: 'Reset midday with tactile movement—stretch, water a plant, or write three priorities by hand on paper.',
    balancingElement: 'Earth',
    accentHex: '#4E7B5E',
  },
  {
    stem: '丙',
    slug: 'midday-sun',
    name: 'Midday Sun',
    polarity: 'Yang',
    element: 'Fire',
    tagline: 'Open warmth and effortless visibility',
    oneLine: 'Your presence energizes a room; gentle dusk rituals keep your flame steady.',
    ogDescription: 'Midday Sun (Yang Fire) — A Five-Element profile defined by radiant generosity, momentum, and luminous warmth.',
    nature: 'Midday Sun embodies Yang Fire: open, direct, and naturally magnetic. You rarely need to force enthusiasm—when you care about something, everyone around the table feels the lift in temperature. Clarity and honesty matter deeply to you.',
    inBalance: 'Balanced Midday Sun inspires teams, speaks plainly with kindness, and leaves rooms warmer than you found them.',
    outOfBalance: 'Running hot past sundown drains your clarity fast. Excess Fire shows up as late-night overstimulation, impulsive commitments, or burnout disguised as productivity.',
    spacePrescription: 'Design your apartment around lighting transitions. Keep daylight crisp, then shut off overhead LEDs after 6:30 PM in favor of low 2700K amber lamps.',
    materials: ['Warm Terracotta', 'Amber Fluted Glass', 'Cognac Leather', 'Beeswax'],
    dailyRhythm: 'Build a deliberate evening cool-down: dim lights, brew roasted tea, and let the last hour before sleep stay screen-free.',
    balancingElement: 'Water',
    accentHex: '#B8533E',
  },
  {
    stem: '丁',
    slug: 'hearth-ember',
    name: 'Hearth Ember',
    polarity: 'Yin',
    element: 'Fire',
    tagline: 'Focused warmth, craft, and luminous intuition',
    oneLine: 'You shine through nuance and craft—best protected from harsh, hurried glare.',
    ogDescription: 'Hearth Ember (Yin Fire) — A Five-Element profile marked by intimate warmth, deep focus, and quiet perception.',
    nature: 'Hearth Ember is Yin Fire: the steady candle flame or hearth coal that holds warmth long into the night. Unlike loud spectacle, you thrive in intimate conversation, late-evening creative work, and details most people rush past.',
    inBalance: 'When protected from noise, your intuition is razor-sharp and your creative output carries unmistakable emotional resonance.',
    outOfBalance: 'Too much frantic urgency flickers your focus. You feel depleted by fluorescent rooms, crowded schedules, and shallow small talk.',
    spacePrescription: 'Create one dedicated low-light sanctuary corner—a single glowing amber candle, matte stoneware, and warm plaster textures that shelter your attention.',
    materials: ['Unglazed Clay', 'Smoked Amber Glass', 'Brushed Bronze', 'Sandalwood'],
    dailyRhythm: 'Mark the boundary between work and evening by lighting a candle or lamp at dusk—giving your nervous system a tangible cue to soften.',
    balancingElement: 'Wood',
    accentHex: '#B8533E',
  },
  {
    stem: '戊',
    slug: 'sunlit-ridge',
    name: 'Sunlit Ridge',
    polarity: 'Yang',
    element: 'Earth',
    tagline: 'Grounded weight and calm dependability',
    oneLine: 'You anchor those around you; honest stone and open light keep your clarity sharp.',
    ogDescription: 'Sunlit Ridge (Yang Earth) — A Five-Element profile rooted in quiet steadiness, trust, and architectural calm.',
    nature: 'Sunlit Ridge represents Yang Earth: solid, unhurried, and weather-tested. Friends instinctively come to you when their week feels chaotic because your pace slows down the noise in a room. You trust what is tangible and proven.',
    inBalance: 'Grounded and open, you build lasting trust, keep complex projects steady, and make spaces feel immediately safe.',
    outOfBalance: 'Too much weight without movement can slide into stubbornness or inertia—holding onto routines or cluttered corners long after they stop serving you.',
    spacePrescription: 'Pair heavy tactile anchors (honed travertine, woven wool rugs) with crisp vertical greenery or open windows so stillness never turns stagnant.',
    materials: ['Honed Travertine', 'Heavy Wool Boucle', 'Raw Sandstone', 'Cedar'],
    dailyRhythm: 'Introduce one small intentional change each week—a fresh walking route or cleared shelf—to keep your steady rhythm aerated.',
    balancingElement: 'Wood',
    accentHex: '#A8895E',
  },
  {
    stem: '己',
    slug: 'garden-clay',
    name: 'Garden Clay',
    polarity: 'Yin',
    element: 'Earth',
    tagline: 'Tactile warmth and quiet everyday order',
    oneLine: 'You turn ordinary routines into sanctuary when visual noise stays low.',
    ogDescription: 'Garden Clay (Yin Earth) — A Five-Element profile shaped by thoughtful care, sensory grounding, and quiet harmony.',
    nature: 'Garden Clay is Yin Earth: fertile, responsive, and quietly resourceful. You notice how a mug feels in the hand, how afternoon light lands on a table, and what someone needs before they ask. Your gift is turning abstract plans into livable rituals.',
    inBalance: 'At your best, you nourish communities and creative work with remarkable patience and understated taste.',
    outOfBalance: 'Absorbing everyone else’s stress turns fertile soil heavy—showing up as overthinking, decision fatigue, or neglecting your own rest.',
    spacePrescription: 'Keep bedside and desk surfaces pared back to three honest objects: a ceramic catch-all, a warm lamp, and clean negative space.',
    materials: ['Speckled Stoneware', 'Ochre Linen', 'Matte Limestone', 'Vetiver'],
    dailyRhythm: 'Anchor your afternoon with a five-minute sensory pause—hold a warm ceramic cup with both hands, away from notifications.',
    balancingElement: 'Metal',
    accentHex: '#A8895E',
  },
  {
    stem: '庚',
    slug: 'forged-brass',
    name: 'Forged Brass',
    polarity: 'Yang',
    element: 'Metal',
    tagline: 'Decisive clarity and clean architectural edges',
    oneLine: 'You cut through ambiguity; warm materials balance your natural precision.',
    ogDescription: 'Forged Brass (Yang Metal) — A Five-Element profile built on crisp discernment, courage, and clean boundaries.',
    nature: 'Forged Brass embodies Yang Metal: direct, principled, and allergic to clutter—whether in a room, a schedule, or a conversation. You respect craft that holds its edge over decades and feel energized when a messy problem is pared back to essentials.',
    inBalance: 'Clear-eyed and fair, you make hard calls cleanly, protect your team’s focus, and bring unmistakable standards to your work.',
    outOfBalance: 'Left untempered, sharp Metal turns overly critical or rigid—making it harder to relax into imperfect, unscripted moments.',
    spacePrescription: 'Balance crisp metal silhouettes (brushed brass lamps, clean shelving) with warm tactile counterweights like cognac leather, linen, and soft warm light.',
    materials: ['Solid Brushed Brass', 'Pale Limestone', 'Oiled Walnut', 'Warm Wool'],
    dailyRhythm: 'End each workday with a three-minute physical desk reset so clean boundaries carry effortlessly into your evening.',
    balancingElement: 'Fire',
    accentHex: '#9BA0A8',
  },
  {
    stem: '辛',
    slug: 'cut-quartz',
    name: 'Cut Quartz',
    polarity: 'Yin',
    element: 'Metal',
    tagline: 'Refined discernment and quiet luminous detail',
    oneLine: 'You notice every detail in a room—intentional subtraction restores your ease.',
    ogDescription: 'Cut Quartz (Yin Metal) — A Five-Element profile defined by subtle precision, aesthetic clarity, and calm restraint.',
    nature: 'Cut Quartz is Yin Metal: luminous, finely calibrated, and deeply sensitive to proportion and tone. You rarely chase volume; you gravitate toward the single well-made object, the exact right phrase, and rooms where silence feels intentional.',
    inBalance: 'In a calm environment, your editorial eye is effortless—bringing quiet elegance and crisp insight to everything you touch.',
    outOfBalance: 'Visual clutter and chaotic noise wear you down faster than most, tipping discernment into quiet perfectionism or self-critique.',
    spacePrescription: 'Curate by subtraction. Clear thirty percent of visible items from your primary table and let clean light catch a single silver or glass vessel.',
    materials: ['925 Sterling Silver', 'Clear Quartz', 'Porcelain', 'Eucalyptus'],
    dailyRhythm: 'Choose one thing to remove from your to-do list each morning before adding anything new.',
    balancingElement: 'Water',
    accentHex: '#9BA0A8',
  },
  {
    stem: '壬',
    slug: 'open-tide',
    name: 'Open Tide',
    polarity: 'Yang',
    element: 'Water',
    tagline: 'Expansive perspective and strategic depth',
    oneLine: 'Your mind moves in wide currents; grounding textures help ideas take form.',
    ogDescription: 'Open Tide (Yang Water) — A Five-Element profile defined by wide horizons, fluid strategy, and fearless curiosity.',
    nature: 'Open Tide represents Yang Water: deep, restless, and drawn to the bigger picture. You think three steps ahead, read the undercurrents in any room, and feel most alive when exploring unfamiliar cities, disciplines, or long-range ideas.',
    inBalance: 'Channelled well, you stay remarkably calm in complexity and spot opportunities before they surface for everyone else.',
    outOfBalance: 'Without firm riverbanks, wide Water disperses—leading to twenty half-built ideas, restless late nights, or feeling untethered from daily routine.',
    spacePrescription: 'Give your big thinking physical banks: pair smoked glass and deep slate tones with substantial stone or wood furniture that anchors the room.',
    materials: ['Smoked Fluted Glass', 'Matte Obsidian', 'Honed Travertine', 'Sea Salt'],
    dailyRhythm: 'Capture floating ideas in one physical notebook before bed so your mind can settle into stillness.',
    balancingElement: 'Earth',
    accentHex: '#3F637F',
  },
  {
    stem: '癸',
    slug: 'morning-dew',
    name: 'Morning Dew',
    polarity: 'Yin',
    element: 'Water',
    tagline: 'Quiet perception and restorative stillness',
    oneLine: 'You sense subtle shifts first; gentle warmth and unhurried quiet replenish you.',
    ogDescription: 'Morning Dew (Yin Water) — A Five-Element profile shaped by quiet intuition, depth, and understated restoration.',
    nature: 'Morning Dew is Yin Water: soft, perceptive, and quietly nourishing. You pick up on subtle shifts in mood, light, and unspoken meaning long before anyone puts them into words. Solitude is not isolation for you—it is where your clarity condenses.',
    inBalance: 'Rested and unhurried, you offer rare emotional depth, poetic creativity, and a calming presence others deeply trust.',
    outOfBalance: 'Too much relentless pace chills your energy, turning quiet reflection into withdrawal, hesitation, or fog.',
    spacePrescription: 'Keep a bedside glass carafe and layer soft warm light (2700K) against cool twilight shadows so quiet evenings feel cocooning rather than stark.',
    materials: ['Borosilicate Glass', 'Slate Ceramic', 'Warm Terracotta', 'White Tea'],
    dailyRhythm: 'Claim five minutes of pure quiet with no audio or feeds each evening—letting your thoughts settle like still water.',
    balancingElement: 'Fire',
    accentHex: '#3F637F',
  },
];

export const ARCHETYPE_BY_STEM: Record<string, ArchetypeProfile> = Object.fromEntries(
  ARCHETYPES.map((a) => [a.stem, a])
);

export const ARCHETYPE_BY_SLUG: Record<string, ArchetypeProfile> = Object.fromEntries(
  ARCHETYPES.map((a) => [a.slug, a])
);

export function getArchetypeByStem(stem: string): ArchetypeProfile {
  return ARCHETYPE_BY_STEM[stem] ?? ARCHETYPES[0];
}

export function getArchetypeBySlug(slug: string): ArchetypeProfile | undefined {
  return ARCHETYPE_BY_SLUG[slug];
}
