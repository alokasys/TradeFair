import LibraryShelves from '@/components/library/LibraryShelves';
import { bookSummaries } from '@/lib/books-content';

export default function LibraryPage() {
  return <LibraryShelves books={bookSummaries()} />;
}
