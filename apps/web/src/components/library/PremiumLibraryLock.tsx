import Link from 'next/link';

/** What a free student sees instead of the Library (premium only, owner's decision 2026-12-04). */
export default function PremiumLibraryLock() {
  return (
    <div className="s-card p-8 md:p-10 text-center space-y-4 bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] border-[#FDE68A]">
      <p className="text-5xl" aria-hidden="true">✨</p>
      <h2 className="font-nunito font-extrabold text-lg text-[#92400E]">The Library is part of CogniMesh Premium</h2>
      <p className="font-nunito text-sm text-[#78350F] max-w-md mx-auto">
        Premium opens the Library: real books to read a page at a time, from picture books to novels, with a shelf
        for every grade. Math at your own grade stays free.
      </p>
      <Link href="/subjects" className="s-btn-primary inline-flex max-w-xs mx-auto no-underline">
        <span aria-hidden="true">➕</span> Explore Math Kingdom (free) →
      </Link>
    </div>
  );
}
