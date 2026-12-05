import { redirect } from 'next/navigation';

// Superseded by /session?id=... (see ../page.tsx) so the route works under
// static export, which can't pre-render a path segment with runtime-generated
// IDs. Static export (STATIC_EXPORT=1) requires generateStaticParams() to
// return at least one entry for a dynamic route (an empty array is treated as
// "missing" and fails the build), so this pre-renders one placeholder path.
export function generateStaticParams() {
  return [{ sessionId: '_' }];
}

export const dynamicParams = false;

export default async function LegacySessionRedirect({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  redirect(`/session?id=${sessionId}`);
}
