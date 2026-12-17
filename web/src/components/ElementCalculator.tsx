import { useEffect, useState, type SyntheticEvent } from 'react';
import {
  ArrowRight,
  Compass,
  RotateCcw,
  Sparkles,
  Sun,
  Wind,
  BookOpen,
} from 'lucide-react';
import {
  calculateBaZiFiveElements,
  FIVE_ELEMENT_META,
  FIVE_ELEMENT_ORDER,
  type BaZiCalculationResult,
  type FiveElement,
} from '@/utils/baziCalculator';
import { getCuratedObjectsByElement } from '@/data/curatedObjects';
import { FEATURES } from '@/config/features';
import WaitlistForm from '@/components/WaitlistForm';

export interface ArticleSummary {
  slug: string;
  title: string;
  description: string;
  element: FiveElement | 'All';
  pillarLabel: string;
  readTime: string;
}

interface ElementCalculatorProps {
  articles: ArticleSummary[];
}

const STORAGE_KEY = 'wuxing_element_profile_v1';

export default function ElementCalculator({ articles }: ElementCalculatorProps) {
  const [birthDate, setBirthDate] = useState('1996-08-18');
  const [birthTime, setBirthTime] = useState('09:30');
  const [unknownTime, setUnknownTime] = useState(false);
  const [result, setResult] = useState<BaZiCalculationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as BaZiCalculationResult;
        if (parsed?.input?.birthDate) {
          setBirthDate(parsed.input.birthDate);
          if (parsed.input.birthTime) setBirthTime(parsed.input.birthTime);
          setUnknownTime(Boolean(parsed.input.unknownTime));
          setResult(parsed);
        }
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  function handleCalculate(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    try {
      const calculated = calculateBaZiFiveElements({
        birthDate,
        birthTime: unknownTime ? undefined : birthTime,
        unknownTime,
      });
      setResult(calculated);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(calculated));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to calculate chart.');
    }
  }

  function handleReset() {
    setResult(null);
    window.localStorage.removeItem(STORAGE_KEY);
  }

  const matchedArticles = result
    ? articles
        .filter((a) => a.element === result.lackingElement || a.element === 'All')
        .slice(0, 2)
    : [];

  const curatedPicks = result ? getCuratedObjectsByElement(result.lackingElement) : [];

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="border border-[#24262B] bg-[#FAF8F3] p-6 md:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DCD6C9] pb-6">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-[0.18em] text-[#B84233] uppercase">
              Instrument · Free BaZi Five Elements Calculator
            </p>
            <h1 className="mt-2 font-serif text-3xl font-medium text-[#24262B] md:text-4xl">
              Discover Your Elemental Pattern
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#676A70]">
              Calculated locally in your browser via exact 24 Solar Term boundaries and transparent
              hidden-stem weights (total 8.0 across four pillars). Standard clock time · Solar-term aligned.
            </p>
          </div>
          {result && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1.5 border border-[#DCD6C9] px-3.5 py-2 font-mono text-[10px] tracking-[0.12em] text-[#676A70] uppercase transition hover:border-[#24262B] hover:text-[#24262B]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Recalculate
            </button>
          )}
        </div>

        <form onSubmit={handleCalculate} className="mt-6 grid gap-5 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="wuxing-birth-date"
              className="block font-mono text-[10px] font-medium tracking-[0.14em] text-[#676A70] uppercase"
            >
              Birth Date (Gregorian)
            </label>
            <input
              id="wuxing-birth-date"
              type="date"
              required
              min="1900-01-01"
              max="2099-12-31"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="mt-2 w-full border border-[#CFC8B9] bg-[#F6F3EC] px-4 py-3 text-sm text-[#24262B] focus:border-[#24262B] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <div className="flex items-center justify-between">
              <label
                htmlFor="wuxing-birth-time"
                className="block font-mono text-[10px] font-medium tracking-[0.14em] text-[#676A70] uppercase"
              >
                Birth Time (Optional)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#676A70]">
                <input
                  type="checkbox"
                  checked={unknownTime}
                  onChange={(e) => setUnknownTime(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#B84233]"
                />
                Unknown time
              </label>
            </div>
            <input
              id="wuxing-birth-time"
              type="time"
              disabled={unknownTime}
              value={birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              className="mt-2 w-full border border-[#CFC8B9] bg-[#F6F3EC] px-4 py-3 text-sm text-[#24262B] focus:border-[#24262B] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-45"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 border border-[#B84233] bg-[#B84233] px-5 py-3 font-mono text-[11px] font-medium tracking-[0.14em] text-[#FAF8F3] uppercase transition hover:bg-[#963225]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Calculate Chart
            </button>
          </div>
        </form>

        {error && <p className="mt-3 font-mono text-xs text-[#B84233]">{error}</p>}

        {result && (
          <div className="mt-10 space-y-8 border-t border-[#DCD6C9] pt-8">
            {/* Three Summary Readouts */}
            <div className="grid gap-px border border-[#DCD6C9] bg-[#DCD6C9] md:grid-cols-3">
              <div className="bg-[#F6F3EC] p-5">
                <p className="font-mono text-[10px] tracking-[0.16em] text-[#8C8E94] uppercase">
                  Day Master (Core Nature)
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span
                    className="font-serif text-3xl font-medium"
                    style={{ color: result.dayMaster.meta.displayHex }}
                  >
                    {result.dayMaster.element}
                  </span>
                  <span className="text-sm text-[#676A70]">
                    {result.dayMaster.meta.zhName} · {result.dayMaster.meta.archetype}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#676A70]">
                  {result.dayMaster.meta.shortDescription}
                </p>
              </div>

              <div className="bg-[#F6F3EC] p-5">
                <p className="font-mono text-[10px] tracking-[0.16em] text-[#8C8E94] uppercase">
                  Strongest Phase
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span
                    className="font-serif text-3xl font-medium"
                    style={{ color: FIVE_ELEMENT_META[result.dominantElement].displayHex }}
                  >
                    {result.dominantElement}
                  </span>
                  <span className="font-mono text-sm font-medium text-[#24262B]">
                    {result.percentages[result.dominantElement]}%
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#676A70]">
                  {FIVE_ELEMENT_META[result.dominantElement].energyKeyword}
                </p>
              </div>

              <div className="border-2 border-[#24262B] bg-white p-5">
                <p className="font-mono text-[10px] tracking-[0.16em] text-[#B84233] uppercase">
                  Priority Balancing Focus
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span
                    className="font-serif text-3xl font-medium"
                    style={{ color: result.prescription.displayHex }}
                  >
                    {result.lackingElement}
                  </span>
                  <span className="font-mono text-sm font-medium text-[#24262B]">
                    {result.percentages[result.lackingElement]}%
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#676A70]">
                  Nourished naturally by <strong className="text-[#24262B]">{result.supportingParentElement}</strong>{' '}
                  in the 生 generating cycle.
                </p>
              </div>
            </div>

            {/* 5-Element Distribution Bars */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-2xl font-medium text-[#24262B]">
                  Five Elements Distribution
                </h2>
                <span className="border border-[#DCD6C9] bg-[#F6F3EC] px-3 py-1 font-mono text-[10px] tracking-[0.12em] text-[#676A70] uppercase">
                  {result.mode}
                </span>
              </div>

              <div className="mt-5 space-y-3.5">
                {FIVE_ELEMENT_ORDER.map((el) => {
                  const meta = FIVE_ELEMENT_META[el];
                  const pct = result.percentages[el];
                  const isLacking = el === result.lackingElement;
                  return (
                    <div key={el} className="grid grid-cols-12 items-center gap-3">
                      <div className="col-span-3 flex items-center gap-2 sm:col-span-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0"
                          style={{ backgroundColor: meta.colorHex }}
                        />
                        <span className="text-sm font-medium text-[#24262B]">
                          {el} <span className="font-serif text-xs text-[#8C8E94]">{meta.zhName}</span>
                        </span>
                      </div>
                      <div className="col-span-7 sm:col-span-8">
                        <div className="h-2 w-full bg-[#E5DFD2]">
                          <div
                            className="h-full transition-all duration-500"
                            style={{
                              width: `${Math.max(pct, 3)}%`,
                              backgroundColor: meta.colorHex,
                            }}
                          />
                        </div>
                      </div>
                      <div className="col-span-2 text-right font-mono text-xs font-medium text-[#24262B]">
                        {pct}%
                        {isLacking && (
                          <span className="ml-1.5 hidden bg-[#B84233] px-1.5 py-0.5 text-[9px] text-white uppercase sm:inline">
                            Focus
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Four Pillars Transparency Strip */}
              <div className="mt-5 space-y-2 border border-[#DCD6C9] bg-[#F6F3EC] px-4 py-3 font-mono text-[11px] text-[#676A70]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4">
                    {[result.pillars.year, result.pillars.month, result.pillars.day, result.pillars.hour].map(
                      (pillar, idx) => {
                        const fallbackLabels = ['Year', 'Month', 'Day', 'Hour'];
                        if (!pillar) {
                          return (
                            <span key={fallbackLabels[idx]} className="text-[#8C8E94]">
                              Hour: <strong className="font-medium">Omitted</strong>
                            </span>
                          );
                        }
                        return (
                          <span key={pillar.label}>
                            {pillar.label}:{' '}
                            <strong className="font-semibold text-[#24262B]">{pillar.ganZhi}</strong>{' '}
                            ({pillar.ganElement}/{pillar.zhiMainElement})
                          </span>
                        );
                      }
                    )}
                  </div>
                  <span className="text-[10px] text-[#8C8E94] uppercase">
                    Solar Term: {result.solarTermContext.prevJieName} →{' '}
                    {result.solarTermContext.nextJieName}
                  </span>
                </div>
                {result.surfaceCounts && (
                  <p className="border-t border-[#E4DDD0] pt-2 text-[10px] text-[#7A7D84]">
                    Visible pillars:{' '}
                    {([...FIVE_ELEMENT_ORDER]
                      .sort((a, b) => (result.surfaceCounts[b] || 0) - (result.surfaceCounts[a] || 0))
                      .map((el) => `${result.surfaceCounts[el] ?? 0} ${el}`)
                      .join(' · '))}{' '}
                    · Weighted with hidden stems (total {result.totalWeight ?? (result.pillars.hour ? 8 : 6)}.0)
                  </p>
                )}
                <p className="text-[10px] text-[#8C8E94]">
                  Standard clock time · Solar-term aligned · Late Zi hour (23:00–23:59) follows current day pillar (sect 2)
                </p>
              </div>
            </div>

            {/* Lifestyle & Feng Shui Prescription */}
            <div className="border border-[#DCD6C9] bg-[#F6F3EC] p-6 md:p-8">
              <p className="font-mono text-[10px] font-medium tracking-[0.16em] text-[#B84233] uppercase">
                Spatial &amp; Daily Prescription · Replenishing {result.lackingElement} (
                {result.prescription.zhName})
              </p>
              <h3 className="mt-2 font-serif text-2xl font-medium text-[#24262B] md:text-3xl">
                How to Invite More {result.lackingElement} Into Your Space &amp; Routine
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#676A70]">
                {result.prescription.whenLacking}
              </p>

              <div className="mt-6 grid gap-px border border-[#DCD6C9] bg-[#DCD6C9] md:grid-cols-3">
                <div className="bg-[#FAF8F3] p-5">
                  <div className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-[#24262B] uppercase">
                    <Compass className="h-3.5 w-3.5 text-[#B84233]" />
                    Space &amp; Feng Shui
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#676A70]">
                    <strong className="text-[#24262B]">Direction:</strong>{' '}
                    {result.prescription.direction}. {result.prescription.spaceShift}
                  </p>
                </div>

                <div className="bg-[#FAF8F3] p-5">
                  <div className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-[#24262B] uppercase">
                    <Sun className="h-3.5 w-3.5 text-[#B84233]" />
                    Palette &amp; Materials
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#676A70]">
                    <strong className="text-[#24262B]">Colors:</strong>{' '}
                    {result.prescription.colors.join(', ')}.{' '}
                    <strong className="text-[#24262B]">Materials:</strong>{' '}
                    {result.prescription.materials.join(', ')}.
                  </p>
                </div>

                <div className="bg-[#FAF8F3] p-5">
                  <div className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-[#24262B] uppercase">
                    <Wind className="h-3.5 w-3.5 text-[#B84233]" />
                    Scent &amp; Daily Ritual
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#676A70]">
                    <strong className="text-[#24262B]">Notes:</strong>{' '}
                    {result.prescription.scents.slice(0, 3).join(', ')}.{' '}
                    {result.prescription.dailyRitual}
                  </p>
                </div>
              </div>
            </div>

            {/* Recommended Reading */}
            {matchedArticles.length > 0 && (
              <div>
                <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-[#8C8E94] uppercase">
                  <BookOpen className="h-3.5 w-3.5" />
                  Recommended Essays for Your Pattern
                </div>
                <div className="mt-4 grid gap-px border border-[#DCD6C9] bg-[#DCD6C9] md:grid-cols-2">
                  {matchedArticles.map((article) => (
                    <a
                      key={article.slug}
                      href={`/journal/${article.slug}`}
                      className="group bg-[#FAF8F3] p-5 transition hover:bg-white"
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.12em] text-[#8C8E94] uppercase">
                        <span>{article.pillarLabel}</span>
                        <span>{article.readTime}</span>
                      </div>
                      <h4 className="mt-2 font-serif text-xl font-medium text-[#24262B] group-hover:text-[#B84233]">
                        {article.title}
                      </h4>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#676A70]">
                        {article.description}
                      </p>
                      <span className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] tracking-[0.1em] text-[#24262B] uppercase">
                        Read study <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Curated Objects Slot + Tagged Waitlist */}
            <div className="border border-[#24262B] bg-white p-6 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCD6C9] pb-4">
                <div>
                  <span className="font-mono text-[10px] font-medium tracking-[0.16em] text-[#B84233] uppercase">
                    Curated {result.lackingElement} World · Launching Soon
                  </span>
                  <h3 className="mt-1 font-serif text-2xl font-medium text-[#24262B]">
                    Tactile Objects Selected for {result.lackingElement} Balance
                  </h3>
                </div>
              </div>

              <div className="mt-5 grid gap-px border border-[#DCD6C9] bg-[#DCD6C9] md:grid-cols-2">
                {curatedPicks.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between bg-[#FAF8F3] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.12em] text-[#8C8E94] uppercase">
                        <span>{item.category}</span>
                        <span className="font-medium text-[#24262B]">{item.priceRangeUsd}</span>
                      </div>
                      <h4 className="mt-2 font-serif text-xl font-medium text-[#24262B]">
                        {item.title}
                      </h4>
                      <p className="mt-1 font-mono text-[11px] text-[#676A70]">{item.material}</p>
                      <p className="mt-2 text-xs leading-relaxed text-[#676A70]">
                        {item.whyItWorks}
                      </p>
                    </div>
                    <div className="mt-4 border-t border-[#E5DFD2] pt-3">
                      {FEATURES.ENABLE_SHOP && item.shopifyCheckoutUrl ? (
                        <a
                          href={item.shopifyCheckoutUrl}
                          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-[0.12em] text-[#B84233] uppercase hover:underline"
                        >
                          Shop Object <ArrowRight className="h-3.5 w-3.5" />
                        </a>
                      ) : FEATURES.ENABLE_AFFILIATE && item.affiliateUrl ? (
                        <a
                          href={item.affiliateUrl}
                          rel="sponsored noopener noreferrer"
                          target="_blank"
                          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-[0.12em] text-[#B84233] uppercase hover:underline"
                        >
                          View Partner Pick <ArrowRight className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <span className="font-mono text-[10px] tracking-[0.14em] text-[#8C8E94] uppercase">
                          In curation · Join list below
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 border-t border-[#DCD6C9] pt-6">
                <WaitlistForm
                  compact
                  source={`calculator-${result.lackingElement.toLowerCase()}`}
                  elementTag={result.lackingElement}
                  subcopy={`Leave your email for your ${result.lackingElement}-phase seasonal letter and early access when our curated $30–$99 objects drop.`}
                  buttonText={`Notify Me (${result.lackingElement})`}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
