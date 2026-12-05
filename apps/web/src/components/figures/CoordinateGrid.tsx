import type { CoordinateGridFigure } from '@/lib/figures';

// A square of the grid is at most 22 viewBox units, smaller past 10 squares,
// so the drawing stays about 300 units wide and its numbers still render near
// 10px on a 320px screen. In the first quadrant the numbers sit outside the
// grid; with negative numbers they sit along the axes, inside it.
const TOP = 24;
const RIGHT = 26;

const signed = (v: number) => (v < 0 ? `−${-v}` : String(v));

export default function CoordinateGrid({ figure }: { figure: CoordinateGridFigure }) {
  const { x, y } = figure;
  const [x0, y0] = [x.from ?? 0, y.from ?? 0];
  const cols = (x.top - x0) / x.step;
  const rows = (y.top - y0) / y.step;
  const inside = x0 < 0 || y0 < 0;
  const S = Math.min(22, Math.floor(260 / Math.max(cols, rows)));
  const small = S < 18;
  const left = inside ? 14 : (y.label ? 22 : 0) + 26;
  const bottom = TOP + rows * S;
  const W = left + cols * S + RIGHT;
  const H = bottom + (inside ? 14 : x.label ? 40 : 22);
  const px = (v: number) => left + ((v - x0) / x.step) * S;
  const py = (v: number) => bottom - ((v - y0) / y.step) * S;
  const xs = Array.from({ length: cols + 1 }, (_, k) => x0 + k * x.step);
  const ys = Array.from({ length: rows + 1 }, (_, k) => y0 + k * y.step);
  // Past 10 squares, every other gridline is numbered.
  const numbered = (v: number, step: number) => v !== 0 && (Math.max(cols, rows) <= 10 || (v / step) % 2 === 0);
  const font = small ? 11 : 12;
  const halo = { stroke: 'white', strokeWidth: 3, paintOrder: 'stroke' as const };

  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[26rem] h-auto text-student-text">
      {xs.map((v) => (
        <line key={`x${v}`} x1={px(v)} x2={px(v)} y1={TOP} y2={bottom} stroke="currentColor" strokeOpacity={v === 0 ? 1 : 0.3} strokeWidth={v === 0 ? 2.2 : 1} />
      ))}
      {ys.map((v) => (
        <line key={`y${v}`} x1={left} x2={px(x.top)} y1={py(v)} y2={py(v)} stroke="currentColor" strokeOpacity={v === 0 ? 1 : 0.3} strokeWidth={v === 0 ? 2.2 : 1} />
      ))}
      {/* Shapes go under the axis numbers, which keep their white halo on top of them. */}
      <g className="text-[color-mix(in_srgb,var(--s-primary)_75%,black)]">
        {figure.polygon && (
          <polygon
            points={figure.points.map((p) => `${px(p.x)},${py(p.y)}`).join(' ')}
            fill="color-mix(in srgb, var(--s-primary) 20%, white)"
            fillOpacity={0.7}
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
        )}
        {figure.path && (
          <polyline points={figure.points.map((p) => `${px(p.x)},${py(p.y)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" />
        )}
        {figure.image && (
          <polygon
            points={figure.image.map((p) => `${px(p.x)},${py(p.y)}`).join(' ')}
            fill="color-mix(in srgb, var(--s-primary) 8%, white)"
            fillOpacity={0.7}
            stroke="currentColor"
            strokeWidth={2.2}
            strokeDasharray="6 4"
            strokeLinejoin="round"
          />
        )}
      </g>
      {inside ? (
        <>
          {xs.filter((v) => numbered(v, x.step)).map((v) => (
            <text key={`xn${v}`} x={px(v)} y={py(0) + 14} textAnchor="middle" fontSize={font} fontWeight={600} fill="currentColor" {...halo}>
              {signed(v)}
            </text>
          ))}
          {ys.filter((v) => numbered(v, y.step)).map((v) => (
            <text key={`yn${v}`} x={px(0) - 4} y={py(v) + 4} textAnchor="end" fontSize={font} fontWeight={600} fill="currentColor" {...halo}>
              {signed(v)}
            </text>
          ))}
          <text x={px(0) - 4} y={py(0) + 14} textAnchor="end" fontSize={font} fontWeight={600} fill="currentColor" {...halo}>
            0
          </text>
        </>
      ) : (
        <>
          {xs.map((v) => (
            <text key={`xn${v}`} x={px(v)} y={bottom + 16} textAnchor="middle" fontSize={12} fontWeight={600} fill="currentColor">
              {v}
            </text>
          ))}
          {ys.filter((v) => v > 0).map((v) => (
            <text key={`yn${v}`} x={left - 6} y={py(v) + 4} textAnchor="end" fontSize={12} fontWeight={600} fill="currentColor">
              {v}
            </text>
          ))}
        </>
      )}
      <text x={px(x.top) + 12} y={inside ? py(0) + 5 : bottom + 16} fontSize={14} fontWeight={700} fontStyle="italic" fill="currentColor">
        x
      </text>
      <text x={px(0)} y={TOP - 8} textAnchor="middle" fontSize={14} fontWeight={700} fontStyle="italic" fill="currentColor">
        y
      </text>
      {!inside && x.label && (
        <text x={left + (cols * S) / 2} y={bottom + 34} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">
          {x.label}
        </text>
      )}
      {!inside && y.label && (
        <text transform={`translate(13 ${TOP + (rows * S) / 2}) rotate(-90)`} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">
          {y.label}
        </text>
      )}
      <g className="text-[color-mix(in_srgb,var(--s-primary)_75%,black)]">
        {[...figure.points, ...(figure.image ?? [])].map((p) => (
          <g key={`${p.x},${p.y}`}>
            <circle cx={px(p.x)} cy={py(p.y)} r={small ? 4 : 5} fill="currentColor" />
            {p.name && (
              <text x={px(p.x) + (small ? 5 : 7)} y={py(p.y) - (small ? 5 : 7)} fontSize={small ? 12 : 14} fontWeight={800} fill="currentColor" stroke="white" strokeWidth={4} paintOrder="stroke">
                {p.name}
              </text>
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}
