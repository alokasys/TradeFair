// Every grade the app offers, youngest first. 'PK' is Pre-K (ages 3–5).
export const GRADE_LEVELS = ['PK', 'K', '1', '2', '3', '4', '5', '6', '7', '8'] as const;

/** "Pre-K", "Kindergarten", "Grade 3". */
export const gradeLabel = (g: string) => (g === 'PK' ? 'Pre-K' : g === 'K' ? 'Kindergarten' : `Grade ${g}`);

/** A short label for a grade pill: "Pre-K", "K", "3". */
export const gradeShort = (g: string) => (g === 'PK' ? 'Pre-K' : g);
