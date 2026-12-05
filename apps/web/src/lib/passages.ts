// A reading passage, sent with each of its questions. A poem's paragraphs are
// its stanzas, with lines separated by "\n".
export interface Passage {
  id: string;
  title: string;
  kind: 'literary' | 'informational' | 'poem' | 'drama';
  paragraphs: string[];
  /** Shown before paragraph `before` (1-based), not numbered. */
  headings?: Array<{ before: number; text: string }>;
  attribution?: string;
  questionCount: number;
}

export const sectionWord = (passage: Passage) => (passage.kind === 'poem' ? 'Stanza' : 'Paragraph');

/**
 * The paragraphs (or stanzas) a text cites, 1-based and in order: "paragraph 3",
 * "paragraphs 2 and 4", "stanzas 1–3". The API's content loader
 * (citedSections) checks that every one it cites exists.
 */
export function citedParagraphs(text: string, passage: Passage): number[] {
  const word = sectionWord(passage).toLowerCase();
  const found = new Set<number>();
  for (const m of text.matchAll(
    /\b(paragraph|stanza)s?\s+(\d+(?:\s*(?:,|and|or|to|–|-)\s*\d+)*)/gi
  )) {
    if (m[1]!.toLowerCase() !== word) continue;
    const parts = m[2]!.split(/\s*(,|and|or|to|–|-)\s*/);
    let last = 0;
    for (let k = 0; k < parts.length; k += 2) {
      const n = Number(parts[k]);
      const from = k > 0 && /^(to|–|-)$/.test(parts[k - 1]!) ? last + 1 : n;
      for (let x = from; x <= n; x++) if (x >= 1 && x <= passage.paragraphs.length) found.add(x);
      last = n;
    }
  }
  return [...found].sort((a, b) => a - b);
}
