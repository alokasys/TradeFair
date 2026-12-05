import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0a091a] hex-grid flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <p className="text-6xl font-bold text-brand-400 mb-4">404</p>
        <h2 className="text-xl font-bold text-white mb-2">Page not found</h2>
        <p className="text-white/50 text-sm mb-6">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link
          href="/"
          className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm px-6 py-3 rounded-xl transition-colors"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
