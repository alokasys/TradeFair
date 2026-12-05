import type { RulerFigure } from '@/lib/figures';

// Same 260-unit box as the number line, so labels stay legible at 320px.
const W = 260;
const H = 98;
const LEFT = 16;
const RIGHT = W - 16;
const BAR_Y = 10;
const BAR_H = 16;
const BODY_Y = 42;
const BODY_H = 50;

export default function Ruler({ figure }: { figure: RulerFigure }) {
  const marks = figure.inches * figure.parts;
  const x = (m: number) => LEFT + ((RIGHT - LEFT) * m) / marks;
  const tick = (m: number) => (m % figure.parts === 0 ? 22 : figure.parts === 4 && m % 2 === 0 ? 15 : 10);
  const { from, to } = figure.object;

  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[26rem] h-auto text-student-text">
      <rect x={LEFT - 10} y={BODY_Y} width={RIGHT - LEFT + 20} height={BODY_H} rx={5} fill="#FEF3C7" stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: marks + 1 }, (_, m) => (
        <line key={m} x1={x(m)} x2={x(m)} y1={BODY_Y} y2={BODY_Y + tick(m)} stroke="currentColor" strokeWidth={m % figure.parts === 0 ? 2.2 : 1.6} />
      ))}
      {Array.from({ length: figure.inches + 1 }, (_, i) => (
        <text key={`n${i}`} x={x(i * figure.parts)} y={BODY_Y + 43} textAnchor="middle" fontSize={17} fontWeight={700} fill="currentColor">
          {i}
        </text>
      ))}
      <g className="text-[color-mix(in_srgb,var(--s-primary)_75%,black)]">
        <rect x={x(from)} y={BAR_Y} width={x(to) - x(from)} height={BAR_H} rx={4} fill="currentColor" />
        {[from, to].map((m) => (
          <line key={`g${m}`} x1={x(m)} x2={x(m)} y1={BAR_Y + BAR_H} y2={BODY_Y} stroke="currentColor" strokeWidth={1.6} strokeDasharray="3 2" />
        ))}
      </g>
    </svg>
  );
}
