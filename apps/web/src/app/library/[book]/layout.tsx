import type { Metadata } from 'next';
import { bookMeta } from '@/lib/books-content';

export async function generateMetadata({ params }: { params: Promise<{ book: string }> }): Promise<Metadata> {
  const { book } = await params;
  return { title: bookMeta(book)?.title ?? 'Library' };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
