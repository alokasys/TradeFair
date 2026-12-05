/**
 * seed-helpers.test.ts — Unit tests for question builder helpers.
 */
import { describe, it, expect } from 'vitest';
import { questionId, mc, tf, fb, ms, ord, match, NOW } from './seed-helpers.js';

describe('questionId', () => {
  it('should produce a deterministic id from skillId and prompt', () => {
    const id1 = questionId('skill-1', 'What is 2 + 3?');
    const id2 = questionId('skill-1', 'What is 2 + 3?');
    expect(id1).toBe(id2);
    expect(id1).toMatch(/^q_[a-f0-9]{16}$/);
  });

  it('should produce different ids for different prompts', () => {
    const id1 = questionId('skill-1', 'What is 2 + 3?');
    const id2 = questionId('skill-1', 'What is 4 + 5?');
    expect(id1).not.toBe(id2);
  });

  it('should produce different ids for different skills', () => {
    const id1 = questionId('skill-1', 'What is 2 + 3?');
    const id2 = questionId('skill-2', 'What is 2 + 3?');
    expect(id1).not.toBe(id2);
  });
});

describe('NOW', () => {
  it('should be an ISO date string', () => {
    expect(NOW).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });
});

describe('mc (multiple choice)', () => {
  it('should create a multiple choice question with all fields', () => {
    const question = mc(
      'skill-1',
      'math',
      '1',
      'What is 2 + 3?',
      ['3', '4', '5', '6'],
      1,
      '2 + 3 = 4',
      'easy',
      ['addition']
    );

    expect(question.id).toMatch(/^q_[a-f0-9]{16}$/);
    expect(question.skillId).toBe('skill-1');
    expect(question.subject).toBe('math');
    expect(question.gradeLevel).toBe('1');
    expect(question.questionType).toBe('multiple_choice');
    expect(question.prompt.text).toBe('What is 2 + 3?');
    expect(question.options).toHaveLength(4);
    expect(question.options[1]?.isCorrect).toBe(true);
    expect(question.options[0]?.isCorrect).toBe(false);
    expect(question.explanation.text).toBe('2 + 3 = 4');
    expect(question.status).toBe('active');
    expect(question.calibrationStatus).toBe('uncalibrated');
    expect(question.irt).toEqual({ a: 1.0, b: -1.0, c: 0.25 });
    expect(question.difficultyTier).toBe('easy');
    expect(question.responseCount).toBe(0);
    expect(question.createdAt).toBe(NOW);
    expect(question.updatedAt).toBe(NOW);
    expect(question.createdBy).toBe('seed');
  });

  it('should use correct b parameter for difficulty levels', () => {
    const easy = mc('skill-1', 'math', '1', 'Easy', ['a', 'b', 'c', 'd'], 0, 'Easy', 'easy', []);
    const medium = mc('skill-1', 'math', '1', 'Medium', ['a', 'b', 'c', 'd'], 0, 'Medium', 'medium', []);
    const hard = mc('skill-1', 'math', '1', 'Hard', ['a', 'b', 'c', 'd'], 0, 'Hard', 'hard', []);

    expect(easy.irt.b).toBe(-1.0);
    expect(medium.irt.b).toBe(0.0);
    expect(hard.irt.b).toBe(1.0);
  });

  it('should use custom b parameter when provided', () => {
    const question = mc(
      'skill-1',
      'math',
      '1',
      'Custom',
      ['a', 'b', 'c', 'd'],
      0,
      'Custom',
      'medium',
      [],
      2.5
    );

    expect(question.irt.b).toBe(2.5);
  });

  it('should strip Correct/Not quite prefix from explanation', () => {
    const question = mc(
      'skill-1',
      'math',
      '1',
      'Test',
      ['a', 'b', 'c', 'd'],
      0,
      'Correct! The answer is 4 because 2 + 2 = 4',
      'easy',
      []
    );

    expect(question.explanation.text).toBe('The answer is 4 because 2 + 2 = 4');
  });

  it('should strip "Not quite" prefix from explanation', () => {
    const question = mc(
      'skill-1',
      'math',
      '1',
      'Test',
      ['a', 'b', 'c', 'd'],
      0,
      'Not quite — the answer is actually 5',
      'easy',
      []
    );

    expect(question.explanation.text).toBe('The answer is actually 5');
  });

  it('should capitalize the first letter of the explanation', () => {
    const question = mc(
      'skill-1',
      'math',
      '1',
      'Test',
      ['a', 'b', 'c', 'd'],
      0,
      'lowercase start',
      'easy',
      []
    );

    expect(question.explanation.text[0]).toBe(question.explanation.text[0]?.toUpperCase());
  });

  it('should assign option ids a, b, c, d', () => {
    const question = mc(
      'skill-1',
      'math',
      '1',
      'Test',
      ['opt1', 'opt2', 'opt3', 'opt4'],
      0,
      'Explanation',
      'easy',
      []
    );

    expect(question.options.map((o) => o.id)).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('tf (true/false)', () => {
  it('should create a true/false question with all fields', () => {
    const question = tf(
      'skill-1',
      'science',
      '2',
      'The sun rises in the east',
      true,
      'The sun rises in the east',
      'easy',
      ['earth_science']
    );

    expect(question.id).toMatch(/^q_[a-f0-9]{16}$/);
    expect(question.questionType).toBe('true_false');
    expect(question.options).toHaveLength(2);
    expect(question.options[0]?.isCorrect).toBe(true); // True is correct
    expect(question.options[1]?.isCorrect).toBe(false);
    expect(question.irt.c).toBe(0.5); // True/false has c = 0.5
  });

  it('should handle false statements', () => {
    const question = tf(
      'skill-1',
      'science',
      '2',
      'The moon is made of cheese',
      false,
      'The moon is not made of cheese',
      'easy',
      ['space']
    );

    expect(question.options[0]?.isCorrect).toBe(false); // True is wrong
    expect(question.options[1]?.isCorrect).toBe(true); // False is correct
  });

  it('should use correct b parameter for difficulty levels', () => {
    const easy = tf('skill-1', 'science', '2', 'Easy', true, 'Easy', 'easy', []);
    const medium = tf('skill-1', 'science', '2', 'Medium', true, 'Medium', 'medium', []);
    const hard = tf('skill-1', 'science', '2', 'Hard', true, 'Hard', 'hard', []);

    expect(easy.irt.b).toBe(-1.0);
    expect(medium.irt.b).toBe(0.0);
    expect(hard.irt.b).toBe(1.0);
  });
});

describe('fb (fill blank)', () => {
  it('should create a fill-in-the-blank question', () => {
    const question = fb(
      'skill-1',
      'math',
      '1',
      '2 + 3 = ___',
      ['5'],
      '5',
      '2 + 3 = 5',
      'easy',
      ['addition']
    );

    expect(question.questionType).toBe('fill_blank');
    expect(question.answer.acceptedValues).toContain('5');
    expect(question.answer.displayAnswer).toBe('5');
    expect(question.irt.c).toBe(0.0); // Fill-in-blank has c = 0.0
  });

  it('should lowercase all accepted values', () => {
    const question = fb(
      'skill-1',
      'english',
      '2',
      'The capital of France is ___',
      ['Paris', 'PARIS'],
      'Paris',
      'Paris is the capital',
      'easy',
      ['geography']
    );

    expect(question.answer.acceptedValues).toContain('paris');
    expect(question.answer.acceptedValues).toHaveLength(1); // Deduplicated
  });

  it('should handle gloss variants in parentheses', () => {
    const question = fb(
      'skill-1',
      'science',
      '3',
      'Energy of motion is (mechanal) energy',
      ['mechanical (motion) energy'],
      'mechanical energy',
      'Explanation',
      'easy',
      ['physics']
    );

    // Should include the original, without gloss, and the gloss alone
    expect(question.answer.acceptedValues).toContain('mechanical (motion) energy');
    expect(question.answer.acceptedValues).toContain('mechanical energy');
    expect(question.answer.acceptedValues).toContain('motion energy');
  });

  it('should use correct b parameter for difficulty levels', () => {
    const easy = fb('skill-1', 'math', '1', 'Easy', ['a'], 'a', 'Easy', 'easy', []);
    const medium = fb('skill-1', 'math', '1', 'Medium', ['a'], 'a', 'Medium', 'medium', []);
    const hard = fb('skill-1', 'math', '1', 'Hard', ['a'], 'a', 'Hard', 'hard', []);

    expect(easy.irt.b).toBe(-1.0);
    expect(medium.irt.b).toBe(0.0);
    expect(hard.irt.b).toBe(1.0);
  });
});

describe('ms (multi select)', () => {
  it('should create a multi-select question', () => {
    const question = ms(
      'skill-1',
      'science',
      '3',
      'Which are planets?',
      ['Mars', 'Pluto', 'Venus', 'Andromeda'],
      [0, 2],
      'Mars and Venus are planets',
      'medium',
      ['space']
    );

    expect(question.questionType).toBe('multi_select');
    expect(question.options).toHaveLength(4);
    expect(question.options[0]?.isCorrect).toBe(true); // Mars
    expect(question.options[1]?.isCorrect).toBe(false); // Pluto
    expect(question.options[2]?.isCorrect).toBe(true); // Venus
    expect(question.options[3]?.isCorrect).toBe(false); // Andromeda
    expect(question.minCorrect).toBe(2);
  });

  it('should assign sequential option ids', () => {
    const question = ms(
      'skill-1',
      'science',
      '3',
      'Test',
      ['a', 'b', 'c', 'd', 'e'],
      [0, 2, 4],
      'Explanation',
      'easy',
      []
    );

    expect(question.options.map((o) => o.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('should use correct b parameter for difficulty levels', () => {
    const easy = ms('skill-1', 'science', '3', 'Easy', ['a', 'b'], [0], 'Easy', 'easy', []);
    const medium = ms('skill-1', 'science', '3', 'Medium', ['a', 'b'], [0], 'Medium', 'medium', []);
    const hard = ms('skill-1', 'science', '3', 'Hard', ['a', 'b'], [0], 'Hard', 'hard', []);

    expect(easy.irt.b).toBe(-1.0);
    expect(medium.irt.b).toBe(0.0);
    expect(hard.irt.b).toBe(1.0);
  });
});

describe('ord (ordering)', () => {
  it('should create an ordering question', () => {
    const question = ord(
      'skill-1',
      'math',
      '2',
      'Order from smallest to largest',
      ['1', '2', '3', '4'],
      '1 < 2 < 3 < 4',
      'medium',
      ['ordering']
    );

    expect(question.questionType).toBe('ordering');
    expect(question.items).toHaveLength(4);
    expect(question.items[0]?.correctPosition).toBe(0);
    expect(question.items[1]?.correctPosition).toBe(1);
    expect(question.items[2]?.correctPosition).toBe(2);
    expect(question.items[3]?.correctPosition).toBe(3);
  });

  it('should assign sequential item ids', () => {
    const question = ord(
      'skill-1',
      'math',
      '2',
      'Test',
      ['first', 'second', 'third'],
      'Explanation',
      'easy',
      []
    );

    expect(question.items.map((i) => i.id)).toEqual(['a', 'b', 'c']);
  });

  it('should use correct b parameter for difficulty levels', () => {
    const easy = ord('skill-1', 'math', '2', 'Easy', ['a', 'b'], 'Easy', 'easy', []);
    const medium = ord('skill-1', 'math', '2', 'Medium', ['a', 'b'], 'Medium', 'medium', []);
    const hard = ord('skill-1', 'math', '2', 'Hard', ['a', 'b'], 'Hard', 'hard', []);

    expect(easy.irt.b).toBe(-1.0);
    expect(medium.irt.b).toBe(0.0);
    expect(hard.irt.b).toBe(1.0);
  });
});

describe('match (matching)', () => {
  it('should create a matching question', () => {
    const question = match(
      'skill-1',
      'english',
      '3',
      'Match each word to its synonym',
      [['happy', 'joyful'], ['sad', 'sad']],
      'Happy means joyful',
      'medium',
      ['vocabulary']
    );

    expect(question.questionType).toBe('matching');
    expect(question.pairs).toHaveLength(2);
    expect(question.pairs[0]?.leftId).toBe('l0');
    expect(question.pairs[0]?.rightId).toBe('r0');
    expect(question.pairs[1]?.leftId).toBe('l1');
    expect(question.pairs[1]?.rightId).toBe('r1');
  });

  it('should use correct b parameter for difficulty levels', () => {
    const easy = match('skill-1', 'english', '3', 'Easy', [['a', 'b']], 'Easy', 'easy', []);
    const medium = match('skill-1', 'english', '3', 'Medium', [['a', 'b']], 'Medium', 'medium', []);
    const hard = match('skill-1', 'english', '3', 'Hard', [['a', 'b']], 'Hard', 'hard', []);

    expect(easy.irt.b).toBe(-1.0);
    expect(medium.irt.b).toBe(0.0);
    expect(hard.irt.b).toBe(1.0);
  });
});
