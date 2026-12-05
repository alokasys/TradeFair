import { notFound } from 'next/navigation';
import BookReader from '@/components/library/BookReader';
import { bookMeta, bookSummaries } from '@/lib/books-content';

export const dynamicParams = false;

export function generateStaticParams() {
  return bookSummaries().map((b) => ({ book: b.id }));
}

export default async function BookPage({ params }: { params: Promise<{ book: string }> }) {
  const { book } = await params;
  const meta = bookMeta(book);
  if (!meta) notFound();
  return <BookReader book={meta} />;
}
