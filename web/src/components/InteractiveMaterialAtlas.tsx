import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  FIVE_ELEMENT_META,
  FIVE_ELEMENT_ORDER,
  type FiveElement,
} from '@/utils/baziCalculator';

interface MaterialSpot {
  x: string;
  y: string;
  specimen: string;
  wash: string;
  swatches: string[];
  oneLineShift: string;
  tags: string[];
}

const MATERIAL_SPOTS: Record<FiveElement, MaterialSpot> = {
  Wood: {
    x: '36%',
    y: '36%',
    specimen: 'American Black Walnut',
    wash: '#ECF2EC',
    swatches: ['#3D6B4F', '#6B8B74', '#8A9A7B', '#4B5B45'],
    oneLineShift: 'Add one tall plant or walnut tray on the left side of your desk.',
    tags: ['Walnut', 'Bamboo', 'Raw Linen', 'Hinoki'],
  },
  Fire: {
    x: '73%',
    y: '39%',
    specimen: 'Unglazed Terracotta Clay',
    wash: '#F6ECE8',
    swatches: ['#B84A39', '#C86D51', '#D99B78', '#8D3B2F'],
    oneLineShift: 'Swap harsh overhead LEDs for one 2700K lamp after dusk.',
    tags: ['Terracotta', 'Amber Glass', 'Sandalwood', 'Warm Light'],
  },
  Earth: {
    x: '26%',
    y: '60%',
    specimen: 'Honed Travertine Stone',
    wash: '#F4EFE4',
    swatches: ['#A68255', '#C7B299', '#DDD0BC', '#7F6648'],
    oneLineShift: 'Anchor a cluttered surface with one heavy matte stone dish.',
    tags: ['Travertine', 'Stoneware', 'Ochre Clay', 'Vetiver'],
  },
  Metal: {
    x: '50%',
    y: '66%',
    specimen: 'Brushed Solid H59 Brass',
    wash: '#EFF0F2',
    swatches: ['#7A7F86', '#B7A26B', '#C9CDD1', '#4C5057'],
    oneLineShift: 'Clear 30% of visual clutter and leave crisp negative space.',
    tags: ['Brushed Brass', '925 Silver', 'Porcelain', 'Eucalyptus'],
  },
  Water: {
    x: '73%',
    y: '61%',
    specimen: 'Smoked Fluted Glass',
    wash: '#EBF0F5',
    swatches: ['#2F4F6B', '#5A768E', '#262B31', '#8FA4B5'],
    oneLineShift: 'Place a smoked glass carafe bedside to invite evening stillness.',
    tags: ['Fluted Glass', 'Obsidian', 'Ink Stone', 'Sea Salt'],
  },
};

export default function InteractiveMaterialAtlas() {
  const [active, setActive] = useState<FiveElement>('Wood');
  const meta = FIVE_ELEMENT_META[active];
  const spot = MATERIAL_SPOTS[active];

  return (
    <div
      className="border-y border-[#DCD6C9] transition-colors duration-500"
      style={{ backgroundColor: spot.wash }}
    >
      <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-22">
        {/* Compact Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#24262B]/15 pb-5 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-[0.18em] text-[#B84233] uppercase">
              02 · Material Atlas
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-medium text-[#24262B] md:text-4xl">
              Touch the five elements
            </h2>
          </div>

          {/* Compact 5-phase visual selector */}
          <div
            className="inline-flex border border-[#24262B]/20 bg-[#FAF8F3]"
            role="tablist"
            aria-label="Select element material"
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
                  className={`inline-flex cursor-pointer items-center gap-1.5 border-r border-[#24262B]/15 px-3 py-2 font-mono text-[11px] uppercase transition last:border-r-0 ${
                    isSelected
                      ? 'bg-[#24262B] text-[#FAF8F3]'
                      : 'text-[#4C4F56] hover:bg-[#EFEAE0]'
                  }`}
                >
                  <span
                    className="h-2 w-2 shrink-0"
                    style={{ backgroundColor: item.colorHex }}
                  />
                  <span className="font-serif text-sm normal-case">{item.zhName}</span>
                  <span className="hidden sm:inline">{item.key}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Split: Interactive Material Photo + Visual Specimen Card */}
        <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-12">
          {/* Interactive Hotspot Photograph */}
          <div className="border border-[#24262B]/15 bg-[#FAF8F3] p-3 lg:col-span-6">
            <div className="relative overflow-hidden bg-[#EFEAE0]">
              <img
                src="/images/pl-001-five-materials.jpg"
                alt="Five elemental materials: walnut wood, terracotta clay, honed travertine, brushed brass, and smoked fluted glass"
                className="aspect-[4/4.3] w-full object-cover"
                loading="lazy"
              />

              {FIVE_ELEMENT_ORDER.map((el) => {
                const item = FIVE_ELEMENT_META[el];
                const pos = MATERIAL_SPOTS[el];
                const isSelected = el === active;
                return (
                  <button
                    key={el}
                    type="button"
                    onClick={() => setActive(el)}
                    aria-label={`Inspect ${el} (${pos.specimen})`}
                    aria-pressed={isSelected}
                    style={{ left: pos.x, top: pos.y }}
                    className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
                  >
                    <span
                      className={`absolute -inset-2.5 rounded-full transition duration-300 ${
                        isSelected
                          ? 'scale-100 opacity-30'
                          : 'scale-75 opacity-0 group-hover:opacity-25'
                      }`}
                      style={{ backgroundColor: item.colorHex }}
                    />
                    <span
                      className={`relative flex h-9 w-9 items-center justify-center border font-serif text-sm font-medium shadow-md transition duration-200 ${
                        isSelected
                          ? 'scale-115 border-[#FAF8F3] text-[#FAF8F3]'
                          : 'border-[#24262B]/25 bg-[#FAF8F3]/92 text-[#24262B] hover:scale-105'
                      }`}
                      style={isSelected ? { backgroundColor: item.colorHex } : undefined}
                    >
                      {item.zhName}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 flex items-center justify-between font-mono text-[10px] tracking-[0.12em] text-[#676A70] uppercase">
              <span>PL.002 · Click any material specimen</span>
              <span className="text-[#24262B]">{spot.specimen}</span>
            </p>
          </div>

          {/* Right Visual Specimen Readout (Zero Wall of Text) */}
          <div className="flex flex-col justify-between border border-[#24262B]/15 bg-[#FAF8F3] p-6 md:p-8 lg:col-span-6">
            <div>
              {/* Top Metadata Strip */}
              <div className="flex items-center justify-between border-b border-[#E5DFD2] pb-4 font-mono text-[10px] tracking-[0.16em] text-[#5E6168] uppercase">
                <span>{meta.season} · {meta.direction}</span>
                <span style={{ color: meta.displayHex }}>{meta.energyKeyword}</span>
              </div>

              {/* Big Glyph + Title */}
              <div className="mt-6 flex items-center gap-4">
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center font-serif text-3xl text-[#FAF8F3]"
                  style={{ backgroundColor: meta.colorHex }}
                >
                  {meta.zhName}
                </div>
                <div>
                  <h3 className="font-serif text-3xl font-medium text-[#24262B]">
                    {meta.key}{' '}
                    <span className="text-lg font-normal text-[#5E6168]">{meta.pinyin}</span>
                  </h3>
                  <p className="mt-0.5 font-mono text-[11px] tracking-[0.12em] text-[#676A70] uppercase">
                    Specimen: {spot.specimen}
                  </p>
                </div>
              </div>

              {/* Visual Pigment Swatch Strip */}
              <div className="mt-7">
                <p className="font-mono text-[10px] tracking-[0.16em] text-[#5E6168] uppercase">
                  Mineral Palette
                </p>
                <div className="mt-2.5 grid grid-cols-4 gap-2">
                  {spot.swatches.map((hex) => (
                    <div key={hex} className="space-y-1">
                      <div
                        className="h-10 w-full border border-[#24262B]/10"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="block font-mono text-[9px] text-[#5E6168]">{hex}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tactile Tags */}
              <div className="mt-6">
                <p className="font-mono text-[10px] tracking-[0.16em] text-[#5E6168] uppercase">
                  Textures &amp; Scent
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {spot.tags.map((tag) => (
                    <span
                      key={tag}
                      className="border border-[#DCD6C9] bg-[#F6F3EC] px-3 py-1 font-mono text-[11px] text-[#24262B]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Single Crisp Actionable Shift */}
              <div
                className="mt-6 border-l-2 bg-[#F6F3EC] px-4 py-3.5"
                style={{ borderColor: meta.colorHex }}
              >
                <p className="font-mono text-[10px] tracking-[0.14em] text-[#5E6168] uppercase">
                  One-Minute Room Shift
                </p>
                <p className="mt-1 font-serif text-base text-[#24262B]">
                  {spot.oneLineShift}
                </p>
              </div>
            </div>

            {/* Footer Action */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5DFD2] pt-5">
              <a
                href={`/journal?element=${active}`}
                className="inline-flex items-center gap-2 border border-[#24262B] bg-[#24262B] px-4 py-2.5 font-mono text-[11px] font-medium tracking-[0.12em] text-[#FAF8F3] uppercase transition hover:border-[#B84233] hover:bg-[#B84233]"
              >
                <span>{meta.key} Field Notes</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <a
                href="/calculator"
                className="font-mono text-[11px] tracking-[0.12em] text-[#676A70] uppercase underline underline-offset-4 hover:text-[#B84233]"
              >
                Check your {meta.key} % →
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
