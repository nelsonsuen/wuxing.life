import { useState, type SyntheticEvent } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import {
  calculateBaZiFiveElements,
  FIVE_ELEMENT_META,
  FIVE_ELEMENT_ORDER,
  type BaZiCalculationResult,
  type FiveElement,
} from '@/utils/baziCalculator';
import { getCuratedObjectsByElement } from '@/data/curatedObjects';

/** Concept B warm element palette (independent from Concept A tokens) */
export const B_ELEMENT: Record<FiveElement, { color: string; wash: string; mood: string }> = {
  Wood: { color: '#5E7F55', wash: '#E4EADB', mood: 'more room to grow' },
  Fire: { color: '#D0603F', wash: '#F4DED2', mood: 'more warmth & spark' },
  Earth: { color: '#C79A5B', wash: '#F1E4CC', mood: 'more grounding' },
  Metal: { color: '#9A958C', wash: '#ECEAE5', mood: 'more clarity & edges' },
  Water: { color: '#3E5F7A', wash: '#DCE5EC', mood: 'more stillness & rest' },
};

export default function V2QuickReading() {
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [showTime, setShowTime] = useState(false);
  const [result, setResult] = useState<BaZiCalculationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!birthDate) {
      setError('Add your birth date to begin.');
      return;
    }
    try {
      const hasTime = showTime && Boolean(birthTime);
      setResult(
        calculateBaZiFiveElements({
          birthDate,
          birthTime: hasTime ? birthTime : undefined,
          unknownTime: !hasTime,
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    }
  }

  if (!result) {
    return (
      <form
        onSubmit={handleSubmit}
        className="rounded-[28px] bg-[#FBF7F1] p-6 shadow-[0_20px_60px_rgba(31,42,36,0.10)] md:p-8"
      >
        <p className="text-[12px] font-medium tracking-[0.16em] text-[#C0663F] uppercase">
          Free · 30 seconds · Private
        </p>
        <h3 className="b-serif mt-2 text-[28px] leading-tight text-[#1F2A24]">
          Which element is your space missing?
        </h3>
        <p className="mt-2 text-[14.5px] text-[#5E6660]">
          Your birth date maps to a unique balance of Wood, Fire, Earth, Metal &amp; Water. We'll
          show you what to bring in — colors, materials, one tiny ritual.
        </p>

        <label htmlFor="b-date" className="mt-6 block text-[13px] font-medium text-[#1F2A24]">
          Birth date
        </label>
        <input
          id="b-date"
          type="date"
          min="1900-01-01"
          max="2099-12-31"
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
          className="mt-1.5 w-full rounded-2xl border border-[#1F2A24]/15 bg-white px-4 py-3.5 text-[15px] text-[#1F2A24] focus:border-[#C0663F] focus:outline-none"
        />

        {showTime ? (
          <>
            <label htmlFor="b-time" className="mt-4 block text-[13px] font-medium text-[#1F2A24]">
              Birth time <span className="font-normal text-[#8F958F]">(sharpens the hour pillar)</span>
            </label>
            <input
              id="b-time"
              type="time"
              value={birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-[#1F2A24]/15 bg-white px-4 py-3.5 text-[15px] text-[#1F2A24] focus:border-[#C0663F] focus:outline-none"
            />
          </>
        ) : (
          <button
            type="button"
            onClick={() => setShowTime(true)}
            className="mt-3 cursor-pointer text-[13px] text-[#5E6660] underline underline-offset-2 hover:text-[#C0663F]"
          >
            + I know my birth time (optional)
          </button>
        )}

        {error && <p className="mt-3 text-[13px] text-[#A2522F]">{error}</p>}

        <button
          type="submit"
          className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#C0663F] px-6 py-4 text-[15px] font-medium text-white transition hover:bg-[#A2522F]"
        >
          Reveal my element <ArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-3 text-center text-[12px] text-[#8F958F]">
          Calculated on your device. Nothing is stored or sent.
        </p>
      </form>
    );
  }

  const el = result.lackingElement;
  const meta = FIVE_ELEMENT_META[el];
  const tone = B_ELEMENT[el];
  const picks = getCuratedObjectsByElement(el).slice(0, 2);

  return (
    <div
      className="overflow-hidden rounded-[28px] shadow-[0_20px_60px_rgba(31,42,36,0.12)]"
      style={{ backgroundColor: tone.wash }}
    >
      <div className="p-6 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[12px] font-medium tracking-[0.16em] uppercase" style={{ color: tone.color }}>
              Your reading
            </p>
            <h3 className="b-serif mt-2 text-[30px] leading-[1.1] text-[#1F2A24]">
              Your chart is asking for <span className="b-italic">{tone.mood}</span>.
            </h3>
          </div>
          <div
            className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full text-white"
            style={{ backgroundColor: tone.color }}
          >
            <span className="b-serif text-3xl leading-none">{meta.zhName}</span>
            <span className="mt-1 text-[10px] tracking-[0.14em] uppercase">{el}</span>
          </div>
        </div>

        {/* Balance ribbon */}
        <div className="mt-6 flex h-3 w-full overflow-hidden rounded-full bg-white/60">
          {FIVE_ELEMENT_ORDER.map((k) => (
            <div
              key={k}
              title={`${k} ${result.percentages[k]}%`}
              style={{ width: `${result.percentages[k]}%`, backgroundColor: B_ELEMENT[k].color }}
            />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#5E6660]">
          {FIVE_ELEMENT_ORDER.map((k) => (
            <span key={k} className={k === el ? 'font-semibold text-[#1F2A24]' : ''}>
              {k} {result.percentages[k]}%
            </span>
          ))}
        </div>

        {/* Three shifts */}
        <div className="mt-6 space-y-3">
          {[
            { label: 'In your room', text: meta.spaceShift },
            { label: 'On you', text: meta.wearableHint },
            { label: 'Tonight', text: meta.dailyRitual },
          ].map((row) => (
            <div key={row.label} className="rounded-2xl bg-white/70 p-4">
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase" style={{ color: tone.color }}>
                {row.label}
              </p>
              <p className="mt-1 text-[14px] leading-relaxed text-[#1F2A24]">{row.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Picks */}
      <div className="border-t border-[#1F2A24]/10 bg-white/50 p-6 md:p-8">
        <p className="text-[12px] font-medium tracking-[0.14em] text-[#5E6660] uppercase">
          From the {el} edit · coming soon
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {picks.map((p) => (
            <div key={p.id} className="rounded-2xl bg-[#FBF7F1] p-4">
              <p className="b-serif text-[17px] leading-snug text-[#1F2A24]">{p.title}</p>
              <p className="mt-1 text-[12.5px] text-[#5E6660]">
                {p.material} · <span className="font-medium text-[#1F2A24]">{p.priceRangeUsd}</span>
              </p>
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a
            href="/calculator"
            className="inline-flex items-center gap-2 rounded-full bg-[#1F2A24] px-5 py-3 text-[14px] font-medium text-[#F3ECE2] transition hover:bg-[#C0663F]"
          >
            See full chart <ArrowRight className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={() => setResult(null)}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] text-[#5E6660] hover:text-[#1F2A24]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Try another date
          </button>
        </div>
      </div>
    </div>
  );
}
