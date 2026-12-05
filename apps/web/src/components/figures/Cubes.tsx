import type { CubesFigure } from '@/lib/figures';

// A cube's edge is U viewBox units. Going one cube back moves a point up and
// to the right by (DX, DY), an oblique view showing each cube's front, top
// and right side.
const U = 26;
const DX = 13;
const DY = 9;
const PAD = 6;

// Front, top and right side of the cubes in each box, the second box darker so the two read apart.
const SHADES = [
  [24, 10, 42],
  [48, 30, 66],
];
const tint = (pct: number) => `color-mix(in srgb, var(--s-primary) ${pct}%, white)`;

export default function Cubes({ figure }: { figure: CubesFigure }) {
  const length = figure.boxes.reduce((s, b) => s + b.length, 0);
  const width = Math.max(...figure.boxes.map((b) => b.width));
  const height = Math.max(...figure.boxes.map((b) => b.height));
  const W = PAD * 2 + length * U + width * DX;
  const H = PAD * 2 + height * U + width * DY;
  // A corner x cubes along, y back and z up, on screen.
  const at = (x: number, y: number, z: number) => `${PAD + x * U + y * DX},${H - PAD - z * U - y * DY}`;
  const cubes = figure.boxes.flatMap((b, box) => {
    const x0 = figure.boxes.slice(0, box).reduce((s, c) => s + c.length, 0);
    return Array.from({ length: b.length * b.width * b.height }, (_, i) => ({
      x: x0 + (i % b.length),
      y: Math.floor(i / b.length) % b.width,
      z: Math.floor(i / (b.length * b.width)),
      box,
    }));
  });
  // Back to front, then bottom to top, then left to right: each cube is drawn over the faces it hides.
  cubes.sort((p, q) => q.y - p.y || p.z - q.z || p.x - q.x);
  return (
    <svg role="img" aria-label={figure.description} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[24rem] h-auto text-student-text">
      {cubes.map(({ x, y, z, box }) => {
        const [front, top, side] = SHADES[box % SHADES.length]!;
        return (
          <g key={`${x},${y},${z}`} stroke="currentColor" strokeWidth={1.2} strokeLinejoin="round">
            <polygon points={[at(x, y, z), at(x + 1, y, z), at(x + 1, y, z + 1), at(x, y, z + 1)].join(' ')} fill={tint(front!)} />
            <polygon points={[at(x, y, z + 1), at(x + 1, y, z + 1), at(x + 1, y + 1, z + 1), at(x, y + 1, z + 1)].join(' ')} fill={tint(top!)} />
            <polygon points={[at(x + 1, y, z), at(x + 1, y + 1, z), at(x + 1, y + 1, z + 1), at(x + 1, y, z + 1)].join(' ')} fill={tint(side!)} />
          </g>
        );
      })}
    </svg>
  );
}
