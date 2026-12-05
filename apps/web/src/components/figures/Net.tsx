import type { NetFigure } from '@/lib/figures';

// The faces sit on a light grid of unit squares, so their sizes can be
// counted, and are shaded in turn so the fold lines between them show.
const PAD = 8;

export default function Net({ figure }: { figure: NetFigure }) {
  const pts = figure.faces.flat();
  const cols = Math.max(...pts.map((p) => p[0]));
  const rows = Math.max(...pts.map((p) => p[1]));
  const S = Math.min(28, Math.floor(280 / Math.max(cols, rows)));
  const W = cols * S + PAD * 2;
  const H = rows * S + PAD * 2;
  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[24rem] h-auto text-student-text">
      {Array.from({ length: cols + 1 }, (_, i) => (
        <line key={`x${i}`} x1={PAD + i * S} x2={PAD + i * S} y1={PAD} y2={H - PAD} stroke="currentColor" strokeOpacity={0.2} />
      ))}
      {Array.from({ length: rows + 1 }, (_, i) => (
        <line key={`y${i}`} x1={PAD} x2={W - PAD} y1={PAD + i * S} y2={PAD + i * S} stroke="currentColor" strokeOpacity={0.2} />
      ))}
      <g className="text-[color-mix(in_srgb,var(--s-primary)_75%,black)]">
        {figure.faces.map((f, i) => (
          <polygon
            key={i}
            points={f.map(([x, y]) => `${PAD + x * S},${PAD + y * S}`).join(' ')}
            fill={`color-mix(in srgb, var(--s-primary) ${i % 2 ? 30 : 12}%, white)`}
            fillOpacity={0.85}
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
        ))}
      </g>
    </svg>
  );
}
