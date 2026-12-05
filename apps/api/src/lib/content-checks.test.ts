import { describe, expect, it } from 'vitest';
import { answerCues, correctAnswers, equalValueWrongChoices, explanationMismatches, hintGivesAnswer, itemShapeProblems, parseAnswer, parseNumber, recompute, sameNumber, sentenceCount } from './content-checks.js';

describe('parseNumber', () => {
  it.each([
    ['17', 17],
    ['−17', -17],
    ['(-3)', -3],
    ['1,234', 1234],
    ['12,345,678', 12345678],
    ['0.25', 0.25],
    ['3/4', 0.75],
    ['-1/2', -0.5],
    ['1 1/2', 1.5],
    ['−2 1/4', -2.25],
  ])('%s → %s', (raw, value) => expect(parseNumber(raw)).toBeCloseTo(value, 12));

  it.each(['2 R 1', 'seven', '', '1/2/3', '(3,4)', '1,23', '1,2,3', '3) + (4', '((3))', '1.5/2'])(
    '%s is not a number',
    (raw) => expect(parseNumber(raw)).toBeNaN()
  );
});

describe('parseAnswer', () => {
  it('reads a number with a unit after it', () => {
    expect(parseAnswer('13 cm')).toBe(13);
    expect(parseAnswer('113.04 units')).toBeCloseTo(113.04, 12);
  });

  it('leaves remainder notation unparsed instead of reading it as the quotient', () => {
    expect(parseAnswer('2 R 1')).toBeNaN();
  });
});

describe('recompute', () => {
  it.each([
    ['7 - 1 = ?', 6],
    ['7-1=?', 6],
    ['-20 − (3) = ?', -23],
    ['-4 - (-6) = ?', 2],
    ['−10 + (−7) = ?', -17],
    ['1,234 + 5,678 = ?', 6912],
    ['1/16 + 1/16 = ?', 0.125],
    ['3/4 × 2/3 = ?', 0.5],
    ['1 1/2 ÷ 3/4 = ?', 2],
    ['656 ÷ 4 = ?', 164],
    ['12 / 4 = ?', 3],
    ['6 x 7 = ?', 42],
  ])('%s = %s', (prompt, value) => expect(recompute(prompt)).toBeCloseTo(value, 12));

  it('treats an unspaced slash as a fraction bar, not division', () => {
    expect(recompute('12/4 = ?')).toBeNull();
  });

  it.each(['5 ÷ 0 = ?', '3/0 + 1 = ?', '1 ÷ 0/2 = ?'])('reports %s as dividing by zero (NaN)', (prompt) =>
    expect(recompute(prompt)).toBeNaN()
  );

  it.each(['3 tens and 4 ones = ?', 'Which is correct: 2 + 6 ÷ 2 = ?', 'What is 5 + 3?', '1,2,3 + 1 = ?', '3) + (4 = ?'])(
    '%s is not an "A op B = ?" prompt',
    (prompt) => expect(recompute(prompt)).toBeNull()
  );

  it('compares a fraction answer by value, not by its written form', () => {
    expect(sameNumber(parseNumber('2/16'), recompute('1/16 + 1/16 = ?')!)).toBe(true);
    expect(sameNumber(parseNumber('2/32'), recompute('1/16 + 1/16 = ?')!)).toBe(false);
  });

  it('keeps an absolute tolerance, so large integers off by one still differ', () => {
    expect(sameNumber(1_000_000_001, 1_000_000_000)).toBe(false);
  });
});

describe('correctAnswers', () => {
  it('returns every correct option for choice types, and every accepted value for fill_blank', () => {
    const opt = (text: unknown, isCorrect: boolean) => ({ isCorrect, content: { text } });
    expect(correctAnswers({ questionType: 'multiple_choice', options: [opt('3', false), opt('4', true)] })).toEqual(['4']);
    expect(correctAnswers({ questionType: 'multi_select', options: [opt('3/4', true), opt('6/8', true), opt('1', false)] })).toEqual(['3/4', '6/8']);
    expect(correctAnswers({ questionType: 'fill_blank', answer: { acceptedValues: ['17', 'seventeen'] } })).toEqual(['17', 'seventeen']);
    expect(correctAnswers({ questionType: 'ordering' })).toEqual([]);
  });

  it('skips malformed option text instead of passing it on', () => {
    expect(correctAnswers({ questionType: 'multiple_choice', options: [{ isCorrect: true, content: {} }] })).toEqual([]);
  });
});

describe('explanationMismatches', () => {
  it('flags the v1.37.4 grade-7 bug: "subtracting a negative" on a positive subtrahend', () => {
    expect(
      explanationMismatches('-20 − (3) = ?', '-20 − (3) = -20 + -3 = -23. Subtracting a negative is the same as adding its positive value.')
    ).toHaveLength(1);
  });

  it.each([
    ['-20 + (3) = ?', '-20 + 3 = -17. Adding a negative is the same as subtracting its positive value.'],
    ['5 − (−3) = ?', '5 − (−3) = 8. Subtracting a positive number moves left on the number line.'],
    ['5 + (−3) = ?', '5 + (−3) = 2. Adding a positive number moves right on the number line.'],
  ])('flags a sign rule that does not fit: %s', (prompt, explanation) =>
    expect(explanationMismatches(prompt, explanation)).toHaveLength(1)
  );

  it.each([
    ['-4 - (-6) = ?', 'Subtracting a negative is the same as adding: -4 + 6 = 2.'],
    ['-20 + (-3) = ?', '-20 + (-3) = -20 − 3 = -23. Adding a negative is the same as subtracting its positive value.'],
    ['-20 − (3) = ?', '-20 − 3 = -23. Subtracting a positive number moves left on the number line, by 3.'],
    ['5 − 3 = ?', '5 − 3 = 2. Subtracting a positive is the same as adding a negative.'],
    ['656 ÷ 4 = ?', '656 ÷ 4 = 164, since 4 × 164 = 656.'],
    ['12 − 5 = ?', '12 − 5 = 7 because 7 + 5 = 12.'],
    ['-10 − (7) = ?', '-10 − (7) = -10 + -7 = -17.'],
    ['34 + 25 = ?', '34 + 25: add the tens (30 + 20 = 50) then the ones (4 + 5 = 9). 50 + 9 = 59.'],
    ['6 × 70 = ?', '6 × 70 = 6 × 7 tens = 42 tens = 420.'],
    ['2 1/2 ÷ 1/2 = ?', '2 1/2 = 5/2. 5/2 ÷ 1/2 = 5/2 × 2/1 = 5.'],
  ])('accepts an explanation that fits: %s', (prompt, explanation) =>
    expect(explanationMismatches(prompt, explanation)).toEqual([])
  );

  it('flags an explanation whose stated result is wrong', () => {
    expect(explanationMismatches('656 ÷ 4 = ?', '656 ÷ 4 = 163, since 4 × 163 = 652.')).toHaveLength(1);
  });

  it('leaves non-arithmetic items alone, whatever their wording', () => {
    expect(explanationMismatches('Which word has a prefix?', 'Adding a negative prefix like un- reverses the meaning.')).toEqual([]);
    expect(explanationMismatches('What does an electron carry?', 'Adding a negatively charged electron makes an ion.')).toEqual([]);
  });
});

describe('itemShapeProblems', () => {
  const mcq = (extra: Record<string, unknown> = {}) => ({
    questionType: 'multiple_choice',
    options: ['a', 'b', 'c', 'd'].map((id, i) => ({ id, content: { text: String(i) }, isCorrect: i === 0 })),
    irt: { a: 1, b: 0, c: 0.25 },
    ...extra,
  });

  it('accepts a well-formed item', () => expect(itemShapeProblems(mcq())).toEqual([]));

  it.each([
    ['a leftover answer key', mcq({ answer: { acceptedValues: ['0'], displayAnswer: '0' } }), /has `answer`/],
    ['missing options', { questionType: 'multiple_choice', irt: { a: 1, b: 0, c: 0.25 } }, /needs `options`/],
    ['a repeated option id', mcq({ options: [{ id: 'a' }, { id: 'a' }] }), /option ids repeat/],
    ['a colon in a pair id', { questionType: 'matching', pairs: [{ leftId: 'l:0', rightId: 'r0' }], irt: { a: 1, b: 0, c: 0 } }, /pair left ids must be/],
    ['the wrong guessing parameter for true/false', { questionType: 'true_false', options: [{ id: 'a' }, { id: 'b' }], irt: { a: 1, b: 0, c: 0.25 } }, /irt.c is 0.25; true_false uses 0.5/],
    [
      'a gloss without its variants',
      { questionType: 'fill_blank', answer: { acceptedValues: ['mechanical (motion) energy', 'kinetic energy'] }, irt: { a: 1, b: 0, c: 0 } },
      /needs its variant "mechanical energy"/,
    ],
  ])('flags %s', (_label, q, message) => {
    expect(itemShapeProblems(q as Parameters<typeof itemShapeProblems>[0]).join(' ')).toMatch(message);
  });

  it('accepts a gloss listed with both of its variants', () => {
    const q = { questionType: 'fill_blank', answer: { acceptedValues: ['mechanical (motion) energy', 'mechanical energy', 'motion energy'] }, irt: { a: 1, b: 0, c: 0 } };
    expect(itemShapeProblems(q)).toEqual([]);
  });
});

describe('equalValueWrongChoices', () => {
  const mcq = (prompt: string, right: string, wrongs: string[]) => ({
    prompt: { text: prompt },
    options: [right, ...wrongs].map((text, i) => ({ content: { text }, isCorrect: i === 0 })),
  });

  it.each([
    ['an unsimplified fraction', mcq('1/2 × 2/5 = ?', '1/5', ['2/10', '3/7', '2/5']), ['2/10']],
    ['a trailing zero', mcq('Write 13/100 as a decimal.', '0.13', ['13.0', '0.130', '0.013']), ['0.130']],
    ['a zero numerator', mcq('What is the slope?', '0', ['0/2', '1', '-1']), ['0/2']],
    ['a mixed number', mcq('7/2 = ?', '3 1/2', ['3.5', '4', '2 1/2']), ['3.5']],
  ])('flags %s', (_label, q, flagged) => expect(equalValueWrongChoices(q)).toEqual(flagged));

  it('allows another form when the prompt asks for simplest form', () => {
    expect(equalValueWrongChoices(mcq('Simplify 8/12 to its simplest form.', '2/3', ['4/6', '6/9', '3/4']))).toEqual([]);
  });

  it('ignores choices that are not numbers', () => {
    expect(equalValueWrongChoices(mcq('Which is greater: 1/2 or 2/4?', 'They are equal', ['1/2', '2/4', 'Cannot tell']))).toEqual([]);
  });
});

describe('answerCues', () => {
  const mcq = (options: string[], correct: number, explanation = 'Because the sun gives plants energy.') => ({
    questionType: 'multiple_choice',
    options: options.map((text, i) => ({ content: { text }, isCorrect: i === correct })),
    explanation: { text: explanation },
  });

  it('finds nothing in a balanced item', () => expect(answerCues(mcq(['Sunlight', 'Sand', 'Rocks', 'Plastic'], 0))).toEqual([]));

  it('flags a correct option at least 25% and 8 characters longer than every other, and not just below either line', () => {
    const others = ['x'.repeat(32), 'y'.repeat(32), 'z'.repeat(32)];
    expect(answerCues(mcq(['a'.repeat(40), ...others], 0))).toContain('longest-correct');
    expect(answerCues(mcq(['a'.repeat(39), ...others], 0))).not.toContain('longest-correct');
    expect(answerCues(mcq(['a'.repeat(15), 'b'.repeat(8), 'c', 'd'], 0))).not.toContain('longest-correct');
  });

  it('flags a wrong option with an absolute word only when the right one has none', () => {
    expect(answerCues(mcq(['Sunlight', 'Plants never need light', 'Rocks', 'Plastic'], 0))).toContain('absolute-distractor');
    expect(answerCues(mcq(['Only plants', 'Only rocks', 'Sand', 'Water'], 0))).not.toContain('absolute-distractor');
  });

  it.each([
    ['the answer followed by "is correct"', 'Sunlight', 'Sunlight is correct.'],
    ['"the answer is"', 'Sunlight', 'The answer is sunlight.'],
    ['a long option restated', 'Light from the sun, which plants use', 'Light from the sun, which plants use is correct.'],
    ['a verdict with no reason', 'Sunlight', 'Yes, that statement is correct.'],
  ])('flags an explanation that restates: %s', (_label, right, explanation) => {
    expect(answerCues(mcq([right, 'Sand', 'Rocks', 'Plastic'], 0, explanation))).toContain('restated-explanation');
  });

  it('does not flag an explanation that gives a reason, even if it ends with the verdict', () => {
    expect(answerCues(mcq(['Sunlight', 'Sand', 'Rocks', 'Plastic'], 0, 'Plants turn light into food, so Sunlight is correct.'))).toEqual([]);
  });

  it('checks only all/none of the above when an item has no single correct option', () => {
    const multi = { questionType: 'multiple_choice', options: [{ content: { text: 'Sunlight and water' }, isCorrect: true }, { content: { text: 'Water' }, isCorrect: true }, { content: { text: 'Sand' } }], explanation: { text: 'x' } };
    expect(answerCues(multi)).toEqual([]);
    expect(answerCues({ questionType: 'multi_select', options: [{ content: { text: 'None of the above' } }], explanation: { text: 'x' } })).toEqual(['all-none-of-above']);
  });
});

describe('hintGivesAnswer', () => {
  const fill = (prompt: string, answer: string, hint: string) => ({
    questionType: 'fill_blank',
    prompt: { text: prompt },
    answer: { acceptedValues: [answer] },
    hint: { text: hint },
  });
  const mc = (prompt: string, correct: string, hint: string) => ({
    questionType: 'multiple_choice',
    prompt: { text: prompt },
    options: [
      { isCorrect: true, content: { text: correct } },
      { isCorrect: false, content: { text: 'Leaves' } },
    ],
    hint: { text: hint },
  });

  it('passes a hint that gives a first step', () => {
    expect(hintGivesAnswer(fill('8 × ? = 48. What number makes the equation true?', '6', 'Count by 8s until you reach 48.'))).toBeNull();
  });

  it('flags a hint that states the answer', () => {
    expect(hintGivesAnswer(fill('8 × ? = 48. What number makes the equation true?', '6', 'The answer is 6.'))).toBe('6');
    expect(hintGivesAnswer(mc('Which part takes in water?', 'Roots', 'Think about the roots.'))).toBe('Roots');
  });

  it('matches whole numbers and words only', () => {
    expect(hintGivesAnswer(fill('? × 6 = 36', '6', 'Count by 6s.'))).toBeNull();
    expect(hintGivesAnswer(fill('2 × ? = 32', '16', 'Think of 160 ÷ 10.'))).toBeNull();
  });

  it('allows an answer the prompt already shows', () => {
    expect(hintGivesAnswer(fill('7 × ? = 49', '7', 'Think: 7 times what makes 49?'))).toBeNull();
  });

  it('skips true/false and short-word answers, and items without a hint', () => {
    expect(hintGivesAnswer({ questionType: 'true_false', prompt: { text: 'A square has 4 sides.' }, options: [{ isCorrect: true, content: { text: 'True' } }], hint: { text: 'Is it true for every square?' } })).toBeNull();
    expect(hintGivesAnswer(mc('Where is the cat?', 'on', 'Look at what the cat is sitting on.'))).toBeNull();
    expect(hintGivesAnswer({ questionType: 'fill_blank', prompt: { text: '8 × ? = 48' }, answer: { acceptedValues: ['6'] } })).toBeNull();
  });
});

describe('sentenceCount', () => {
  it('counts sentences that end inside quotation marks, and dialogue tags as part of their sentence', () => {
    expect(sentenceCount(['"Stop!" said the cat. "Go away." The dog ran. "Why?" asked the bird.'])).toBe(4);
    expect(sentenceCount(["'Now run along,' said Mrs. Rabbit. 'I am going out.'"])).toBe(2);
  });

  it('ends a sentence at the end of each paragraph, even without a final mark', () => {
    expect(sentenceCount(['The cat sat on the mat', 'The dog ran.'])).toBe(2);
  });
});

