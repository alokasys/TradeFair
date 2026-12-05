import type { LinePlotFigure } from '@/lib/figures';

const W = 260;
const LEFT = 22;
const RIGHT = W - 22;
const ROW = 16;

/** "1 3/4", "2", or "1/2" for the mark `t` steps after `from`. */
export function markLabel(from: number, parts: number, t: number): string {
  const whole = from + Math.floor(t / parts);
  const rest = t % parts;
  if (rest === 0) return String(whole);
  const frac = parts === 4 && rest === 2 ? '1/2' : `${rest}/${parts}`;
  return whole === 0 ? frac : `${whole} ${frac}`;
}

export default function LinePlot({ figure }: { figure: LinePlotFigure }) {
  const steps = (figure.to - figure.from) * figure.parts;
  const x = (t: number) => LEFT + ((RIGHT - LEFT) * t) / steps;
  const tallest = Math.max(1, ...figure.marks.map((m) => m.count));
  const axisY = 8 + tallest * ROW + 6;
  // Fourths and eighths alternate between two label rows so mixed numbers don't overlap.
  const staggered = figure.parts >= 4;
  const H = axisY + (staggered ? 44 : 28);

  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[26rem] h-auto text-student-text">
      <line x1={LEFT - 8} x2={RIGHT + 8} y1={axisY} y2={axisY} stroke="currentColor" strokeWidth={2.2} />
      {Array.from({ length: steps + 1 }, (_, t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={axisY - 5} y2={axisY + 5} stroke="currentColor" strokeWidth={t % figure.parts === 0 ? 2.2 : 1.6} />
          <text
            x={x(t)}
            y={axisY + (staggered && t % 2 === 1 ? 38 : 21)}
            textAnchor="middle"
            fontSize={15}
            fontWeight={t % figure.parts === 0 ? 800 : 600}
            fill="currentColor"
          >
            {markLabel(figure.from, figure.parts, t)}
          </text>
        </g>
      ))}
      <g className="text-[color-mix(in_srgb,var(--s-primary)_75%,black)]" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
        {figure.marks.flatMap((m) =>
          Array.from({ length: m.count }, (_, k) => {
            const cx = x(m.at);
            const cy = axisY - 13 - k * ROW;
            return figure.dots ? (
              <circle key={`${m.at}-${k}`} cx={cx} cy={cy} r={5.5} fill="currentColor" stroke="none" />
            ) : (
              <g key={`${m.at}-${k}`}>
                <line x1={cx - 5} y1={cy - 5} x2={cx + 5} y2={cy + 5} />
                <line x1={cx - 5} y1={cy + 5} x2={cx + 5} y2={cy - 5} />
              </g>
            );
          })
        )}
      </g>
    </svg>
  );
}
