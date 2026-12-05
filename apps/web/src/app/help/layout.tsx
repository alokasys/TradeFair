import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Help & feedback' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
