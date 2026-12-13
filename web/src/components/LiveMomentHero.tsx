import { useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import { ArrowRight, Clock, RotateCcw, Sparkles } from 'lucide-react';
import {
  calculateBaZiFiveElements,
  FIVE_ELEMENT_META,
  FIVE_ELEMENT_ORDER,
  type BaZiCalculationResult,
  type FiveElement,
} from '@/utils/baziCalculator';
import {
  DAY_MASTER_STORIES,
  ELEMENT_HERO_PLATES,
  getLiveMomentSnapshot,
  type LiveMomentSnapshot,
} from '@/utils/liveMoment';

interface LiveMomentHeroProps {
  /** Initial [year, month(1-12), day, hour, minute, second] for bit-identical SSR hydration */
  initialParts: [number, number, number, number, number, number];
}

const ORBIT_ANGLES: Record<FiveElement, number> = {
  Fire: -90,
  Earth: -18,
  Metal: 54,
  Water: 126,
  Wood: 198,
};

/** Luminous mineral gradients & glow tokens for the dark Kinetic Spectrometer */
const ELEMENT_BAR_STYLE: Record<
  FiveElement,
  { crest: string; base: string; glow: string; text: string }
> = {
  Wood: {
    crest: '#72B88C',
    base: '#2B513B',
    glow: 'rgba(114, 184, 140, 0.52)',
    text: '#9AD4B0',
  },
  Fire: {
    crest: '#EF7C63',
    base: '#8D3325',
    glow: 'rgba(239, 124, 99, 0.55)',
    text: '#F5A593',
  },
  Earth: {
    crest: '#DFB67E',
    base: '#7D5E38',
    glow: 'rgba(223, 182, 126, 0.50)',
    text: '#E8CAA0',
  },
  Metal: {
    crest: '#D0D6DE',
    base: '#5C626B',
    glow: 'rgba(208, 214, 222, 0.45)',
    text: '#E0E4EA',
  },
  Water: {
    crest: '#6AA4D6',
    base: '#213B52',
    glow: 'rgba(106, 164, 214, 0.56)',
    text: '#97C4EA',
  },
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((cx + r * Math.cos(rad)).toFixed(2)),
    y: Number((cy + r * Math.sin(rad)).toFixed(2)),
  };
}

export default function LiveMomentHero({ initialParts }: LiveMomentHeroProps) {
  const [nowDate, setNowDate] = useState<Date>(
    () =>
      new Date(
        initialParts[0],
        initialParts[1] - 1,
        initialParts[2],
        initialParts[3],
        initialParts[4],
        initialParts[5]
      )
  );
  const [mounted, setMounted] = useState(false);

  // Mode: 'live' (Born right now) | 'personal' (User's own birth moment)
  const [mode, setMode] = useState<'live' | 'personal'>('live');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [showTime, setShowTime] = useState(false);
  const [personalBazi, setPersonalBazi] = useState<BaZiCalculationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Optional visual plate preview override when hovering/clicking element dots
  const [previewPlate, setPreviewPlate] = useState<FiveElement | null>(null);

  useEffect(() => {
    setMounted(true);
    setNowDate(new Date());
    const timer = window.setInterval(() => {
      setNowDate(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const liveSnapshot: LiveMomentSnapshot = useMemo(
    () => getLiveMomentSnapshot(nowDate),
    [nowDate]
  );

  const activeBazi = mode === 'personal' && personalBazi ? personalBazi : liveSnapshot.bazi;
  const activeDominant = activeBazi.dominantElement;
  const activeLacking = activeBazi.lackingElement;
  const activeDominantMeta = FIVE_ELEMENT_META[activeDominant];
  const activeLackingMeta = FIVE_ELEMENT_META[activeLacking];
  const activeDayMaster = activeBazi.dayMaster;
  const activeStory = DAY_MASTER_STORIES[activeDayMaster.stem] ?? liveSnapshot.story;

  // Visual photography plate responds to the active moment's dominant element (or user preview)
  const visualElement: FiveElement = previewPlate ?? activeDominant;
  const visualPlate = ELEMENT_HERO_PLATES[visualElement];

  function handlePersonalSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!birthDate) {
      setError('Choose your birth date to compare.');
      return;
    }
    try {
      const hasTime = showTime && Boolean(birthTime);
      const calc = calculateBaZiFiveElements({
        birthDate,
        birthTime: hasTime ? birthTime : undefined,
        unknownTime: !hasTime,
      });
      setPersonalBazi(calc);
      setMode('personal');
      setPreviewPlate(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to calculate birth moment.');
    }
  }

  function handleReturnToLive() {
    setMode('live');
    setPreviewPlate(null);
    setError(null);
  }

  const pillarsList = [
    activeBazi.pillars.year,
    activeBazi.pillars.month,
    activeBazi.pillars.day,
    activeBazi.pillars.hour,
  ];

  const secondAngle = liveSnapshot.secondsProgress * 360 - 90;
  const secondDot = polarToCartesian(160, 160, 128, secondAngle);

  return (
    <section className="mx-auto max-w-6xl px-5 pt-5 pb-12 md:px-8 md:pt-7 md:pb-14">
      <div className="grid items-stretch gap-7 lg:grid-cols-12">
        {/* LEFT COLUMN (5 cols): Live Astronomical Clock + Newborn/Personal Readout + Inline Bridge */}
        <div className="flex flex-col justify-between lg:col-span-5">
          <div>
            {/* Live Pulse / Mode Switcher Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border border-[#DCD6C9] bg-[#FAF8F3] px-3 py-2 font-mono text-[10px] tracking-[0.14em] uppercase">
              <div className="flex items-center gap-2 text-[#24262B]">
                <span className="relative flex h-2 w-2">
                  <span
                    className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
                      mode === 'live' ? 'animate-ping bg-[#B84233]' : ''
                    }`}
                  />
                  <span
                    className="relative inline-flex h-2 w-2 rounded-full"
                    style={{
                      backgroundColor:
                        mode === 'live' ? '#B84233' : activeDominantMeta.colorHex,
                    }}
                  />
                </span>
                <span className="font-medium">
                  {mode === 'live' ? 'LIVE' : 'YOUR MOMENT'}
                </span>
                <span className="text-[#8C8E94]">·</span>
                <span className="tabular-nums text-[#4C4F56]">
                  {mode === 'live'
                    ? `${liveSnapshot.formattedDate} · ${mounted ? liveSnapshot.formattedTime : liveSnapshot.hhmm}`
                    : `${birthDate}${showTime && birthTime ? ` · ${birthTime}` : ''}`}
                </span>
              </div>

              {mode === 'personal' ? (
                <button
                  type="button"
                  onClick={handleReturnToLive}
                  className="inline-flex cursor-pointer items-center gap-1 text-[#B84233] transition hover:text-[#24262B]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Live Now</span>
                </button>
              ) : (
                <span className="text-[#676A70]">
                  {liveSnapshot.solarTermZh} · {liveSnapshot.shichen.zhLabel}
                </span>
              )}
            </div>

            {/* Dynamic Poetic Headline */}
            <h1 className="mt-3.5 font-serif text-[2rem] font-medium leading-[1.08] text-[#24262B] sm:text-4xl lg:text-[2.45rem]">
              {mode === 'live' ? (
                <>
                  A child born this second carries mostly{' '}
                  <span style={{ color: activeDominantMeta.displayHex }}>
                    {activeDominantMeta.key}
                  </span>
                  .
                </>
              ) : (
                <>
                  The moment you arrived carried mostly{' '}
                  <span style={{ color: activeDominantMeta.displayHex }}>
                    {activeDominantMeta.key}
                  </span>
                  .
                </>
              )}
            </h1>

            {/* Concise Day Master Story (1 line) */}
            <p className="mt-2.5 text-[14px] leading-snug text-[#5C6067]">
              <span className="font-medium text-[#24262B]">
                {activeDayMaster.stem}
                {activeDayMaster.meta.zhName} {activeStory.title}
              </span>{' '}
              — {mode === 'live' ? activeStory.newbornLine : activeStory.personalLine}
            </p>

            {/* Compact 4-Pillar Stamps + Next Shichen Countdown */}
            <div className="mt-3.5 grid grid-cols-4 gap-px border border-[#DCD6C9] bg-[#DCD6C9]">
              {pillarsList.map((pillar, idx) => {
                const labels = ['Year', 'Month', 'Day', 'Hour'];
                if (!pillar) {
                  return (
                    <div key={labels[idx]} className="bg-[#FAF8F3] px-2 py-2 text-center">
                      <p className="font-mono text-[9px] tracking-[0.14em] text-[#8C8E94] uppercase">
                        {labels[idx]}
                      </p>
                      <p className="mt-0.5 font-serif text-base text-[#B5B0A6]">—</p>
                      <p className="font-mono text-[9px] text-[#8C8E94]">Optional</p>
                    </div>
                  );
                }
                const ganMeta = FIVE_ELEMENT_META[pillar.ganElement];
                const zhiMeta = FIVE_ELEMENT_META[pillar.zhiMainElement];
                return (
                  <div key={pillar.label} className="bg-[#FAF8F3] px-2 py-2 text-center">
                    <p className="font-mono text-[9px] tracking-[0.14em] text-[#8C8E94] uppercase">
                      {pillar.label}
                    </p>
                    <p className="mt-0.5 font-serif text-base font-medium tracking-wider text-[#24262B]">
                      {pillar.ganZhi}
                    </p>
                    <div className="mt-1 flex items-center justify-center gap-1">
                      <span
                        className="h-1.5 w-1.5"
                        title={pillar.ganElement}
                        style={{ backgroundColor: ganMeta.colorHex }}
                      />
                      <span
                        className="h-1.5 w-1.5"
                        title={pillar.zhiMainElement}
                        style={{ backgroundColor: zhiMeta.colorHex }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Kinetic 5-Element Luminous Equalizer Spectrometer */}
            <div className="mt-3.5 border border-[#24262B] bg-[#1C1E22] px-3.5 pt-2.5 pb-2.5 text-[#FAF8F3]">
              {/* Top Spectrometer Telemetry */}
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2 font-mono text-[9.5px] tracking-[0.14em] uppercase">
                <span className="text-[#A8AAB2]">ELEMENT SPECTRUM</span>
                <div className="flex items-center gap-2.5">
                  <span style={{ color: ELEMENT_BAR_STYLE[activeDominant].text }}>
                    PEAK {activeDominantMeta.zhName} {activeBazi.percentages[activeDominant]}%
                  </span>
                  <span className="text-white/20">|</span>
                  <span className="text-[#E59A76]">
                    NEED {activeLackingMeta.zhName} {activeBazi.percentages[activeLacking]}%
                  </span>
                </div>
              </div>

              {/* 5 Interactive Rising Energy Columns */}
              <div className="relative mt-3 grid grid-cols-5 gap-2">
                {/* Calibrated horizontal guide hairlines */}
                <div className="pointer-events-none absolute inset-x-0 top-5 bottom-8 flex flex-col justify-between">
                  <div className="border-t border-dashed border-white/10" />
                  <div className="border-t border-dashed border-white/10" />
                  <div className="border-t border-white/15" />
                </div>

                {FIVE_ELEMENT_ORDER.map((el) => {
                  const m = FIVE_ELEMENT_META[el];
                  const bar = ELEMENT_BAR_STYLE[el];
                  const pct = activeBazi.percentages[el];
                  const maxPct = Math.max(
                    ...FIVE_ELEMENT_ORDER.map((k) => activeBazi.percentages[k]),
                    35
                  );
                  // Scale visually against the chart's peak so differences read dramatically
                  const fillHeightPct = pct === 0 ? 0 : Math.max(12, Math.round((pct / maxPct) * 100));
                  const isDom = el === activeDominant;
                  const isLack = el === activeLacking;
                  const isPreviewed = visualElement === el;

                  return (
                    <button
                      key={el}
                      type="button"
                      onClick={() => setPreviewPlate(el === activeDominant ? null : el)}
                      title={`Inspect ${el} (${pct}%)`}
                      className="group relative z-10 flex cursor-pointer flex-col items-center focus:outline-none"
                    >
                      {/* Bold Tabular Percentage Readout */}
                      <span
                        className={`font-mono text-[11px] font-medium tabular-nums transition ${
                          isDom
                            ? 'text-[#FAF8F3]'
                            : isLack
                              ? 'text-[#E59A76]'
                              : 'text-[#B2B5BD] group-hover:text-[#FAF8F3]'
                        }`}
                      >
                        {pct}%
                      </span>

                      {/* Vertical Energy Column Chamber */}
                      <div
                        className={`relative mt-1 flex h-[54px] w-full max-w-[38px] items-end overflow-hidden border transition duration-300 ${
                          isPreviewed
                            ? 'border-white/45 bg-white/[0.06]'
                            : 'border-white/12 bg-white/[0.03] group-hover:border-white/30'
                        }`}
                      >
                        {pct > 0 ? (
                          <div
                            className="relative w-full transition-all duration-700 ease-out"
                            style={{
                              height: `${fillHeightPct}%`,
                              background: `linear-gradient(to top, ${bar.base} 0%, ${bar.crest} 100%)`,
                              boxShadow: isDom
                                ? `0 0 18px ${bar.glow}`
                                : `0 0 10px ${bar.glow}`,
                            }}
                          >
                            {/* Luminous Top Meniscus Crest */}
                            <div
                              className="h-[2.5px] w-full"
                              style={{ backgroundColor: '#FAF8F3', opacity: isDom ? 0.95 : 0.65 }}
                            />
                            {/* Rising Light Sheen on Dominant / Previewed Column */}
                            {(isDom || isPreviewed) && (
                              <div
                                className="animate-bar-sheen pointer-events-none absolute inset-x-0 top-0 h-8"
                                style={{
                                  background:
                                    'linear-gradient(to bottom, transparent, rgba(255,255,255,0.45), transparent)',
                                }}
                              />
                            )}
                          </div>
                        ) : (
                          /* Empty / 0% Lacking Chamber Indicator */
                          <div className="flex h-full w-full items-center justify-center">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#E59A76]" />
                          </div>
                        )}
                      </div>

                      {/* Element Character & Status Tag */}
                      <div className="mt-1.5 flex flex-col items-center leading-none">
                        <span
                          className="font-serif text-[13px] font-medium transition"
                          style={{
                            color: isDom || isPreviewed ? bar.text : '#D4D6DC',
                          }}
                        >
                          {m.zhName}
                        </span>
                        <span
                          className={`mt-0.5 font-mono text-[8px] tracking-[0.1em] uppercase ${
                            isDom
                              ? 'text-[#FAF8F3]'
                              : isLack
                                ? 'text-[#E59A76]'
                                : 'text-[#8C8E94]'
                          }`}
                        >
                          {isDom ? 'PEAK' : isLack ? 'LOW' : el.slice(0, 3)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* INLINE CONVERSION BRIDGE: Explore Your Own Birth Moment */}
          <div className="mt-3.5 border border-[#24262B] bg-[#FAF8F3] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] font-medium tracking-[0.15em] text-[#B84233] uppercase">
                {mode === 'live' ? 'What about the moment you were born?' : 'Try another date or go deeper'}
              </p>
              {mode === 'live' && (
                <span className="inline-flex items-center gap-1 font-mono text-[9px] text-[#8C8E94] tabular-nums">
                  <Clock className="h-2.5 w-2.5" />
                  {liveSnapshot.shichen.nextZhLabel} in {liveSnapshot.shichen.countdown}
                </span>
              )}
            </div>

            <form onSubmit={handlePersonalSubmit} className="mt-2.5 space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="date"
                  aria-label="Your birth date"
                  min="1900-01-01"
                  max="2099-12-31"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="min-w-0 flex-1 border border-[#CFC9BC] bg-white px-3 py-2 font-mono text-xs text-[#24262B] focus:border-[#24262B] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 border border-[#24262B] bg-[#24262B] px-4 py-2 font-mono text-[11px] font-medium tracking-[0.12em] text-[#FAF8F3] uppercase transition hover:border-[#B84233] hover:bg-[#B84233]"
                >
                  <span>{mode === 'live' ? 'Reveal Mine' : 'Update'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {showTime ? (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    aria-label="Optional birth time"
                    value={birthTime}
                    onChange={(e) => setBirthTime(e.target.value)}
                    className="w-40 border border-[#CFC9BC] bg-white px-3 py-1.5 font-mono text-xs text-[#24262B] focus:border-[#24262B] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setShowTime(false);
                      setBirthTime('');
                    }}
                    className="cursor-pointer font-mono text-[10px] text-[#8C8E94] hover:text-[#24262B]"
                  >
                    Hide time
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setShowTime(true)}
                    className="cursor-pointer font-mono text-[10px] tracking-[0.06em] text-[#676A70] underline underline-offset-2 hover:text-[#24262B]"
                  >
                    + Add birth time (optional)
                  </button>
                  <a
                    href="/calculator"
                    className="inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.08em] text-[#24262B] uppercase underline underline-offset-2 hover:text-[#B84233]"
                  >
                    <Sparkles className="h-2.5 w-2.5 text-[#B84233]" />
                    Full Chart →
                  </a>
                </div>
              )}

              {error && <p className="font-mono text-[11px] text-[#B84233]">{error}</p>}
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols): Element-Reactive Photography Plate + Animated SVG Astrolabe */}
        <div className="flex flex-col lg:col-span-7">
          <figure className="flex h-full flex-col justify-between border border-[#DCD6C9] bg-[#FAF8F3] p-3">
            <div className="relative flex-1 overflow-hidden bg-[#1C1E22] min-h-[340px] sm:min-h-[420px]">
              {/* Crossfading 5-Element Photography Layers */}
              {FIVE_ELEMENT_ORDER.map((el) => {
                const plate = ELEMENT_HERO_PLATES[el];
                const isVisible = el === visualElement;
                return (
                  <img
                    key={el}
                    src={plate.src}
                    alt={plate.alt}
                    loading={el === activeDominant ? 'eager' : 'lazy'}
                    className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ease-out ${
                      isVisible ? 'scale-100 opacity-100' : 'scale-105 opacity-0'
                    }`}
                  />
                );
              })}

              {/* Atmospheric tonal gradient for astrolabe & caption clarity */}
              <div
                className="pointer-events-none absolute inset-0 transition-colors duration-700"
                style={{
                  background: `radial-gradient(circle at 50% 44%, rgba(24, 26, 30, 0.42) 0%, rgba(24, 26, 30, 0.24) 48%, rgba(24, 26, 30, 0.62) 100%)`,
                }}
              />

              {/* Top-left Observatory Telemetry Badge */}
              <div className="absolute top-3.5 left-3.5 flex items-center gap-2 border border-[#FAF8F3]/25 bg-[#1C1E22]/75 px-3 py-1.5 font-mono text-[10px] tracking-[0.16em] text-[#FAF8F3] uppercase backdrop-blur-md">
                <span
                  className="h-2 w-2"
                  style={{ backgroundColor: FIVE_ELEMENT_META[visualElement].colorHex }}
                />
                <span>
                  {previewPlate
                    ? `PREVIEW · ${FIVE_ELEMENT_META[previewPlate].zhName} ${previewPlate}`
                    : mode === 'live'
                      ? `BORN NOW · ${liveSnapshot.solarTermZh} ${liveSnapshot.solarTermEn}`
                      : `YOUR BIRTH SKY · ${activeBazi.solarTermContext.prevJieName}`}
                </span>
              </div>

              {/* Animated SVG Five-Element Astrolabe Dial */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-12">
                <svg
                  viewBox="0 0 320 320"
                  className="h-[250px] w-[250px] sm:h-[296px] sm:w-[296px]"
                  role="img"
                  aria-label="Live Five-Element orbital astrolabe"
                >
                  {/* Ambient Element Breathing Halo */}
                  <circle
                    cx="160"
                    cy="160"
                    r="82"
                    fill={visualPlate.ambientGlow}
                    className="animate-breathe"
                  />

                  {/* Outer Slowly Rotating 24-Solar-Term Dial */}
                  <g className="animate-orbit-slow">
                    <circle
                      cx="160"
                      cy="160"
                      r="128"
                      fill="none"
                      stroke="rgba(250, 248, 243, 0.32)"
                      strokeWidth="1"
                    />
                    {Array.from({ length: 24 }).map((_, i) => {
                      const angle = i * 15 - 90;
                      const p1 = polarToCartesian(160, 160, 122, angle);
                      const p2 = polarToCartesian(160, 160, 128, angle);
                      return (
                        <line
                          key={i}
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke={i % 6 === 0 ? 'rgba(250, 248, 243, 0.85)' : 'rgba(250, 248, 243, 0.35)'}
                          strokeWidth={i % 6 === 0 ? 1.4 : 0.8}
                        />
                      );
                    })}
                  </g>

                  {/* Inner Reverse-Rotating Dashed Orbit */}
                  <circle
                    cx="160"
                    cy="160"
                    r="94"
                    fill="none"
                    stroke="rgba(250, 248, 243, 0.35)"
                    strokeWidth="1"
                    strokeDasharray="3 5"
                    className="animate-orbit-reverse"
                  />

                  {/* Subtle Pentagon Web Connecting the 5 Phases */}
                  <polygon
                    points={FIVE_ELEMENT_ORDER.map((el) => {
                      const pt = polarToCartesian(160, 160, 94, ORBIT_ANGLES[el]);
                      return `${pt.x},${pt.y}`;
                    }).join(' ')}
                    fill="none"
                    stroke="rgba(250, 248, 243, 0.22)"
                    strokeWidth="0.9"
                  />

                  {/* Live Ticking Second-Hand Spark on Outer Ring */}
                  {mode === 'live' && (
                    <circle
                      cx={secondDot.x}
                      cy={secondDot.y}
                      r="3.2"
                      fill="#FAF8F3"
                    />
                  )}

                  {/* Center Day Master Core */}
                  <circle
                    cx="160"
                    cy="160"
                    r="38"
                    fill="rgba(28, 30, 34, 0.78)"
                    stroke="rgba(250, 248, 243, 0.55)"
                    strokeWidth="1.2"
                  />
                  <text
                    x="160"
                    y="157"
                    textAnchor="middle"
                    fill="#FAF8F3"
                    style={{ fontFamily: 'var(--font-serif)', fontSize: '26px', fontWeight: 500 }}
                  >
                    {activeDominantMeta.zhName}
                  </text>
                  <text
                    x="160"
                    y="175"
                    textAnchor="middle"
                    fill="#D8CFC2"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '9px',
                      letterSpacing: '0.16em',
                    }}
                  >
                    {activeBazi.percentages[activeDominant]}% {activeDominant.toUpperCase()}
                  </text>

                  {/* 5 Proportional Orbital Element Nodes */}
                  {FIVE_ELEMENT_ORDER.map((el) => {
                    const meta = FIVE_ELEMENT_META[el];
                    const pct = activeBazi.percentages[el];
                    const pt = polarToCartesian(160, 160, 94, ORBIT_ANGLES[el]);
                    const isDom = el === activeDominant;
                    const radius = Math.max(13, Math.min(23, 12 + pct * 0.26));
                    return (
                      <g key={el} className="transition-all duration-700">
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={radius}
                          fill={meta.colorHex}
                          fillOpacity={isDom ? 0.96 : 0.85}
                          stroke="#FAF8F3"
                          strokeWidth={isDom ? 1.8 : 1}
                        />
                        <text
                          x={pt.x}
                          y={pt.y + 4}
                          textAnchor="middle"
                          fill="#FAF8F3"
                          style={{
                            fontFamily: 'var(--font-serif)',
                            fontSize: isDom ? '13px' : '11px',
                            fontWeight: 500,
                          }}
                        >
                          {meta.zhName}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Bottom Archival Caption Overlay */}
              <div className="absolute right-3.5 bottom-3.5 left-3.5 flex flex-wrap items-center justify-between gap-3 border border-[#FAF8F3]/20 bg-[#1C1E22]/82 px-4 py-3 text-[#FAF8F3] backdrop-blur-md">
                <div>
                  <p className="font-mono text-[9.5px] tracking-[0.16em] text-[#D8CFC2] uppercase">
                    {mode === 'live' ? 'Newborn Balance Note' : 'Your Balancing Focus'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#FAF8F3]">
                    Rich in <strong className="font-medium">{activeDominantMeta.key}</strong> ·
                    Quietly craves{' '}
                    <strong className="font-medium text-[#E5B89E]">
                      {activeLackingMeta.zhName} {activeLackingMeta.key}
                    </strong>{' '}
                    ({activeBazi.percentages[activeLacking]}%)
                  </p>
                </div>
                <span className="hidden font-mono text-[10px] tracking-[0.12em] text-[#B8B4AC] uppercase sm:inline">
                  {visualPlate.caption}
                </span>
              </div>
            </div>

            {/* Figure Footer: Interactive 5-Element Mood Switcher */}
            <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DFD2] pt-2.5 font-mono text-[10px] tracking-[0.12em] text-[#676A70] uppercase">
              <span>OBSERVATORY · 000 · {visualPlate.caption}</span>
              <div className="flex flex-wrap items-center gap-1">
                {FIVE_ELEMENT_ORDER.map((el) => {
                  const m = FIVE_ELEMENT_META[el];
                  const isCurrent = el === visualElement;
                  return (
                    <button
                      key={el}
                      type="button"
                      onClick={() => setPreviewPlate(el === activeDominant ? null : el)}
                      title={`Preview ${el} visual plate`}
                      className={`inline-flex cursor-pointer items-center gap-1 px-2 py-0.5 transition ${
                        isCurrent
                          ? 'bg-[#24262B] text-[#FAF8F3]'
                          : 'bg-[#EFEAE0] text-[#4C4F56] hover:bg-[#E2DBCD]'
                      }`}
                    >
                      <span className="h-1.5 w-1.5" style={{ backgroundColor: m.colorHex }} />
                      <span>{m.zhName}</span>
                    </button>
                  );
                })}
                {previewPlate && (
                  <button
                    type="button"
                    onClick={() => setPreviewPlate(null)}
                    className="ml-1 cursor-pointer text-[#B84233] underline underline-offset-2"
                  >
                    Sync
                  </button>
                )}
              </div>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
