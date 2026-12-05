import type { BoxPlotFigure } from '@/lib/figures';

// The box and whiskers sit just above a number line, with a faint guide down
// from each of the five values to the mark it stands on.
const W = 260;
const LEFT = 18;
const RIGHT = W - 18;
const TOP = 10;
const BOX_H = 36;

export default function BoxPlot({ figure }: { figure: BoxPlotFigure }) {
  const [min, q1, median, q3, max] = figure.values;
  const x = (v: number) => LEFT + ((RIGHT - LEFT) * (v - figure.from)) / (figure.to - figure.from);
  const mid = TOP + BOX_H / 2;
  const axisY = TOP + BOX_H + 16;
  const marks = Array.from({ length: (figure.to - figure.from) / figure.step + 1 }, (_, k) => figure.from + k * figure.step);
  // Labels alternate between two rows when three-digit numbers would touch.
  const staggered = Math.max(...marks.map((v) => String(v).length)) * 7.5 > (RIGHT - LEFT) / (marks.length - 1) - 4;
  const titleY = axisY + (staggered ? 52 : 38);
  const H = titleY + 8;

  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[26rem] h-auto text-student-text">
      <line x1={LEFT - 6} x2={RIGHT + 6} y1={axisY} y2={axisY} stroke="currentColor" strokeWidth={2} />
      {marks.map((v, k) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={axisY - 5} y2={axisY + 5} stroke="currentColor" strokeWidth={1.8} />
          <text x={x(v)} y={axisY + (staggered && k % 2 === 1 ? 34 : 19)} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor">
            {v}
          </text>
        </g>
      ))}
      {figure.values.map((v, i) => (
        <line key={i} x1={x(v)} x2={x(v)} y1={mid} y2={axisY} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="3 3" />
      ))}
      <g className="text-[color-mix(in_srgb,var(--s-primary)_75%,black)]" stroke="currentColor" strokeWidth={2.2}>
        <line x1={x(min)} x2={x(q1)} y1={mid} y2={mid} />
        <line x1={x(q3)} x2={x(max)} y1={mid} y2={mid} />
        <line x1={x(min)} x2={x(min)} y1={mid - 8} y2={mid + 8} />
        <line x1={x(max)} x2={x(max)} y1={mid - 8} y2={mid + 8} />
        <rect x={x(q1)} y={TOP} width={x(q3) - x(q1)} height={BOX_H} fill="color-mix(in srgb, var(--s-primary) 30%, white)" />
        <line x1={x(median)} x2={x(median)} y1={TOP} y2={TOP + BOX_H} strokeWidth={3.2} />
      </g>
      <text x={LEFT + (RIGHT - LEFT) / 2} y={titleY} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">
        {figure.label}
      </text>
    </svg>
  );
}
