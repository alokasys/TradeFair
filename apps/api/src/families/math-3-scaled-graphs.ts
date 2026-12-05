/**
 * math-3-scaled-graphs: CCSS 3.MD.B.3, built to the item spec in
 * content/specs/math/3/MD.md. Picture graphs with a key (each symbol stands
 * for 2, 5 or 10) and bar graphs with an axis counting by 2, 5 or 10, sent as
 * figures. Their descriptions say what is drawn (4 symbols; a bar ending
 * halfway between the 10 and 20 lines), never the values, so the scale stays
 * the student's to apply.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { BarGraphFigure, PictureGraphFigure } from './figures.js';
import type { Rng } from './rng.js';

const B3 = 'CCSS.MATH.CONTENT.3.MD.B.3';

const common = {
  version: 1,
  skillId: 'math-3-scaled-graphs',
  subject: 'math' as const,
  gradeLevel: '3',
  standards: [B3],
};

// "Which fruits kids like best": the plainest wording that keeps every prompt
// within the grade-3 reading level ("students' favorite fruits" read at 6.8).
const SURVEYS = [
  { title: 'pets', names: ['Dogs', 'Cats', 'Fish', 'Birds', 'Rabbits'] },
  { title: 'fruits', names: ['Apples', 'Bananas', 'Grapes', 'Pears', 'Oranges'] },
  { title: 'sports', names: ['Soccer', 'Swimming', 'Biking', 'Running', 'Tennis'] },
  { title: 'colors', names: ['Red', 'Blue', 'Green', 'Purple', 'Yellow'] },
  { title: 'seasons', names: ['Spring', 'Summer', 'Fall', 'Winter'] },
] as const;

type Graph = { kind: 'picture'; figure: PictureGraphFigure } | { kind: 'bar'; figure: BarGraphFigure };

interface Data {
  graph: Graph;
  scale: number;
  names: string[];
  values: number[];
  /** What a student counts on the graph: symbols, or grid steps (with .5 for halfway). */
  steps: number[];
  /** What was voted on: "fruits". */
  topic: string;
}

/** Four categories with different values, drawn as a picture graph or a bar graph. */
function makeData(r: Rng): Data {
  const survey = r.pick(SURVEYS);
  const names = r.shuffle(survey.names).slice(0, 4);
  const scale = r.pick([2, 5, 10]);
  const picture = r.int(0, 1) === 0;
  // Halfway between grid lines only where half a step is a whole number,
  // and never on a picture graph (no half symbols, as the spec says).
  const halves = !picture && scale !== 5;
  let steps: number[];
  do {
    steps = names.map(() => r.int(1, 8) + (halves && r.int(0, 2) === 0 ? 0.5 : 0));
  } while (new Set(steps).size < steps.length);
  const values = steps.map((s) => s * scale);
  const topic = survey.title;
  const title = `the ${topic} kids like best`;
  if (picture) {
    return {
      graph: {
        kind: 'picture',
        figure: {
          kind: 'picture-graph',
          perSymbol: scale,
          rows: names.map((name, i) => ({ name, symbols: steps[i]! })),
          description: `A picture graph of ${title}. Each symbol stands for ${scale} kids. ${names.map((n, i) => `${n}: ${steps[i]} ${steps[i] === 1 ? 'symbol' : 'symbols'}.`).join(' ')}`,
        },
      },
      scale,
      names,
      values,
      steps,
      topic,
    };
  }
  const top = Math.ceil(Math.max(...values) / scale) * scale + scale;
  const where = (v: number) =>
    v % scale === 0 ? `ends at the ${v} line` : `ends halfway between the ${v - scale / 2} and ${v + scale / 2} lines`;
  return {
    graph: {
      kind: 'bar',
      figure: {
        kind: 'bar-graph',
        step: scale,
        top,
        bars: names.map((name, i) => ({ name, value: values[i]! })),
        description: `A bar graph of ${title}. The scale counts by ${scale}s from 0 to ${top}. ${names.map((n, i) => `The ${n} bar ${where(values[i]!)}.`).join(' ')}`,
      },
    },
    scale,
    names,
    values,
    steps,
    topic,
  };
}

const intro = (d: Data) => `The graph shows which ${d.topic} kids like best.`;
const howToRead = (d: Data, i: number) =>
  d.graph.kind === 'picture'
    ? `${d.names[i]} has ${d.steps[i]} ${d.steps[i] === 1 ? 'symbol' : 'symbols'}, and each stands for ${d.scale}, so ${d.steps[i]} × ${d.scale} = ${d.values[i]}`
    : `the ${d.names[i]} bar ${d.values[i]! % d.scale === 0 ? `ends at ${d.values[i]}` : `ends halfway between ${d.values[i]! - d.scale / 2} and ${d.values[i]! + d.scale / 2}, which is ${d.values[i]}`}`;
const HINT_SCALE = (d: Data) => (d.graph.kind === 'picture' ? 'How many kids does one symbol stand for?' : 'What does the scale count by? Where does each bar end?');
const capitalized = (s: string) => s[0]!.toUpperCase() + s.slice(1);

export const graphFamilies: ItemFamily[] = [
  {
    ...common,
    id: 'math-3-scaled-graphs.read-value',
    dok: 1,
    difficultyTier: 'easy',
    tags: ['data', 'graphs'],
    generate(r): FamilyItem {
      for (;;) {
        const d = makeData(r);
        const i = r.int(0, 3);
        const v = d.values[i]!;
        // Counting symbols or grid steps as 1 each and, for a bar ending
        // halfway, reading it at the line below or above; then one step off.
        const halfway = v % d.scale !== 0;
        const first = [Math.floor(d.steps[i]!), ...(halfway ? [r.pick([v - d.scale / 2, v + d.scale / 2])] : [])];
        const rest = r.shuffle([v + d.scale, v - d.scale, v + 2 * d.scale]);
        const wrong = [...new Set([...first, ...rest])].filter((w) => w > 0 && w <= 100 && w !== v);
        if (wrong.length < 3) continue;
        const picked = wrong.slice(0, 3);
        return {
          type: 'multiple_choice',
          prompt: `${intro(d)} How many kids chose ${d.names[i]}?`,
          figure: d.graph.figure,
          correct: String(v),
          wrong: picked.map(String) as [string, string, string],
          explanation: `${capitalized(howToRead(d, i))}. ${d.values[i]} kids chose ${d.names[i]}.`,
          hint: HINT_SCALE(d),
        };
      }
    },
  },
  {
    ...common,
    id: 'math-3-scaled-graphs.compare',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['data', 'graphs', 'compare'],
    generate(r): FamilyItem {
      const d = makeData(r);
      const [i, j] = r.shuffle([0, 1, 2, 3]).slice(0, 2).sort((a, b) => d.values[b]! - d.values[a]!) as [number, number];
      const diff = d.values[i]! - d.values[j]!;
      const fewer = r.int(0, 1) === 0;
      return {
        type: 'fill_blank',
        prompt: fewer
          ? `${intro(d)} How many fewer kids chose ${d.names[j]} than ${d.names[i]}?`
          : `${intro(d)} How many more kids chose ${d.names[i]} than ${d.names[j]}?`,
        figure: d.graph.figure,
        answer: diff,
        explanation: `${capitalized(howToRead(d, i))}. And ${howToRead(d, j)}. ${d.values[i]} − ${d.values[j]} = ${diff}.`,
        hint: `${HINT_SCALE(d)} Then subtract.`,
      };
    },
  },
  {
    ...common,
    id: 'math-3-scaled-graphs.two-step',
    dok: 2,
    difficultyTier: 'hard',
    tags: ['data', 'graphs', 'compare', 'two-step'],
    generate(r): FamilyItem {
      for (;;) {
        const d = makeData(r);
        const [a, b, c] = r.shuffle([0, 1, 2, 3]).slice(0, 3) as [number, number, number];
        const together = d.values[b]! + d.values[c]!;
        const diff = d.values[a]! - together;
        if (diff <= 0) {
          // The other way round: the two together have more than the one.
          const more = together - d.values[a]!;
          if (more <= 0) continue;
          return {
            type: 'fill_blank',
            prompt: `${intro(d)} How many more kids chose ${d.names[b]} or ${d.names[c]} than chose ${d.names[a]}?`,
            figure: d.graph.figure,
            answer: more,
            explanation: `${d.names[b]} and ${d.names[c]} together: ${d.values[b]} + ${d.values[c]} = ${together}. ${d.names[a]}: ${d.values[a]}. ${together} − ${d.values[a]} = ${more}.`,
            hint: `${HINT_SCALE(d)} Add the two first, then subtract.`,
          };
        }
        return {
          type: 'fill_blank',
          prompt: `${intro(d)} How many more kids chose ${d.names[a]} than ${d.names[b]} and ${d.names[c]} together?`,
          figure: d.graph.figure,
          answer: diff,
          explanation: `${d.names[b]} and ${d.names[c]} together: ${d.values[b]} + ${d.values[c]} = ${together}. ${d.names[a]}: ${d.values[a]}. ${d.values[a]} − ${together} = ${diff}.`,
          hint: `${HINT_SCALE(d)} Add the two first, then subtract.`,
        };
      }
    },
  },
];
