import type { PolygonsFigure } from '@/lib/figures';

// One grid unit is U viewBox units. Several shapes sit in a 2-by-2 layout of
// CELL-unit squares, each labelled with its name.
const U = 24;
const CELL = 5;
const PAD = 14;

type Pt = [number, number];
const len2 = (a: Pt, b: Pt) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

/** Equal sides get the same number of ticks: the first length shared by two or more sides gets 1, the next 2. */
function tickCounts(points: Pt[]): number[] {
  const sides = points.map((p, i) => len2(p, points[(i + 1) % points.length]!));
  const shared = [...new Set(sides)].filter((l) => sides.filter((s) => s === l).length > 1);
  return sides.map((l) => shared.indexOf(l) + 1);
}

function rightAngles(points: Pt[]): number[] {
  return points.flatMap((p, i) => {
    const a = points[(i + points.length - 1) % points.length]!;
    const b = points[(i + 1) % points.length]!;
    return (a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1]) === 0 ? [i] : [];
  });
}

function Shape({ points, ox, oy }: { points: Pt[]; ox: number; oy: number }) {
  const P = (q: Pt) => [ox + q[0] * U, oy + q[1] * U] as const;
  const ticks = tickCounts(points);
  return (
    <g>
      <polygon points={points.map((q) => P(q).join(',')).join(' ')} fill="color-mix(in srgb, var(--s-primary) 12%, white)" stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" />
      {points.map((q, i) => {
        const n = ticks[i]!;
        if (!n) return null;
        const [x1, y1] = P(q);
        const [x2, y2] = P(points[(i + 1) % points.length]!);
        const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
        const l = Math.hypot(x2 - x1, y2 - y1);
        const [nx, ny] = [-(y2 - y1) / l, (x2 - x1) / l];
        const [tx, ty] = [(x2 - x1) / l, (y2 - y1) / l];
        return Array.from({ length: n }, (_, k) => {
          const off = (k - (n - 1) / 2) * 5;
          return <line key={`${i}-${k}`} x1={mx + tx * off - nx * 6} y1={my + ty * off - ny * 6} x2={mx + tx * off + nx * 6} y2={my + ty * off + ny * 6} stroke="currentColor" strokeWidth={2} />;
        });
      })}
      {rightAngles(points).map((i) => {
        const p = points[i]!;
        const a = points[(i + points.length - 1) % points.length]!;
        const b = points[(i + 1) % points.length]!;
        const unit = (q: Pt) => {
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          return [(q[0] - p[0]) / l, (q[1] - p[1]) / l] as const;
        };
        const [ax, ay] = unit(a);
        const [bx, by] = unit(b);
        const [px, py] = P(p);
        const s = 9;
        return (
          <polyline
            key={`r${i}`}
            points={`${px + ax * s},${py + ay * s} ${px + (ax + bx) * s},${py + (ay + by) * s} ${px + bx * s},${py + by * s}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
          />
        );
      })}
    </g>
  );
}

// Parts of one bigger shape, drawn on one grid so they touch where they meet,
// shaded in turn so the lines between them show. No names or marks: the
// question is what they make together, or how many of them there are.
const T = 36;
function Together({ figure }: { figure: PolygonsFigure }) {
  const pts = figure.shapes.flatMap((s) => s.points);
  const W = Math.max(...pts.map((p) => p[0])) * T + PAD * 2;
  const H = Math.max(...pts.map((p) => p[1])) * T + PAD * 2;
  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[16rem] h-auto text-student-text">
      {figure.shapes.map((s, i) => (
        <polygon
          key={i}
          points={s.points.map(([x, y]) => `${PAD + x * T},${PAD + y * T}`).join(' ')}
          fill={`color-mix(in srgb, var(--s-primary) ${i % 2 ? 32 : 12}%, white)`}
          stroke="currentColor"
          strokeWidth={3}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

export default function Polygons({ figure }: { figure: PolygonsFigure }) {
  if (figure.together) return <Together figure={figure} />;
  const many = figure.shapes.length > 1;
  // A single shape sits centred on a fixed 4-by-4 grid, so a small one isn't
  // blown up to fill the card (its lines and marks would be huge).
  const gw = many ? CELL * 2 : CELL - 1;
  const gh = many ? CELL * 2 : CELL - 1;
  const W = gw * U + PAD * 2;
  const H = gh * U + PAD * 2 + (many ? 20 : 0);
  const dots = Array.from({ length: (gw + 1) * (gh + 1) }, (_, i) => [i % (gw + 1), Math.floor(i / (gw + 1))] as const);
  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[22rem] h-auto text-student-text">
      {dots.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={PAD + x * U} cy={PAD + y * U} r={1.8} fill="currentColor" fillOpacity={0.3} />
      ))}
      {figure.shapes.map((s, i) => {
        const cx = many ? (i % 2) * CELL : 0;
        const cy = many ? Math.floor(i / 2) * CELL : 0;
        const w = Math.max(...s.points.map((p) => p[0]));
        const h = Math.max(...s.points.map((p) => p[1]));
        // Centred in its cell, on whole grid points.
        const dx = cx + Math.floor((CELL - 1 - w) / 2);
        const dy = cy + Math.floor((CELL - 1 - h) / 2);
        return (
          <g key={i}>
            <Shape points={s.points as Pt[]} ox={PAD + dx * U} oy={PAD + dy * U} />
            {s.name && (
              <text x={PAD + (cx + (CELL - 1) / 2) * U} y={PAD + (cy + CELL) * U - 2} textAnchor="middle" fontSize={17} fontWeight={800} fill="currentColor">
                {s.name}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
