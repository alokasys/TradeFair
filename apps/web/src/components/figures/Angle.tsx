import type { AngleFigure } from '@/lib/figures';

const W = 280;
const HALF_H = 170;
const FULL_H = 260;
const HALF_RAY = 125;
const FULL_RAY = 115;
// Arcs between neighbouring rays sit close to the vertex; an arc across
// several rays (the whole angle) sits further out, so both can be read.
const PART_ARC = 42;
const WHOLE_ARC = 96;
const LABEL_GAP = 18;

const rad = (deg: number) => (deg * Math.PI) / 180;

export default function Angle({ figure }: { figure: AngleFigure }) {
  // Up to a right angle, the vertex sits bottom left; wider, bottom centre;
  // all the way round, in the middle.
  const H = figure.full ? FULL_H : HALF_H;
  const RAY = figure.full ? FULL_RAY : HALF_RAY;
  const wide = Math.max(...figure.rays) > 90;
  const [cx, cy] = figure.full ? [W / 2, H / 2] : wide ? [W / 2, H - 18] : [36, H - 18];
  const at = (deg: number, r: number) => [cx + r * Math.cos(rad(deg)), cy - r * Math.sin(rad(deg))] as const;
  // A part's label sits in its middle. The whole's sits over its widest part:
  // its own middle can fall right on a ray inside it (45° and 45°).
  const labelAt = (from: number, to: number) => {
    let widest = from;
    for (let i = from; i < to; i++) if (figure.rays[i + 1]! - figure.rays[i]! > figure.rays[widest + 1]! - figure.rays[widest]!) widest = i;
    return (figure.rays[widest]! + figure.rays[widest + 1]!) / 2;
  };
  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[24rem] h-auto text-student-text">
      {figure.arcs.map((a, i) => {
        const [d1, d2] = [figure.rays[a.from]!, figure.rays[a.to]!];
        const r = a.to - a.from > 1 ? WHOLE_ARC : PART_ARC;
        const [x1, y1] = at(d1, r);
        const [x2, y2] = at(d2, r);
        // A long label ("3x + 10") sits further out, where its angle is wide enough to hold it.
        const [lx, ly] = at(labelAt(a.from, a.to), r + LABEL_GAP + (a.label.length > 4 ? 16 : 0));
        return (
          <g key={i}>
            {/* Counterclockwise on screen is sweep 0 with SVG's downward y. */}
            <path
              d={`M ${x1} ${y1} A ${r} ${r} 0 0 0 ${x2} ${y2}`}
              fill="none"
              className="text-[color-mix(in_srgb,var(--s-primary)_75%,black)]"
              stroke="currentColor"
              strokeWidth={2.2}
            />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={15}
              fontWeight={800}
              fontStyle={a.label.includes('x') ? 'italic' : 'normal'}
              fill="currentColor"
              stroke="white"
              strokeWidth={4}
              paintOrder="stroke"
            >
              {a.label}
            </text>
          </g>
        );
      })}
      {figure.rays.map((deg, i) => {
        const [x, y] = at(deg, RAY);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" />;
      })}
      <circle cx={cx} cy={cy} r={3.5} fill="currentColor" />
    </svg>
  );
}
