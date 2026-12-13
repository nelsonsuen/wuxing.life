import { useState, type SyntheticEvent } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import {
  calculateBaZiFiveElements,
  FIVE_ELEMENT_META,
  FIVE_ELEMENT_ORDER,
  type BaZiCalculationResult,
  type FiveElement,
} from '@/utils/baziCalculator';

const PRESET_SAMPLES: Array<{ label: string; date: string }> = [
  { label: '1992 · Spring', date: '1992-04-14' },
  { label: '1996 · Autumn', date: '1996-09-22' },
  { label: '1989 · Winter', date: '1989-12-08' },
];

const SHORT_SHIFT: Record<FiveElement, { room: string; wear: string; dusk: string }> = {
  Wood: {
    room: 'Tall plant or walnut tray on left desk edge',
    wear: 'Forest green silk or matte jade bead',
    dusk: '10-min morning walk under trees',
  },
  Fire: {
    room: 'One 2700K warm lamp, zero overhead glare',
    wear: 'Carnelian stone or warm gold accent',
    dusk: 'Light one sandalwood stick at 6:30 PM',
  },
  Earth: {
    room: 'Heavy travertine catch-all on nightstand',
    wear: 'Ochre linen or tiger eye stone',
    dusk: 'Warm stoneware mug, phone in another room',
  },
  Metal: {
    room: 'Clear 30% of desk clutter; add brushed brass',
    wear: 'Open 925 sterling silver band',
    dusk: '3-minute desk reset before closing laptop',
  },
  Water: {
    room: 'Smoked fluted glass carafe beside bed',
    wear: 'Matte black obsidian bracelet',
    dusk: '5 minutes of quiet silence, no audio',
  },
};

export default function ArchivalQuickReading() {
  const [birthDate, setBirthDate] = useState('1994-08-18');
  const [birthTime, setBirthTime] = useState('');
  const [showTime, setShowTime] = useState(false);
  const [result, setResult] = useState<BaZiCalculationResult>(() =>
    calculateBaZiFiveElements({ birthDate: '1994-08-18', unknownTime: true })
  );
  const [hasInteracted, setHasInteracted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function runCalculation(dateStr: string, timeStr?: string, withTime = false) {
    setError(null);
    if (!dateStr) {
      setError('Enter a birth date first.');
      return;
    }
    try {
      const next = calculateBaZiFiveElements({
        birthDate: dateStr,
        birthTime: withTime && timeStr ? timeStr : undefined,
        unknownTime: !(withTime && timeStr),
      });
      setResult(next);
      setHasInteracted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to calculate chart.');
    }
  }

  function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    runCalculation(birthDate, birthTime, showTime);
  }

  const focusEl = result.lackingElement;
  const focusMeta = FIVE_ELEMENT_META[focusEl];
  const dayMasterMeta = result.dayMaster.meta;
  const shift = SHORT_SHIFT[focusEl];

  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-12">
      {/* Left: Compact Input Instrument */}
      <div className="flex flex-col justify-between border border-[#3C3F47] bg-[#1C1E22] p-6 md:p-8 lg:col-span-5">
        <div>
          <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.18em] text-[#D88B7F] uppercase">
            <span>04 · LIVE INSTRUMENT</span>
            <span>SOLAR TERM BAZI</span>
          </div>

          <h2 className="mt-3 font-serif text-3xl font-medium leading-tight text-[#FAF8F3] md:text-4xl">
            See your elemental mix.
          </h2>
          <p className="mt-3 text-sm text-[#A5A8B0]">
            Enter a birth date — calculated locally via 24 Solar Term boundaries.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="archival-bdate"
                className="block font-mono text-[10px] tracking-[0.16em] text-[#9EA2AC] uppercase"
              >
                Birth Date
              </label>
              <input
                id="archival-bdate"
                type="date"
                min="1900-01-01"
                max="2099-12-31"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="mt-1.5 w-full border border-[#43464E] bg-[#24262B] px-3.5 py-3 font-mono text-sm text-[#FAF8F3] focus:border-[#D88B7F] focus:outline-none [color-scheme:dark]"
              />
            </div>

            {showTime ? (
              <div>
                <label
                  htmlFor="archival-btime"
                  className="block font-mono text-[10px] tracking-[0.16em] text-[#9EA2AC] uppercase"
                >
                  Birth Time (Optional)
                </label>
                <input
                  id="archival-btime"
                  type="time"
                  value={birthTime}
                  onChange={(e) => setBirthTime(e.target.value)}
                  className="mt-1.5 w-full border border-[#43464E] bg-[#24262B] px-3.5 py-3 font-mono text-sm text-[#FAF8F3] focus:border-[#D88B7F] focus:outline-none [color-scheme:dark]"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowTime(true)}
                className="cursor-pointer font-mono text-[11px] tracking-[0.08em] text-[#9EA2AC] underline underline-offset-4 transition hover:text-[#FAF8F3]"
              >
                + Add birth time for 4th pillar
              </button>
            )}

            {error && <p className="font-mono text-xs text-[#E59A76]">{error}</p>}

            <button
              type="submit"
              className="flex w-full cursor-pointer items-center justify-center gap-2 border border-[#B84233] bg-[#B84233] px-5 py-3.5 font-mono text-[11px] font-medium tracking-[0.14em] text-[#FAF8F3] uppercase transition hover:bg-[#963225]"
            >
              <span>Calculate Pattern</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>

        {/* Instant Sample Presets */}
        <div className="mt-6 border-t border-[#34373E] pt-4">
          <p className="font-mono text-[9px] tracking-[0.16em] text-[#8C8E94] uppercase">
            Or preview a sample chart
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {PRESET_SAMPLES.map((s) => (
              <button
                key={s.date}
                type="button"
                onClick={() => {
                  setBirthDate(s.date);
                  runCalculation(s.date, '', false);
                }}
                className={`cursor-pointer border px-2.5 py-1 font-mono text-[10px] transition ${
                  birthDate === s.date
                    ? 'border-[#D88B7F] bg-[#2C2F36] text-[#FAF8F3]'
                    : 'border-[#383B42] text-[#9EA2AC] hover:border-[#676A70] hover:text-[#FAF8F3]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Visual Live Spectrum Readout */}
      <div className="flex flex-col justify-between border border-[#3C3F47] bg-[#1C1E22] p-6 md:p-8 lg:col-span-7">
        <div>
          {/* Top Readout Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#34373E] pb-4 font-mono text-[10px] tracking-[0.16em] text-[#9EA2AC] uppercase">
            <span>
              {hasInteracted ? 'LIVE READOUT' : 'SAMPLE READOUT'} · {birthDate}
            </span>
            <span>
              TERM: {result.solarTermContext.prevJieName} → {result.solarTermContext.nextJieName}
            </span>
          </div>

          {/* 3 Visual KPI Tiles */}
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="border border-[#34373E] bg-[#24262B] p-4">
              <p className="font-mono text-[9px] tracking-[0.16em] text-[#9EA2AC] uppercase">
                Day Master
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0"
                  style={{ backgroundColor: dayMasterMeta.colorHex }}
                />
                <p className="font-serif text-xl text-[#FAF8F3]">
                  {dayMasterMeta.zhName} {dayMasterMeta.key}
                </p>
              </div>
            </div>

            <div className="border border-[#34373E] bg-[#24262B] p-4">
              <p className="font-mono text-[9px] tracking-[0.16em] text-[#9EA2AC] uppercase">
                Strongest
              </p>
              <p className="mt-2 font-serif text-xl text-[#FAF8F3]">
                {FIVE_ELEMENT_META[result.dominantElement].zhName} {result.dominantElement}{' '}
                <span className="font-mono text-xs text-[#9EA2AC]">
                  {result.percentages[result.dominantElement]}%
                </span>
              </p>
            </div>

            <div
              className="border p-4"
              style={{
                borderColor: focusMeta.colorHex,
                backgroundColor: `${focusMeta.colorHex}22`,
              }}
            >
              <p className="font-mono text-[9px] tracking-[0.16em] text-[#E5DFD2] uppercase">
                Invite More
              </p>
              <p className="mt-2 font-serif text-xl text-[#FAF8F3]">
                {focusMeta.zhName} {focusMeta.key}{' '}
                <span className="font-mono text-xs text-[#E5DFD2]">
                  {result.percentages[focusEl]}%
                </span>
              </p>
            </div>
          </div>

          {/* Visual 5-Element Stacked Spectrum Bar */}
          <div className="mt-6">
            <div className="flex h-3 w-full overflow-hidden bg-[#2E3138]">
              {FIVE_ELEMENT_ORDER.map((el) => (
                <div
                  key={el}
                  title={`${el} ${result.percentages[el]}%`}
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${result.percentages[el]}%`,
                    backgroundColor: FIVE_ELEMENT_META[el].colorHex,
                  }}
                />
              ))}
            </div>

            {/* 5 Proportional Columns */}
            <div className="mt-4 grid grid-cols-5 gap-2">
              {FIVE_ELEMENT_ORDER.map((el) => {
                const m = FIVE_ELEMENT_META[el];
                const pct = result.percentages[el];
                const isFocus = el === focusEl;
                return (
                  <div
                    key={el}
                    className={`border p-2.5 text-center transition ${
                      isFocus
                        ? 'border-[#FAF8F3]/60 bg-[#2A2D34]'
                        : 'border-[#30333A] bg-[#212328]'
                    }`}
                  >
                    <span
                      className="mx-auto block h-1.5 w-6"
                      style={{ backgroundColor: m.colorHex }}
                    />
                    <p className="mt-2 font-serif text-base text-[#FAF8F3]">{m.zhName}</p>
                    <p className="font-mono text-[10px] text-[#9EA2AC]">{pct}%</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3 Ultra-Compact Visual Adjustments */}
          <div className="mt-6 grid gap-2.5 sm:grid-cols-3">
            <div className="border border-[#34373E] bg-[#24262B] p-3.5">
              <p className="font-mono text-[9px] tracking-[0.16em] text-[#D88B7F] uppercase">
                Room
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#E5DFD2]">{shift.room}</p>
            </div>
            <div className="border border-[#34373E] bg-[#24262B] p-3.5">
              <p className="font-mono text-[9px] tracking-[0.16em] text-[#D88B7F] uppercase">
                Wear
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#E5DFD2]">{shift.wear}</p>
            </div>
            <div className="border border-[#34373E] bg-[#24262B] p-3.5">
              <p className="font-mono text-[9px] tracking-[0.16em] text-[#D88B7F] uppercase">
                Ritual
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#E5DFD2]">{shift.dusk}</p>
            </div>
          </div>
        </div>

        {/* Footer Link to Full Calculator */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#34373E] pt-4">
          <a
            href="/calculator"
            className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.12em] text-[#FAF8F3] uppercase underline underline-offset-4 hover:text-[#D88B7F]"
          >
            <span>Open Full 4-Pillar Chart</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
          {hasInteracted && (
            <button
              type="button"
              onClick={() => {
                setBirthDate('1994-08-18');
                setBirthTime('');
                setShowTime(false);
                setResult(calculateBaZiFiveElements({ birthDate: '1994-08-18', unknownTime: true }));
                setHasInteracted(false);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] text-[#9EA2AC] uppercase hover:text-[#FAF8F3]"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
