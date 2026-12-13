import { useState } from 'react';
import { FIVE_ELEMENT_META, type FiveElement } from '@/utils/baziCalculator';

type CycleMode = 'generating' | 'regulating';

interface NodePos {
  element: FiveElement;
  x: number;
  y: number;
}

/** Pentagon vertex positions (top = Fire, clockwise: Earth, Metal, Water, Wood) */
const NODES: NodePos[] = [
  { element: 'Fire', x: 180, y: 42 },
  { element: 'Earth', x: 311, y: 137 },
  { element: 'Metal', x: 261, y: 292 },
  { element: 'Water', x: 99, y: 292 },
  { element: 'Wood', x: 49, y: 137 },
];

const GENERATING_EDGES: Array<{ from: FiveElement; to: FiveElement; summary: string }> = [
  { from: 'Wood', to: 'Fire', summary: 'Momentum fuels warmth and creative spark.' },
  { from: 'Fire', to: 'Earth', summary: 'Warmth settles into calm, grounded trust.' },
  { from: 'Earth', to: 'Metal', summary: 'Steady routines refine into crisp clarity.' },
  { from: 'Metal', to: 'Water', summary: 'Subtracting clutter opens deep stillness.' },
  { from: 'Water', to: 'Wood', summary: 'Unhurried rest nourishes fresh growth.' },
];

const REGULATING_EDGES: Array<{ from: FiveElement; to: FiveElement; summary: string }> = [
  { from: 'Wood', to: 'Earth', summary: 'Active growth breaks stagnant inertia.' },
  { from: 'Earth', to: 'Water', summary: 'Grounded habits steady emotional overwhelm.' },
  { from: 'Water', to: 'Fire', summary: 'Quiet solitude cools overwork and burnout.' },
  { from: 'Fire', to: 'Metal', summary: 'Warmth softens rigid perfectionism.' },
  { from: 'Metal', to: 'Wood', summary: 'Clean boundaries keep ambition focused.' },
];

function getNode(el: FiveElement): NodePos {
  return NODES.find((n) => n.element === el)!;
}

/** Shorten a line segment on both ends so it meets circle edges cleanly */
function trimLine(x1: number, y1: number, x2: number, y2: number, pad = 34) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  return {
    x1: x1 + ux * pad,
    y1: y1 + uy * pad,
    x2: x2 - ux * pad,
    y2: y2 - uy * pad,
  };
}

export default function WuxingCycleDiagram() {
  const [mode, setMode] = useState<CycleMode>('generating');
  const [selected, setSelected] = useState<FiveElement>('Wood');

  const edges = mode === 'generating' ? GENERATING_EDGES : REGULATING_EDGES;
  const activeOutgoing = edges.find((e) => e.from === selected)!;
  const activeIncoming = edges.find((e) => e.to === selected)!;

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
      {/* Interactive SVG Pentagram */}
      <div className="flex flex-col items-center border border-[#DCD6C9] bg-[#FAF8F3] p-6 md:p-8 lg:col-span-6">
        <div className="flex w-full items-center justify-between border-b border-[#DCD6C9] pb-4">
          <span className="font-mono text-[10px] tracking-[0.16em] text-[#5E6168] uppercase">
            FIG. 03 · INTERACTIVE CYCLE
          </span>

          <div className="inline-flex border border-[#24262B]" role="group" aria-label="Cycle mode">
            <button
              type="button"
              onClick={() => setMode('generating')}
              className={`cursor-pointer px-3 py-1 font-mono text-[10px] font-medium tracking-[0.12em] uppercase transition ${
                mode === 'generating'
                  ? 'bg-[#24262B] text-[#F6F3EC]'
                  : 'bg-transparent text-[#4C4F56] hover:bg-[#EFEAE0]'
              }`}
            >
              生 Generating
            </button>
            <button
              type="button"
              onClick={() => setMode('regulating')}
              className={`cursor-pointer border-l border-[#24262B] px-3 py-1 font-mono text-[10px] font-medium tracking-[0.12em] uppercase transition ${
                mode === 'regulating'
                  ? 'bg-[#B84233] text-[#FAF8F3]'
                  : 'bg-transparent text-[#4C4F56] hover:bg-[#EFEAE0]'
              }`}
            >
              克 Regulating
            </button>
          </div>
        </div>

        <svg
          viewBox="0 0 360 340"
          className="mt-4 w-full max-w-[360px]"
          role="img"
          aria-label={`Five Elements ${mode} cycle diagram`}
        >
          <defs>
            <marker
              id="arrow-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#C4BEB2" />
            </marker>
            <marker
              id="arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path
                d="M 0 1 L 10 5 L 0 9 z"
                fill={mode === 'generating' ? '#24262B' : '#B84233'}
              />
            </marker>
          </defs>

          {/* Subtle Outer Reference Circle */}
          <circle
            cx="180"
            cy="182"
            r="138"
            fill="none"
            stroke="#E5DFD2"
            strokeWidth="1"
            strokeDasharray="3 4"
          />

          {/* Directed Edges */}
          {edges.map((edge) => {
            const p1 = getNode(edge.from);
            const p2 = getNode(edge.to);
            const seg = trimLine(p1.x, p1.y, p2.x, p2.y, 33);
            const isHighlighted = edge.from === selected;
            return (
              <line
                key={`${edge.from}-${edge.to}`}
                x1={seg.x1}
                y1={seg.y1}
                x2={seg.x2}
                y2={seg.y2}
                stroke={
                  isHighlighted
                    ? mode === 'generating'
                      ? '#24262B'
                      : '#B84233'
                    : '#CCC6BA'
                }
                strokeWidth={isHighlighted ? 2.2 : 1.1}
                strokeDasharray={mode === 'regulating' && !isHighlighted ? '4 4' : undefined}
                markerEnd={isHighlighted ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
              />
            );
          })}

          {/* Center Label */}
          <text
            x="180"
            y="177"
            textAnchor="middle"
            className="fill-[#24262B] font-serif text-lg"
            style={{ fontSize: '18px' }}
          >
            {mode === 'generating' ? '相生' : '相克'}
          </text>
          <text
            x="180"
            y="196"
            textAnchor="middle"
            className="fill-[#8C8E94] font-mono uppercase"
            style={{ fontSize: '9px', letterSpacing: '0.16em' }}
          >
            {mode === 'generating' ? 'NOURISHING' : 'BALANCING'}
          </text>

          {/* Clickable Element Nodes */}
          {NODES.map((node) => {
            const meta = FIVE_ELEMENT_META[node.element];
            const isSelected = node.element === selected;
            const isTarget = activeOutgoing.to === node.element;
            return (
              <g
                key={node.element}
                onClick={() => setSelected(node.element)}
                className="cursor-pointer"
              >
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="27"
                  fill={isSelected ? meta.colorHex : '#FAF8F3'}
                  stroke={
                    isSelected
                      ? meta.colorHex
                      : isTarget
                        ? mode === 'generating'
                          ? '#24262B'
                          : '#B84233'
                        : '#CFC8B9'
                  }
                  strokeWidth={isSelected || isTarget ? 2 : 1.2}
                />
                <text
                  x={node.x}
                  y={node.y - 2}
                  textAnchor="middle"
                  fill={isSelected ? '#FAF8F3' : '#24262B'}
                  style={{ fontFamily: 'var(--font-serif)', fontSize: '16px', fontWeight: 500 }}
                >
                  {meta.zhName}
                </text>
                <text
                  x={node.x}
                  y={node.y + 13}
                  textAnchor="middle"
                  fill={isSelected ? '#F6F3EC' : '#676A70'}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '8.5px',
                    letterSpacing: '0.08em',
                  }}
                >
                  {node.element.toUpperCase()}
                </text>
              </g>
            );
          })}
        </svg>

        <p className="mt-2 font-mono text-[10px] tracking-[0.12em] text-[#5E6168] uppercase">
          Click any element node to trace its relationship
        </p>
      </div>

      {/* Relationship Visual Column */}
      <div className="lg:col-span-6">
        <p className="font-mono text-[11px] font-medium tracking-[0.18em] text-[#B84233] uppercase">
          03 · The Cycle
        </p>
        <h2 className="mt-2 font-serif text-3xl font-medium leading-tight text-[#24262B] md:text-4xl">
          Every element moves in relation.
        </h2>
        <p className="mt-3 text-sm text-[#676A70]">
          Click a node to see what feeds it (<strong className="font-medium text-[#24262B]">生</strong>) or tempers excess (<strong className="font-medium text-[#24262B]">克</strong>).
        </p>

        <div className="mt-7 space-y-3.5">
          <div className="border border-[#24262B] bg-[#FAF8F3] p-5">
            <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase">
              <span className="inline-flex items-center gap-1.5 text-[#24262B]">
                <span
                  className="h-2.5 w-2.5"
                  style={{ backgroundColor: FIVE_ELEMENT_META[selected].colorHex }}
                />
                {FIVE_ELEMENT_META[selected].zhName} {selected}
              </span>
              <span className="text-[#B84233]">
                {mode === 'generating' ? '── 生 nourishes →' : '── 克 tempers →'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#24262B]">
                <span
                  className="h-2.5 w-2.5"
                  style={{ backgroundColor: FIVE_ELEMENT_META[activeOutgoing.to].colorHex }}
                />
                {FIVE_ELEMENT_META[activeOutgoing.to].zhName} {activeOutgoing.to}
              </span>
            </div>
            <p className="mt-3 font-serif text-lg leading-snug text-[#24262B]">
              {activeOutgoing.summary}
            </p>
          </div>

          <div className="border border-[#DCD6C9] bg-[#F6F3EC] p-5">
            <div className="flex items-center gap-2.5 font-mono text-[11px] text-[#676A70] uppercase">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2"
                  style={{ backgroundColor: FIVE_ELEMENT_META[activeIncoming.from].colorHex }}
                />
                {FIVE_ELEMENT_META[activeIncoming.from].zhName} {activeIncoming.from}
              </span>
              <span>{mode === 'generating' ? '→ feeds' : '→ checks'}</span>
              <span className="inline-flex items-center gap-1.5 text-[#24262B]">
                <span
                  className="h-2 w-2"
                  style={{ backgroundColor: FIVE_ELEMENT_META[selected].colorHex }}
                />
                {FIVE_ELEMENT_META[selected].zhName} {selected}
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#676A70]">
              {activeIncoming.summary}
            </p>
          </div>
        </div>

        <div className="mt-6">
          <a
            href="/philosophy"
            className="font-mono text-[11px] font-medium tracking-[0.12em] text-[#24262B] uppercase underline underline-offset-4 hover:text-[#B84233]"
          >
            Read Full Five-Phase Theory →
          </a>
        </div>
      </div>
    </div>
  );
}
