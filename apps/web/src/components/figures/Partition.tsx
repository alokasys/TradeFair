import type { PartitionFigure } from '@/lib/figures';

// One unit square is U viewBox units. Several rectangles sit side by side
// in rows of two, each labelled with its name.
const U = 22;
const GAP = 26;
const PAD = 12;

export default function Partition({ figure }: { figure: PartitionFigure }) {
  const many = figure.shapes.length > 1;
  const colW = Math.max(...figure.shapes.map((s) => s.cols)) * U;
  const rowH = Math.max(...figure.shapes.map((s) => s.rows)) * U + (many ? 24 : 0);
  const perRow = many ? 2 : 1;
  const W = PAD * 2 + perRow * colW + (perRow - 1) * GAP;
  const H = PAD * 2 + Math.ceil(figure.shapes.length / perRow) * rowH + (Math.ceil(figure.shapes.length / perRow) - 1) * GAP / 2;
  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[24rem] h-auto text-student-text">
      {figure.shapes.map((s, k) => {
        const ox = PAD + (k % perRow) * (colW + GAP);
        const oy = PAD + Math.floor(k / perRow) * (rowH + GAP / 2);
        const part = (c: number, r: number) => s.parts[r * s.cols + c];
        const cells = Array.from({ length: s.cols * s.rows }, (_, i) => [i % s.cols, Math.floor(i / s.cols)] as const);
        // A thick line wherever two neighbouring squares belong to different parts.
        const walls = cells.flatMap(([c, r]) => [
          ...(c + 1 < s.cols && part(c, r) !== part(c + 1, r) ? [[c + 1, r, c + 1, r + 1]] : []),
          ...(r + 1 < s.rows && part(c, r) !== part(c, r + 1) ? [[c, r + 1, c + 1, r + 1]] : []),
        ]);
        return (
          <g key={k}>
            {cells.map(([c, r]) => (
              <rect
                key={`${c},${r}`}
                x={ox + c * U}
                y={oy + r * U}
                width={U}
                height={U}
                fill={s.shaded !== undefined && part(c, r) === s.shaded ? 'color-mix(in srgb, var(--s-primary) 55%, white)' : 'white'}
                stroke="currentColor"
                strokeOpacity={0.25}
                strokeWidth={1}
              />
            ))}
            {walls.map(([x1, y1, x2, y2], i) => (
              <line key={i} x1={ox + x1! * U} y1={oy + y1! * U} x2={ox + x2! * U} y2={oy + y2! * U} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
            ))}
            <rect x={ox} y={oy} width={s.cols * U} height={s.rows * U} fill="none" stroke="currentColor" strokeWidth={3} />
            {s.name && (
              <text x={ox + (s.cols * U) / 2} y={oy + s.rows * U + 20} textAnchor="middle" fontSize={17} fontWeight={800} fill="currentColor">
                {s.name}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
