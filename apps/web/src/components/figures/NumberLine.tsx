import type { NumberLineFigure } from '@/lib/figures';

// Drawn in a 260-unit-wide box. The card is about 232px wide at a 320px
// viewport, so 18-unit labels still render at 16px there; max-w keeps them
// from growing huge on a desktop card.
const W = 260;
const H = 84;
const LEFT = 18;
const RIGHT = W - 18;
const LINE_Y = 38;

export default function NumberLine({ figure }: { figure: NumberLineFigure }) {
  const intervals = figure.wholes * figure.parts;
  const x = (tick: number) => LEFT + ((RIGHT - LEFT) * tick) / intervals;
  const ticks = Array.from({ length: intervals + 1 }, (_, t) => t);

  return (
    <svg
      role="img"
      aria-label={figure.description}
      viewBox={`0 0 ${W} ${H}`}
      className="w-full max-w-[26rem] h-auto text-student-text"
    >
      <line x1={LEFT} y1={LINE_Y} x2={RIGHT} y2={LINE_Y} stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
      {ticks.map((t) => {
        const whole = t % figure.parts === 0;
        return (
          <line
            key={t}
            x1={x(t)}
            x2={x(t)}
            y1={LINE_Y - (whole ? 12 : 8)}
            y2={LINE_Y + (whole ? 12 : 8)}
            stroke="currentColor"
            strokeWidth={whole ? 2.5 : 2}
          />
        );
      })}
      {figure.labels.map((l) => (
        <text key={`l${l.at}`} x={x(l.at)} y={LINE_Y + 34} textAnchor="middle" fontSize={18} fontWeight={700} fill="currentColor">
          {l.text}
        </text>
      ))}
      {figure.points.map((p) => (
        <g key={`p${p.name}`} className="text-[color-mix(in_srgb,var(--s-primary)_75%,black)]">
          <circle cx={x(p.at)} cy={LINE_Y} r={6.5} fill="currentColor" />
          <text x={x(p.at)} y={LINE_Y - 18} textAnchor="middle" fontSize={17} fontWeight={800} fill="currentColor">
            {p.name}
          </text>
        </g>
      ))}
    </svg>
  );
}
