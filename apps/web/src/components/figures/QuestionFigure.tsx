import type { Figure } from '@/lib/figures';
import Angle from './Angle';
import BarGraph from './BarGraph';
import BoxPlot from './BoxPlot';
import CoordinateGrid from './CoordinateGrid';
import Cubes from './Cubes';
import Histogram from './Histogram';
import LinePlot from './LinePlot';
import Net from './Net';
import NumberLine from './NumberLine';
import Partition from './Partition';
import PictureGraph from './PictureGraph';
import Polygons from './Polygons';
import Ruler from './Ruler';
import Transversal from './Transversal';

export default function QuestionFigure({ figure }: { figure: Figure }) {
  if (figure.kind === 'ruler') return <Ruler figure={figure} />;
  if (figure.kind === 'line-plot') return <LinePlot figure={figure} />;
  if (figure.kind === 'picture-graph') return <PictureGraph figure={figure} />;
  if (figure.kind === 'bar-graph') return <BarGraph figure={figure} />;
  if (figure.kind === 'polygons') return <Polygons figure={figure} />;
  if (figure.kind === 'partition') return <Partition figure={figure} />;
  if (figure.kind === 'angle') return <Angle figure={figure} />;
  if (figure.kind === 'cubes') return <Cubes figure={figure} />;
  if (figure.kind === 'coordinate-grid') return <CoordinateGrid figure={figure} />;
  if (figure.kind === 'histogram') return <Histogram figure={figure} />;
  if (figure.kind === 'box-plot') return <BoxPlot figure={figure} />;
  if (figure.kind === 'transversal') return <Transversal figure={figure} />;
  if (figure.kind === 'net') return <Net figure={figure} />;
  return <NumberLine figure={figure} />;
}
