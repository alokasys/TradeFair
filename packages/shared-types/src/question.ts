import type { GradeLevel, ISODateString, Subject } from './common.js';

// ─────────────────────────────────────────────
// Question types
// ─────────────────────────────────────────────

export type QuestionType =
  | 'multiple_choice' // 4 options, 1 correct
  | 'multi_select' // Multiple options, 1+ correct
  | 'fill_blank' // Type or select a missing word/number
  | 'ordering' // Drag items into correct order
  | 'matching' // Match left-column items to right-column
  | 'true_false'; // Simple binary choice

export type QuestionStatus = 'draft' | 'review' | 'active' | 'archived';
export type CalibrationStatus = 'uncalibrated' | 'calibrating' | 'calibrated';

// ─────────────────────────────────────────────
// Rich content blocks (supports text + media)
// ─────────────────────────────────────────────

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

export interface ContentBlock {
  text: string;
  figure?: Figure;
  imageUrl?: string; // S3 signed URL at serving time; stored as S3 key in DB
  audioUrl?: string; // For K-1 read-aloud; stored as S3 key in DB
  mathExpression?: string; // LaTeX string rendered by KaTeX on the client
}

/**
 * A reading passage. Each of its questions carries a copy, so a passage
 * travels with the question the way a figure does, and editing it replaces
 * its questions on the next reseed. A poem's paragraphs are its stanzas, with
 * lines separated by "\n".
 */
export interface Passage {
  id: string;
  title: string;
  kind: 'literary' | 'informational' | 'poem' | 'drama';
  paragraphs: string[];
  /** Headings inside the passage, each shown before paragraph `before` (1-based). They aren't numbered. */
  headings?: Array<{ before: number; text: string }>;
  /** Shown under the title for public-domain texts, e.g. "A fable by Aesop, retold by Joseph Jacobs (1894)". */
  attribution?: string;
  /** How many active questions the passage has. */
  questionCount: number;
}

// ─────────────────────────────────────────────
// Choice types per question type
// ─────────────────────────────────────────────

export interface MultipleChoiceOption {
  id: string; // 'a' | 'b' | 'c' | 'd'
  content: ContentBlock;
  isCorrect: boolean;
}

export interface FillBlankAnswer {
  acceptedValues: string[]; // Case-insensitive matching; multiple synonyms allowed
  displayAnswer: string; // What to show in the explanation
}

export interface OrderingItem {
  id: string;
  content: ContentBlock;
  correctPosition: number; // 0-indexed
}

export interface MatchingPair {
  leftId: string;
  leftContent: ContentBlock;
  rightId: string;
  rightContent: ContentBlock;
}

// ─────────────────────────────────────────────
// Core Question document (stored in MongoDB)
// ─────────────────────────────────────────────

interface QuestionBase {
  id: string; // "q_" + 16 hex of sha256(skillId, prompt): stable across reseeds
  skillId: string;
  subject: Subject;
  gradeLevel: GradeLevel;
  questionType: QuestionType;
  prompt: ContentBlock;
  explanation: ContentBlock; // Shown after answering (correct or incorrect)
  hint?: ContentBlock; // Optional; costs XP for the student to reveal
  tags: string[]; // ['counting', 'visual', 'word-problem']
  passage?: Passage;
  /** 1-based position among the passage's active questions; a session serves them in this order. */
  passageOrder?: number;
  status: QuestionStatus;
  calibrationStatus: CalibrationStatus;
  /** IRT 3-Parameter Logistic model parameters */
  irt: {
    a: number; // Discrimination (default 1.0)
    b: number; // Difficulty — logit scale (default 0.0 = average)
    c: number; // Guessing factor (default 1/numChoices)
  };
  difficultyTier: 'easy' | 'medium' | 'hard'; // Human-assigned; used before calibration
  responseCount: number; // Total responses across all students
  createdAt: ISODateString;
  updatedAt: ISODateString;
  createdBy: string; // User ID of curriculum author
}

export interface MultipleChoiceQuestion extends QuestionBase {
  questionType: 'multiple_choice' | 'true_false';
  options: MultipleChoiceOption[];
}

export interface MultiSelectQuestion extends QuestionBase {
  questionType: 'multi_select';
  options: MultipleChoiceOption[];
  minCorrect: number;
}

export interface FillBlankQuestion extends QuestionBase {
  questionType: 'fill_blank';
  answer: FillBlankAnswer;
}

export interface OrderingQuestion extends QuestionBase {
  questionType: 'ordering';
  items: OrderingItem[];
}

export interface MatchingQuestion extends QuestionBase {
  questionType: 'matching';
  pairs: MatchingPair[];
}

export type Question =
  | MultipleChoiceQuestion
  | MultiSelectQuestion
  | FillBlankQuestion
  | OrderingQuestion
  | MatchingQuestion;

/** A choice as the client sees it: an id that is opaque and per-session. */
export interface ChoiceDTO {
  id: string;
  content: ContentBlock;
}

/**
 * The question payload sent to the client.
 * NEVER includes isCorrect fields — that would expose answers. Choice ids
 * are per-session and choices arrive shuffled, so neither reveals the answer.
 * No explanation either: it often states the answer, and comes back with
 * the graded answer instead. Matching answers are
 * `${leftItems id}:${rightItems id}` strings.
 */
export type QuestionDTO = Omit<MultipleChoiceQuestion, 'options' | 'explanation'> & {
  options: ChoiceDTO[];
} | Omit<MultiSelectQuestion, 'options' | 'explanation' | 'minCorrect'> & {
  options: ChoiceDTO[];
} | Omit<FillBlankQuestion, 'answer' | 'explanation'> | Omit<OrderingQuestion, 'items' | 'explanation'> & {
  items: ChoiceDTO[];
} | Omit<MatchingQuestion, 'pairs' | 'explanation'> & {
  leftItems: ChoiceDTO[];
  rightItems: ChoiceDTO[];
};
