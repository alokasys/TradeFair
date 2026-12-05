import { bookChapter, bookFiles, bookPicture } from '@/lib/books-content';

// Written out as static files by the export: /books/<id>/<chapter>.json and
// /books/<id>/<picture>.
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return bookFiles();
}

const TYPES: Record<string, string> = { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg' };

export async function GET(_req: Request, { params }: { params: Promise<{ book: string; file: string }> }) {
  const { book, file } = await params;
  const chapter = /^(\d+)\.json$/.exec(file);
  if (chapter) {
    const data = bookChapter(book, Number(chapter[1]));
    return data ? Response.json(data) : new Response('Not found', { status: 404 });
  }
  const picture = bookPicture(book, file);
  if (!picture) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(picture), { headers: { 'Content-Type': TYPES[file.split('.').pop()!] ?? 'application/octet-stream' } });
}
