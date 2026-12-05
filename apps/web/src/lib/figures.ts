// A picture in a question, sent as data and drawn in the browser. Positions
// are whole tick indexes, so the data says exactly what is drawn and nothing
// more. `description` is the text alternative: screen readers announce it and
// Read aloud speaks it.
export interface NumberLineFigure {
  kind: 'number-line';
  /** How many wholes the line spans, from 0. */
  wholes: number;
  /** Equal parts in each whole. */
  parts: number;
  labels: { at: number; text: string }[];
  points: { at: number; name: string }[];
  /**
   * A whole-number line when set: each mark is worth `unit`, and the labels are the values of the long marks.
   * Unset, `wholes` and `parts` are fractions of 1, as in grade 3.
   */
  unit?: number;
  description: string;
}

/** An inch ruler marked in halves or fourths, with an object laid along it. */
export interface RulerFigure {
  kind: 'ruler';
  /** Whole inches on the ruler, labelled 0 to `inches`. */
  inches: number;
  /** Marks in each inch: 2 for halves, 4 for fourths. */
  parts: number;
  /** Where the object starts and ends, in marks from 0. */
  object: { from: number; to: number };
  description: string;
}

/** A line plot: a scale from `from` to `to` in wholes, with Xs stacked over its marks, or dots with `dots` (a dot plot). */
export interface LinePlotFigure {
  kind: 'line-plot';
  from: number;
  to: number;
  /** Marks in each whole: 1, 2, 4 or 8. */
  parts: number;
  /** How many Xs over each mark, counted in marks from `from`. */
  marks: { at: number; count: number }[];
  dots?: boolean;
  description: string;
}

/** A picture graph: rows of symbols, each standing for `perSymbol`. */
export interface PictureGraphFigure {
  kind: 'picture-graph';
  perSymbol: number;
  rows: { name: string; symbols: number }[];
  description: string;
}

/** A bar graph with a scale counting by `step` from 0 to `top`. */
export interface BarGraphFigure {
  kind: 'bar-graph';
  step: number;
  top: number;
  bars: { name: string; value: number }[];
  description: string;
}

/**
 * Polygons on a dot grid. Corners are whole grid points; the browser marks equal sides and right angles from them. Several shapes are named.
 * With `together`, the shapes are parts of one bigger shape: drawn on one grid, touching where they meet, shaded in turn, without names or marks.
 */
export interface PolygonsFigure {
  kind: 'polygons';
  shapes: { name?: string; points: [number, number][] }[];
  together?: boolean;
  description: string;
}

/** Rectangles made of unit squares, split into parts (a part id per square, row by row); one part may be shaded. */
export interface PartitionFigure {
  kind: 'partition';
  shapes: { name?: string; cols: number; rows: number; parts: number[]; shaded?: number }[];
  description: string;
}

/**
 * Rays from one point, each a direction in degrees counterclockwise from
 * pointing right (0 to 180, in order), with arcs marking the angles between
 * two of them (ray indexes). An arc's label is its measure ("35°") or the
 * unknown: "?", "x", or an expression in x such as "3x + 10". With `full`,
 * the point sits in the middle and rays point anywhere from 0 to 359, in
 * order, as where two lines cross.
 */
export interface AngleFigure {
  kind: 'angle';
  rays: number[];
  full?: boolean;
  arcs: { from: number; to: number; label: string }[];
  description: string;
}

/**
 * Boxes built from unit cubes, drawn in an oblique view. They stand side by
 * side from left to right with their fronts lined up, each `length` cubes
 * long, `width` cubes from front to back and `height` cubes tall.
 */
export interface CubesFigure {
  kind: 'cubes';
  boxes: { length: number; width: number; height: number }[];
  description: string;
}

/**
 * A coordinate plane. Each axis runs from `from` (0 if left out, so the first
 * quadrant) to `top`, with a gridline every `step`; `label`, when given, says
 * what the axis measures. Points sit where gridlines cross, each named with a
 * letter or left unnamed. With `polygon`, segments join the points in order
 * and close the shape.
 */
export interface CoordinateGridFigure {
  kind: 'coordinate-grid';
  x: { from?: number; top: number; step: number; label?: string };
  y: { from?: number; top: number; step: number; label?: string };
  points: { x: number; y: number; name?: string }[];
  polygon?: boolean;
  /** Segments join the points in order without closing, as on a graph of a story. Never with `polygon`. */
  path?: boolean;
  /** A second polygon, drawn dashed: the image of the first under a transformation, or a shape to compare with it. Its corners are named with primes (P′). */
  image?: { x: number; y: number; name?: string }[];
  description: string;
}

/**
 * A histogram of whole-number data: touching bars, one for each interval of
 * `width` values starting at `from` (from to from + width − 1, then on), each
 * as tall as its count on a scale counting by `step` to `top`. `label` names
 * what the intervals measure, and `countLabel` what the bars count.
 */
export interface HistogramFigure {
  kind: 'histogram';
  from: number;
  width: number;
  counts: number[];
  step: number;
  top: number;
  label: string;
  countLabel: string;
  description: string;
}

/**
 * A box plot over a number line from `from` to `to`, numbered every `step`.
 * `values` is the five-number summary in order: minimum, lower quartile,
 * median, upper quartile and maximum, each on a numbered mark.
 */
export interface BoxPlotFigure {
  kind: 'box-plot';
  from: number;
  to: number;
  step: number;
  values: [number, number, number, number, number];
  label: string;
  description: string;
}

/**
 * Two parallel lines across the page, crossed by a third line (the
 * transversal) at `slant` degrees counterclockwise from pointing right. At
 * each crossing, `upper` or `lower`, an angle sits in one of four corners:
 * above the parallel line to the right of the transversal, above it to the
 * left, below it to the left, or below it to the right. Above right and
 * below left measure `slant`; the other two, 180 minus it. A label is the
 * measure ("65°") or the unknown: "x", or an expression in x such as "3x + 5".
 */
export interface TransversalFigure {
  kind: 'transversal';
  slant: number;
  angles: { crossing: 'upper' | 'lower'; corner: 'above-right' | 'above-left' | 'below-left' | 'below-right'; label: string }[];
  description: string;
}

/**
 * A net of a solid on a grid of unit squares: its faces, rectangles and
 * triangles with corners on whole grid points (x to the right, y down),
 * drawn touching along the edges where they fold.
 */
export interface NetFigure {
  kind: 'net';
  faces: [number, number][][];
  description: string;
}

export type Figure = NumberLineFigure | RulerFigure | LinePlotFigure | PictureGraphFigure | BarGraphFigure | PolygonsFigure | PartitionFigure | AngleFigure | CubesFigure | CoordinateGridFigure | HistogramFigure | BoxPlotFigure | TransversalFigure | NetFigure;
