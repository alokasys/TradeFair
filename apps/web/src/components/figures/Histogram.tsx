import type { HistogramFigure } from '@/lib/figures';

// Bars touch, as a histogram's do, and each is labelled with its interval
// ("10–19") under its middle rather than at its edges, so no number sits on
// the border between two bars.
const W = 260;
const LEFT = 46;
const RIGHT = W - 8;
const TOP = 10;
const PLOT_H = 140;

export default function Histogram({ figure }: { figure: HistogramFigure }) {
  const bottom = TOP + PLOT_H;
  const y = (v: number) => bottom - (PLOT_H * v) / figure.top;
  const bw = (RIGHT - LEFT) / figure.counts.length;
  const lines = Array.from({ length: figure.top / figure.step + 1 }, (_, k) => k * figure.step);
  const H = bottom + 46;

  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[26rem] h-auto text-student-text">
      {lines.map((v) => (
        <g key={v}>
          <line x1={LEFT} x2={RIGHT} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 1 : 0.3} strokeWidth={v === 0 ? 2 : 1} />
          <text x={LEFT - 6} y={y(v) + 4} textAnchor="end" fontSize={12} fontWeight={600} fill="currentColor">
            {v}
          </text>
        </g>
      ))}
      <line x1={LEFT} x2={LEFT} y1={TOP} y2={bottom} stroke="currentColor" strokeWidth={2} />
      <g className="text-[color-mix(in_srgb,var(--s-primary)_75%,black)]">
        {figure.counts.map((c, i) =>
          c === 0 ? null : (
            <rect
              key={i}
              x={LEFT + i * bw}
              y={y(c)}
              width={bw}
              height={bottom - y(c)}
              fill="color-mix(in srgb, var(--s-primary) 30%, white)"
              stroke="currentColor"
              strokeWidth={1.8}
            />
          )
        )}
      </g>
      {figure.counts.map((_, i) => (
        <text key={i} x={LEFT + (i + 0.5) * bw} y={bottom + 16} textAnchor="middle" fontSize={12} fontWeight={600} fill="currentColor">
          {`${figure.from + i * figure.width}–${figure.from + (i + 1) * figure.width - 1}`}
        </text>
      ))}
      <text x={LEFT + (RIGHT - LEFT) / 2} y={bottom + 36} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">
        {figure.label}
      </text>
      <text transform={`translate(12 ${TOP + PLOT_H / 2}) rotate(-90)`} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">
        {figure.countLabel}
      </text>
    </svg>
  );
}
