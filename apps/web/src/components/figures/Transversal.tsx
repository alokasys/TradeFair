import type { TransversalFigure } from '@/lib/figures';

const W = 300;
const H = 230;
const LINE_Y = { upper: 75, lower: 165 } as const;
const BEYOND = 60;
const ARC = 24;
const LABEL_GAP = 20;

const rad = (deg: number) => (deg * Math.PI) / 180;
const CORNERS = {
  'above-right': (s: number): [number, number] => [0, s],
  'above-left': (s: number): [number, number] => [s, 180],
  'below-left': (s: number): [number, number] => [180, 180 + s],
  'below-right': (s: number): [number, number] => [180 + s, 360],
} as const;

export default function Transversal({ figure }: { figure: TransversalFigure }) {
  // The transversal climbs from the lower crossing to the upper one, centred on the page.
  const run = (LINE_Y.lower - LINE_Y.upper) / Math.tan(rad(figure.slant));
  const crossing = { upper: [W / 2 + run / 2, LINE_Y.upper], lower: [W / 2 - run / 2, LINE_Y.lower] } as const;
  const along = ([x, y]: readonly [number, number], deg: number, r: number) => [x + r * Math.cos(rad(deg)), y - r * Math.sin(rad(deg))] as const;
  const [tx1, ty1] = along(crossing.lower, figure.slant + 180, BEYOND);
  const [tx2, ty2] = along(crossing.upper, figure.slant, BEYOND);
  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[24rem] h-auto text-student-text">
      {figure.angles.map((a, i) => {
        const at = crossing[a.crossing];
        const [d1, d2] = CORNERS[a.corner](figure.slant);
        const [x1, y1] = along(at, d1, ARC);
        const [x2, y2] = along(at, d2, ARC);
        const [lx, ly] = along(at, (d1 + d2) / 2, ARC + LABEL_GAP + (a.label.length > 4 ? 14 : 0));
        return (
          <g key={i}>
            {/* Counterclockwise on screen is sweep 0 with SVG's downward y. */}
            <path
              d={`M ${x1} ${y1} A ${ARC} ${ARC} 0 0 0 ${x2} ${y2}`}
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
      {(['upper', 'lower'] as const).map((which) => {
        const y = LINE_Y[which];
        return (
          <g key={which}>
            <line x1={10} y1={y} x2={W - 10} y2={y} stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" />
            {/* The same arrow on both lines marks them as parallel. */}
            <path d={`M 34 ${y - 6} L 44 ${y} L 34 ${y + 6}`} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" />
          </g>
        );
      })}
      <line x1={tx1} y1={ty1} x2={tx2} y2={ty2} stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" />
    </svg>
  );
}
