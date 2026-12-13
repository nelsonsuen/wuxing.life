import { useState } from 'react';
import { FIVE_ELEMENT_META, type FiveElement } from '@/utils/baziCalculator';

interface RoomPin {
  id: string;
  element: FiveElement;
  x: string;
  y: string;
  object: string;
  effect: string;
}

const ROOM_PINS: RoomPin[] = [
  {
    id: 'fiddle-fig',
    element: 'Wood',
    x: '92%',
    y: '45%',
    object: 'Fiddle-Leaf Fig',
    effect: 'Vertical greenery lifts stagnant energy by the window.',
  },
  {
    id: 'brass-lamp',
    element: 'Metal',
    x: '72.5%',
    y: '44%',
    object: 'Brushed Brass Lamp',
    effect: 'Clean metallic geometry brings crisp visual clarity.',
  },
  {
    id: 'amber-candle',
    element: 'Fire',
    x: '52%',
    y: '74%',
    object: 'Amber Glass Candle',
    effect: 'Gentle dusk flame softens screen fatigue after dark.',
  },
  {
    id: 'travertine',
    element: 'Earth',
    x: '38%',
    y: '79%',
    object: 'Travertine Table',
    effect: 'Raw stone weight anchors a restless living room.',
  },
];

export default function HeroRoomCanvas() {
  const [activeId, setActiveId] = useState<string>('fiddle-fig');
  const activePin = ROOM_PINS.find((p) => p.id === activeId) ?? ROOM_PINS[0];
  const activeMeta = FIVE_ELEMENT_META[activePin.element];

  return (
    <figure className="border border-[#DCD6C9] bg-[#FAF8F3] p-3">
      <div className="relative overflow-hidden bg-[#EFEAE0]">
        <img
          src="/images/hero-american-living.jpg"
          alt="Sunlit modern American living room annotated with Wood, Metal, Fire, and Earth elements"
          className="aspect-[16/9] w-full object-cover"
          loading="lazy"
        />

        {/* Subtle top-left gradient for crisp caption legibility */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#1C1E22]/25 to-transparent" />

        {/* Interactive Element Specimen Pins */}
        {ROOM_PINS.map((pin) => {
          const meta = FIVE_ELEMENT_META[pin.element];
          const isActive = pin.id === activeId;
          return (
            <button
              key={pin.id}
              type="button"
              onClick={() => setActiveId(pin.id)}
              onMouseEnter={() => setActiveId(pin.id)}
              aria-label={`${meta.key}: ${pin.object}`}
              aria-pressed={isActive}
              style={{ left: pin.x, top: pin.y }}
              className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
            >
              {/* Soft outer ring on active */}
              <span
                className={`absolute -inset-2 rounded-full transition duration-300 ${
                  isActive ? 'scale-100 opacity-35' : 'scale-75 opacity-0 group-hover:opacity-25'
                }`}
                style={{ backgroundColor: meta.colorHex }}
              />
              <span
                className={`relative flex h-8 w-8 items-center justify-center border font-serif text-xs font-medium shadow-md transition duration-200 ${
                  isActive
                    ? 'scale-110 border-[#FAF8F3] text-[#FAF8F3]'
                    : 'border-[#24262B]/20 bg-[#FAF8F3]/95 text-[#24262B] hover:scale-105'
                }`}
                style={isActive ? { backgroundColor: meta.colorHex } : undefined}
              >
                {meta.zhName}
              </span>
            </button>
          );
        })}

        {/* Active Archival Annotation Card (positioned over open wall molding) */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-4 border border-[#FAF8F3]/25 bg-[#1C1E22]/88 px-4 py-3 text-[#FAF8F3] backdrop-blur-md sm:right-auto sm:max-w-[295px]">
          <div className="flex items-start gap-3">
            <span
              className="mt-1 h-2.5 w-2.5 shrink-0"
              style={{ backgroundColor: activeMeta.colorHex }}
            />
            <div>
              <p className="font-mono text-[10px] tracking-[0.16em] text-[#D8CFC2] uppercase">
                {activeMeta.zhName} {activeMeta.key} · {activePin.object}
              </p>
              <p className="mt-0.5 text-xs leading-snug text-[#FAF8F3]">
                {activePin.effect}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Plate Strip */}
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DFD2] pt-2.5 font-mono text-[10px] tracking-[0.12em] text-[#676A70] uppercase">
        <span>PL.000 · Tap pins to inspect room energy</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {ROOM_PINS.map((pin) => {
            const meta = FIVE_ELEMENT_META[pin.element];
            const isActive = pin.id === activeId;
            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => setActiveId(pin.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 px-2 py-0.5 transition ${
                  isActive
                    ? 'bg-[#24262B] text-[#FAF8F3]'
                    : 'bg-[#EFEAE0] text-[#4C4F56] hover:bg-[#E2DBCD]'
                }`}
              >
                <span className="h-1.5 w-1.5" style={{ backgroundColor: meta.colorHex }} />
                <span>{meta.key}</span>
              </button>
            );
          })}
        </div>
      </figcaption>
    </figure>
  );
}
