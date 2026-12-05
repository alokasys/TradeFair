/**
 * math-3-measure-line-plots: CCSS 3.MD.B.4, built to the item spec in
 * content/specs/math/3/MD.md. A ruler marked in halves or fourths of an inch,
 * and a line plot in halves or fourths, both sent as figures and drawn by the
 * browser. Wrong options come from the misconceptions the spec lists.
 */
import type { FamilyItem, ItemFamily } from './families.js';
import type { LinePlotFigure, RulerFigure } from './figures.js';

const B4 = 'CCSS.MATH.CONTENT.3.MD.B.4';

const common = {
  version: 1,
  skillId: 'math-3-measure-line-plots',
  subject: 'math' as const,
  gradeLevel: '3',
  standards: [B4],
};

const RULER_INCHES = 6;
const MEASURED = ['pencil', 'crayon', 'ribbon', 'leaf', 'feather', 'twig', 'marker', 'piece of string'];
const PLOTTED = ['leaves', 'pencils', 'ribbons', 'seashells', 'twigs', 'feathers'];

/** `units` parts of an inch as a ruler shows it: "4 3/4", "2 1/2", "3/4", "5". Fourths that make a half read as 1/2, as the browser labels them. */
export function mixed(units: number, parts: number): string {
  const whole = Math.floor(units / parts);
  const rest = units % parts;
  if (rest === 0) return String(whole);
  const frac = parts === 4 && rest === 2 ? '1/2' : `${rest}/${parts}`;
  return whole === 0 ? frac : `${whole} ${frac}`;
}

const inches = (units: number, parts: number) => `${mixed(units, parts)} ${units <= parts ? 'inch' : 'inches'}`;
const many = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const partName = (parts: number) => (parts === 4 ? 'fourths' : parts === 2 ? 'halves' : 'whole numbers');

export const measureFamilies: ItemFamily[] = [
  {
    ...common,
    id: 'math-3-measure-line-plots.read-ruler',
    dok: 1,
    difficultyTier: 'medium',
    tags: ['measurement', 'length', 'fractions'],
    generate(r): FamilyItem {
      const parts = r.pick([2, 4]);
      // At least 2 whole inches, so "starts at 1" and "only the part past
      // the last inch" never give the same wrong answer.
      const whole = r.int(2, RULER_INCHES - 1);
      const rest = parts === 2 ? 1 : r.int(1, 3);
      const to = whole * parts + rest;
      const thing = r.pick(MEASURED);
      const figure: RulerFigure = {
        kind: 'ruler',
        inches: RULER_INCHES,
        parts,
        object: { from: 0, to },
        description: `A ruler from 0 to ${RULER_INCHES} inches, marked in ${partName(parts)} of an inch. The ${thing} starts at 0 and ends ${many(rest, 'mark')} after the ${whole}-inch mark.`,
      };
      // Reading the marks as the other size: fourths as halves, halves as fourths.
      const otherSize = parts === 4 ? whole * 4 + rest * 2 : whole * 4 + rest;
      const correct = inches(to, parts);
      const unit = parts === 4 ? '1/4' : '1/2';
      return {
        type: 'multiple_choice',
        prompt: `How long is the ${thing}?`,
        figure,
        correct,
        wrong: [inches(to - parts, parts), inches(otherSize, 4), inches(rest, parts)],
        explanation: `Each mark between two whole inches adds ${unit} inch. The ${thing} starts at 0 and ends ${many(rest, 'mark')} after ${whole} inches, so it is ${correct} long. Count from 0, not from 1.`,
        hint: 'Where does it start? How much does each mark between two whole inches add?',
      };
    },
  },
  {
    ...common,
    id: 'math-3-measure-line-plots.line-plot',
    dok: 2,
    difficultyTier: 'medium',
    tags: ['measurement', 'data', 'line-plot'],
    generate(r): FamilyItem {
      const parts = r.pick([2, 4]);
      const from = r.int(1, 4);
      const to = from + 2;
      const steps = (to - from) * parts;
      // Up to 5 Xs a mark, with at least three marks used and two different counts.
      let counts: number[];
      do {
        counts = Array.from({ length: steps + 1 }, () => (r.int(0, 2) === 0 ? 0 : r.int(1, 5)));
      } while (counts.filter((c) => c > 0).length < 3 || new Set(counts.filter((c) => c > 0)).size < 2);
      const label = (t: number) => mixed(from * parts + t, parts);
      const length = (t: number) => inches(from * parts + t, parts);
      const things = r.pick(PLOTTED);
      const used = counts.flatMap((count, at) => (count > 0 ? [{ at, count }] : []));
      const figure: LinePlotFigure = {
        kind: 'line-plot',
        from,
        to,
        parts,
        marks: used,
        description: `A line plot of the lengths of some ${things}, in inches, from ${from} to ${to}, marked in ${partName(parts)}. ${used.map((m) => `${length(m.at)}: ${many(m.count, 'X')}.`).join(' ')}`,
      };
      const intro = `The line plot shows the lengths of some ${things}, in inches.`;
      const kind = r.int(0, 3);
      const total = used.reduce((s, m) => s + m.count, 0);
      if (kind === 0) {
        const m = r.pick(used);
        return {
          type: 'fill_blank',
          prompt: `${intro} How many ${things} are ${length(m.at)} long?`,
          figure,
          answer: m.count,
          explanation: `Find ${label(m.at)} on the line plot and count the Xs above it: there ${m.count === 1 ? 'is 1' : `are ${m.count}`}.`,
          hint: `Find ${label(m.at)} on the scale, then count the Xs above it.`,
        };
      }
      if (kind === 1) {
        const [p, q] = r.shuffle(used);
        const [a, b] = p!.count >= q!.count ? [p, q] : [q, p];
        if (a!.count !== b!.count) {
          return {
            type: 'fill_blank',
            prompt: `${intro} How many more ${things} are ${length(a!.at)} long than ${length(b!.at)} long?`,
            figure,
            answer: a!.count - b!.count,
            explanation: `There are ${a!.count} Xs above ${label(a!.at)} and ${b!.count} above ${label(b!.at)}. ${a!.count} − ${b!.count} = ${a!.count - b!.count}.`,
            hint: 'Count the Xs above each length, then subtract.',
          };
        }
      }
      const longer = used.filter((m) => m.at > parts);
      if (kind === 2 && longer.length > 0) {
        const sum = longer.reduce((s, m) => s + m.count, 0);
        const terms = longer.map((m) => m.count);
        return {
          type: 'fill_blank',
          prompt: `${intro} How many ${things} are longer than ${from + 1} inches?`,
          figure,
          answer: sum,
          explanation: `Count the Xs to the right of ${from + 1}: ${terms.length > 1 ? `${terms.join(' + ')} = ${sum}` : `there ${sum === 1 ? 'is 1' : `are ${sum}`}`}.`,
          hint: `Only count the Xs to the right of ${from + 1}.`,
        };
      }
      return {
        type: 'fill_blank',
        prompt: `${intro} How many ${things} were measured in all?`,
        figure,
        answer: total,
        explanation: `Each X stands for one. Add the Xs: ${used.map((m) => m.count).join(' + ')} = ${total}.`,
        hint: 'Each X stands for one. Count them all.',
      };
    },
  },
];
