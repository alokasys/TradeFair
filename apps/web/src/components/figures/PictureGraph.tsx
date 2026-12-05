import type { PictureGraphFigure } from '@/lib/figures';

const W = 260;
const NAME_W = 74;
const ROW = 26;
const GAP = 19;

function Symbol({ cx, cy }: { cx: number; cy: number }) {
  return <circle cx={cx} cy={cy} r={7.5} fill="currentColor" />;
}

export default function PictureGraph({ figure }: { figure: PictureGraphFigure }) {
  const keyY = figure.rows.length * ROW + 22;
  const H = keyY + 14;

  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[26rem] h-auto text-student-text">
      {figure.rows.map((row, i) => {
        const cy = 14 + i * ROW;
        return (
          <g key={row.name}>
            <text x={NAME_W} y={cy + 5} textAnchor="end" fontSize={14} fontWeight={700} fill="currentColor">
              {row.name}
            </text>
            <line x1={NAME_W + 6} x2={NAME_W + 6} y1={cy - 11} y2={cy + 11} stroke="currentColor" strokeOpacity={0.35} />
            <g className="text-[color-mix(in_srgb,var(--s-primary)_75%,black)]">
              {Array.from({ length: row.symbols }, (_, k) => (
                <Symbol key={k} cx={NAME_W + 20 + k * GAP} cy={cy} />
              ))}
            </g>
          </g>
        );
      })}
      <g>
        <g className="text-[color-mix(in_srgb,var(--s-primary)_75%,black)]">
          <Symbol cx={NAME_W + 20} cy={keyY - 5} />
        </g>
        <text x={NAME_W + 34} y={keyY} fontSize={14} fontWeight={700} fill="currentColor">
          = {figure.perSymbol} kids
        </text>
      </g>
    </svg>
  );
}
