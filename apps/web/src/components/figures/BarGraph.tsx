import type { BarGraphFigure } from '@/lib/figures';

// Horizontal bars: category names sit in a column on the left, where long
// names like "Swimming" fit, and the scale runs along the bottom.
const W = 260;
const NAME_W = 74;
const LEFT = NAME_W + 6;
const RIGHT = W - 12;
const ROW = 26;
const TOP = 8;

export default function BarGraph({ figure }: { figure: BarGraphFigure }) {
  const x = (v: number) => LEFT + ((RIGHT - LEFT) * v) / figure.top;
  const bottom = TOP + figure.bars.length * ROW + 4;
  const lines = Array.from({ length: figure.top / figure.step + 1 }, (_, k) => k * figure.step);
  // Past six lines, two-digit labels would touch at 320px, so they alternate
  // between two rows, as on the line plot.
  const staggered = lines.length > 6;
  const H = bottom + (staggered ? 40 : 26);

  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[26rem] h-auto text-student-text">
      {lines.map((v, k) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={TOP} y2={bottom} stroke="currentColor" strokeOpacity={v === 0 ? 1 : 0.35} strokeWidth={v === 0 ? 2 : 1} />
          <text x={x(v)} y={bottom + (staggered && k % 2 === 1 ? 33 : 18)} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor">
            {v}
          </text>
        </g>
      ))}
      <line x1={LEFT} x2={RIGHT} y1={bottom} y2={bottom} stroke="currentColor" strokeWidth={2} />
      {figure.bars.map((b, i) => {
        const y = TOP + i * ROW + 5;
        return (
          <g key={b.name}>
            <text x={NAME_W} y={y + 13} textAnchor="end" fontSize={14} fontWeight={700} fill="currentColor">
              {b.name}
            </text>
            <rect
              x={LEFT}
              y={y}
              width={x(b.value) - LEFT}
              height={ROW - 10}
              rx={3}
              className="text-[color-mix(in_srgb,var(--s-primary)_75%,black)]"
              fill="currentColor"
            />
          </g>
        );
      })}
    </svg>
  );
}
