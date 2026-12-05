import { redirect } from 'next/navigation';

// Keep in sync with the Subject union in ../page.tsx — these are the only
// slugs that were ever linked, so they're the only stale bookmarks that can
// exist.
const SUBJECT_SLUGS = ['math', 'ela', 'science', 'social_studies'] as const;

export function generateStaticParams() {
  return SUBJECT_SLUGS.map((subject) => ({ subject }));
}

// This route is superseded by /subjects which shows the full skill tree.
// No page links here anymore — it only exists to redirect stale bookmarks/links.
export default function SubjectPage() {
  redirect('/subjects');
}
