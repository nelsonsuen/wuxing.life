import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  FIVE_ELEMENT_META,
  FIVE_ELEMENT_ORDER,
  type FiveElement,
} from '@/utils/baziCalculator';

const ATMOSPHERE_WASH: Record<FiveElement, { bg: string; border: string; index: string; note: string }> = {
  Wood: {
    bg: '#ECF2EC',
    border: '#3D6B4F',
    index: '02.1',
    note: 'Upward motion, living grain, early spring light — the quiet expansion that pulls a room out of stagnation.',
  },
  Fire: {
    bg: '#F6ECE8',
    border: '#B84A39',
    index: '02.2',
    note: 'Burnout is a fire problem, not a time problem. Healthy fire is hearth warmth and dusk light — never harsh glare.',
  },
  Earth: {
    bg: '#F4EFE4',
    border: '#A68255',
    index: '02.3',
    note: 'Physical weight and matte clay. Earth anchors scattered attention during transitions and grounds sleep.',
  },
  Metal: {
    bg: '#EFF0F2',
    border: '#7A7F86',
    index: '02.4',
    note: 'Precision, discernment, and subtraction. Metal clears visual noise so calm decisions become effortless.',
  },
  Water: {
    bg: '#EBF0F5',
    border: '#2F4F6B',
    index: '02.5',
    note: 'Stillness, depth, and unhurried reflection. Water restores strategic clarity after loud, high-output weeks.',
  },
};

export default function FiveAtmospheresRegister() {
  const [active, setActive] = useState<FiveElement>('Wood');
  const meta = FIVE_ELEMENT_META[active];
  const atmosphere = ATMOSPHERE_WASH[active];

  return (
    <div
      className="border-y border-[#DCD6C9] transition-colors duration-500"
      style={{ backgroundColor: atmosphere.bg }}
    >
      <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#24262B]/15 pb-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-[0.18em] text-[#B84233] uppercase">
              02 · The Five Phases
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium text-[#24262B] md:text-4xl">
              Five registers of change
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#676A70]">
            Select a phase to shift the atmosphere and inspect its material vocabulary, spatial
            direction, and everyday Feng Shui application.
          </p>
        </div>

        {/* Element Selector Tabs */}
        <div
          className="mt-8 grid grid-cols-5 border border-[#24262B]/20 bg-[#FAF8F3]/80"
          role="tablist"
          aria-label="Five Elements register"
        >
          {FIVE_ELEMENT_ORDER.map((el) => {
            const item = FIVE_ELEMENT_META[el];
            const isSelected = el === active;
            return (
              <button
                key={el}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActive(el)}
                className={`cursor-pointer border-r border-[#24262B]/15 px-2 py-4 text-left transition last:border-r-0 sm:px-5 ${
                  isSelected
                    ? 'bg-[#24262B] text-[#F6F3EC]'
                    : 'text-[#4C4F56] hover:bg-white/70 hover:text-[#24262B]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-serif text-xl font-medium sm:text-2xl">{item.zhName}</span>
                  <span
                    className="h-2.5 w-2.5 shrink-0"
                    style={{
                      backgroundColor: item.colorHex,
                      outline: isSelected ? '1px solid rgba(255,255,255,0.4)' : 'none',
                    }}
                  />
                </div>
                <p className="mt-1 font-mono text-[10px] tracking-[0.12em] uppercase sm:text-[11px]">
                  {item.key}
                </p>
              </button>
            );
          })}
        </div>

        {/* Active Phase Archival Monograph Panel */}
        <div className="mt-8 grid gap-8 border border-[#24262B]/15 bg-[#FAF8F3] p-6 md:grid-cols-12 md:p-10">
          <div className="md:col-span-5 md:border-r md:border-[#DCD6C9] md:pr-8">
            <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.14em] text-[#8C8E94] uppercase">
              <span>{atmosphere.index} · {meta.season}</span>
              <span>{meta.direction}</span>
            </div>

            <div className="mt-5 flex items-baseline gap-3">
              <span
                className="font-serif text-5xl font-medium"
                style={{ color: meta.displayHex }}
              >
                {meta.zhName}
              </span>
              <div>
                <h3 className="font-serif text-3xl font-medium text-[#24262B]">{meta.key}</h3>
                <p className="font-mono text-[11px] tracking-[0.12em] text-[#676A70] uppercase">
                  {meta.pinyin} · {meta.archetype}
                </p>
              </div>
            </div>

            <p className="mt-5 font-serif text-lg leading-relaxed text-[#31343A]">
              “{atmosphere.note}”
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={`/journal?element=${active}`}
                className="inline-flex items-center gap-2 border border-[#24262B] px-4 py-2 font-mono text-[11px] font-medium tracking-[0.12em] text-[#24262B] uppercase transition hover:bg-[#24262B] hover:text-[#F6F3EC]"
              >
                <span>Read {meta.key} Guides</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <a
                href="/calculator"
                className="inline-flex items-center gap-1.5 px-3 py-2 font-mono text-[11px] tracking-[0.12em] text-[#676A70] uppercase underline underline-offset-4 hover:text-[#B84233]"
              >
                Check your {meta.key} %
              </a>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 md:col-span-7">
            <div className="border-t border-[#DCD6C9] pt-4">
              <p className="font-mono text-[10px] font-medium tracking-[0.16em] text-[#8C8E94] uppercase">
                Material Vocabulary
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#24262B]">
                {meta.materials.join(' · ')}
              </p>
            </div>

            <div className="border-t border-[#DCD6C9] pt-4">
              <p className="font-mono text-[10px] font-medium tracking-[0.16em] text-[#8C8E94] uppercase">
                Pigment &amp; Palette
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#24262B]">
                {meta.colors.join(' · ')}
              </p>
            </div>

            <div className="border-t border-[#DCD6C9] pt-4">
              <p className="font-mono text-[10px] font-medium tracking-[0.16em] text-[#8C8E94] uppercase">
                Spatial / Feng Shui Shift
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#4C4F56]">{meta.spaceShift}</p>
            </div>

            <div className="border-t border-[#DCD6C9] pt-4">
              <p className="font-mono text-[10px] font-medium tracking-[0.16em] text-[#8C8E94] uppercase">
                Daily Ritual &amp; Scent
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#4C4F56]">
                {meta.dailyRitual}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
