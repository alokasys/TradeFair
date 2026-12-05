import type { Metadata } from 'next';

// A plain title here would drop the root's "— CogniMesh" from the book pages below, so this passes the template on.
export const metadata: Metadata = { title: { default: 'Library', template: '%s — CogniMesh' } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
