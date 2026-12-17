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
import {
  isValidGregorianDate,
  validateBirthYear,
} from '@/utils/birthFormValidation';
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

const MONTHS_EN = [
  { val: '01', label: 'Jan' },
  { val: '02', label: 'Feb' },
  { val: '03', label: 'Mar' },
  { val: '04', label: 'Apr' },
  { val: '05', label: 'May' },
  { val: '06', label: 'Jun' },
  { val: '07', label: 'Jul' },
  { val: '08', label: 'Aug' },
  { val: '09', label: 'Sep' },
  { val: '10', label: 'Oct' },
  { val: '11', label: 'Nov' },
  { val: '12', label: 'Dec' },
];

const HOURS_EN = [
  { val: '00:00', label: '12:00 AM' },
  { val: '01:00', label: '1:00 AM' },
  { val: '02:00', label: '2:00 AM' },
  { val: '03:00', label: '3:00 AM' },
  { val: '04:00', label: '4:00 AM' },
  { val: '05:00', label: '5:00 AM' },
  { val: '06:00', label: '6:00 AM' },
  { val: '07:00', label: '7:00 AM' },
  { val: '08:00', label: '8:00 AM' },
  { val: '09:00', label: '9:00 AM' },
  { val: '10:00', label: '10:00 AM' },
  { val: '11:00', label: '11:00 AM' },
  { val: '12:00', label: '12:00 PM' },
  { val: '13:00', label: '1:00 PM' },
  { val: '14:00', label: '2:00 PM' },
  { val: '15:00', label: '3:00 PM' },
  { val: '16:00', label: '4:00 PM' },
  { val: '17:00', label: '5:00 PM' },
  { val: '18:00', label: '6:00 PM' },
  { val: '19:00', label: '7:00 PM' },
  { val: '20:00', label: '8:00 PM' },
  { val: '21:00', label: '9:00 PM' },
  { val: '22:00', label: '10:00 PM' },
  { val: '23:00', label: '11:00 PM' },
];

export default function ElementCalculator({ articles }: ElementCalculatorProps) {
  const [birthMonth, setBirthMonth] = useState('');
  const [birthDay, setBirthDay] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [result, setResult] = useState<BaZiCalculationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as BaZiCalculationResult;
        if (parsed?.input?.birthDate && /^\d{4}-\d{2}-\d{2}$/.test(parsed.input.birthDate)) {
          const [y, m, d] = parsed.input.birthDate.split('-');
          setBirthYear(y ?? '');
          setBirthMonth(m ?? '');
          setBirthDay(d ?? '');
          if (parsed.input.birthTime && !parsed.input.unknownTime) {
            setBirthTime(`${parsed.input.birthTime.slice(0, 2)}:00`);
          }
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

    if (!birthMonth || !birthDay) {
      setError('Please choose your birth month, day, and 4-digit year.');
      return;
    }
    const yearCheck = validateBirthYear(birthYear, new Date().getFullYear());
    if (!yearCheck.valid || !yearCheck.year) {
      setError(yearCheck.error || 'Enter a valid 4-digit birth year.');
      return;
    }
    const year = yearCheck.year;
    const month = Number(birthMonth);
    const day = Number(birthDay);
    if (!isValidGregorianDate(year, month, day)) {
      setError('That calendar date does not exist — please adjust the day.');
      return;
    }

    const birthDate = `${String(year)}-${birthMonth}-${birthDay}`;
    const hasTime = Boolean(birthTime.trim());

    try {
      const calculated = calculateBaZiFiveElements({
        birthDate,
        birthTime: hasTime ? birthTime : undefined,
        unknownTime: !hasTime,
      });
      setResult(calculated);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(calculated));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to calculate chart.');
    }
  }

  function handleReset() {
    setResult(null);
    setBirthMonth('');
    setBirthDay('');
    setBirthYear('');
    setBirthTime('');
    setError(null);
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
              hidden-stem weights (total 8.0 across four pillars).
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

        <form onSubmit={handleCalculate} data-clarity-mask="true" className="mt-6 grid gap-4 md:grid-cols-12 md:items-start" noValidate>
          <div className="md:col-span-3">
            <label
              htmlFor="wuxing-birth-month"
              className="block font-mono text-[10px] font-medium tracking-[0.14em] text-[#676A70] uppercase"
            >
              Month
            </label>
            <select
              id="wuxing-birth-month"
              value={birthMonth}
              onChange={(e) => setBirthMonth(e.target.value)}
              data-clarity-mask="true"
              className="mt-2 h-[46px] w-full border border-[#CFC8B9] bg-[#F6F3EC] px-3 text-sm text-[#24262B] focus:border-[#24262B] focus:bg-white focus:outline-none"
            >
              <option value="">Month</option>
              {MONTHS_EN.map((m) => (
                <option key={m.val} value={m.val}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="wuxing-birth-day"
              className="block font-mono text-[10px] font-medium tracking-[0.14em] text-[#676A70] uppercase"
            >
              Day
            </label>
            <select
              id="wuxing-birth-day"
              value={birthDay}
              onChange={(e) => setBirthDay(e.target.value)}
              data-clarity-mask="true"
              className="mt-2 h-[46px] w-full border border-[#CFC8B9] bg-[#F6F3EC] px-3 text-sm text-[#24262B] focus:border-[#24262B] focus:bg-white focus:outline-none"
            >
              <option value="">Day</option>
              {Array.from({ length: 31 }, (_, i) => {
                const d = String(i + 1).padStart(2, '0');
                return (
                  <option key={d} value={d}>
                    {d}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="wuxing-birth-year"
              className="block font-mono text-[10px] font-medium tracking-[0.14em] text-[#676A70] uppercase"
            >
              Year
            </label>
            <input
              id="wuxing-birth-year"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength={4}
              placeholder="YYYY"
              autoComplete="bday-year"
              data-clarity-mask="true"
              value={birthYear}
              onChange={(e) => setBirthYear(e.target.value)}
              className="mt-2 h-[46px] w-full border border-[#CFC8B9] bg-[#F6F3EC] px-3 font-mono text-sm text-[#24262B] placeholder:text-[#989A9F] focus:border-[#24262B] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="wuxing-birth-time"
              className="block font-mono text-[10px] font-medium tracking-[0.14em] text-[#676A70] uppercase"
            >
              Time (Opt.)
            </label>
            <select
              id="wuxing-birth-time"
              value={birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              data-clarity-mask="true"
              aria-describedby="calc-time-helper"
              className="mt-2 h-[46px] w-full border border-[#CFC8B9] bg-[#F6F3EC] px-2.5 text-sm text-[#24262B] focus:border-[#24262B] focus:bg-white focus:outline-none"
            >
              <option value="">Optional</option>
              {HOURS_EN.map((h) => (
                <option key={h.val} value={h.val}>
                  {h.label}
                </option>
              ))}
            </select>
            <p id="calc-time-helper" className="mt-1 font-mono text-[9.5px] text-[#8C8E94]">
              Optional — leave blank if unsure
            </p>
          </div>

          <div className="md:col-span-3 md:pt-[22px]">
            <button
              type="submit"
              className="inline-flex h-[46px] w-full cursor-pointer items-center justify-center gap-2 border border-[#B84233] bg-[#B84233] px-5 font-mono text-[11px] font-medium tracking-[0.14em] text-[#FAF8F3] uppercase transition hover:bg-[#963225]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Calculate Chart
            </button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-[#7A7D84]">
          <span>Standard clock time · Solar-term aligned</span>
          <details className="relative inline-block">
            <summary
              aria-label="Late night birth time rule (23:00–23:59)"
              className="inline-flex h-4 w-4 cursor-pointer list-none items-center justify-center rounded-full border border-[#CFC8B9] text-[9px] text-[#575A60] transition hover:border-[#24262B] hover:text-[#24262B] focus:outline-2 focus:outline-offset-2 focus:outline-[#24262B] [&::-webkit-details-marker]:hidden"
            >
              ?
            </summary>
            <div className="absolute left-0 bottom-6 z-20 w-72 border border-[#DCD6C9] bg-[#FAF8F3] p-3 font-sans text-xs leading-relaxed text-[#4C4F56] shadow-lg">
              Late night rule (23:00–23:59): counted under the next day&apos;s Day Pillar following mainstream BaZi convention. Birth time is evaluated in standard clock time without longitude adjustment.
            </div>
          </details>
        </div>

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
