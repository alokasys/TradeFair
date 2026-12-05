import Link from 'next/link';

// Mentions the demo only while it's turned on (the API's ENABLE_DEMO).
const DEMO_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DEMO === 'true';

export const metadata = { title: 'Terms of Service' };

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#0a091a] text-white/80">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <Link href="/" className="text-indigo-400 hover:text-indigo-300 text-sm">← Back to CogniMesh</Link>
        <h1 className="text-3xl font-bold text-white mt-6 mb-2">Terms of Service</h1>
        <p className="text-white/50 text-sm mb-10">Last updated October 28, 2026</p>

        <div className="space-y-8 text-sm leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Who can use CogniMesh</h2>
            <p>
              Teacher and parent accounts must be created by an adult. Student accounts are
              created by a parent or a teacher on a child&apos;s behalf — a child does not
              register for CogniMesh on their own.
              {DEMO_ENABLED &&
                ' The demo mode on our login page creates a temporary, throwaway student session with no personal information required, so a prospective parent or teacher can try a real practice session before registering.'}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Accounts</h2>
            <p>
              You&apos;re responsible for the accuracy of the information you provide and for
              keeping your password confidential. Teachers are responsible for the accounts
              they provision for their class.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Plans</h2>
            <p>
              A free CogniMesh account includes Math at your child&apos;s own grade level,
              from Pre-K to Grade 8. A Premium plan unlocks every subject and grade level. We&apos;ll always tell you clearly, before you take any
              action, whether a subject or feature is part of your current plan.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Acceptable use</h2>
            <p>
              CogniMesh is for personal or classroom learning. Don&apos;t use it to attempt to
              access another student&apos;s account or data, to disrupt the service, or to
              extract or resell our question content.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Content</h2>
            <p>
              Questions, curriculum structure, and the CogniMesh name and branding belong to
              CogniMesh. A student&apos;s own answers and progress belong to that student (and
              their parent or school, as applicable) — see our{' '}
              <Link href="/privacy" className="text-indigo-400 underline hover:text-indigo-300">Privacy Policy</Link>{' '}
              for how that data is handled.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Availability</h2>
            <p>
              We aim to keep CogniMesh available and working correctly but don&apos;t guarantee
              uninterrupted access — this is a growing product and we&apos;re actively improving
              it.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Changes</h2>
            <p>
              We may update these terms as CogniMesh grows. Material changes will be posted
              here with an updated date above.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Contact</h2>
            <p>
              Questions about these terms: <a href="mailto:admin.alokasys@gmail.com" className="text-indigo-400 underline hover:text-indigo-300">admin.alokasys@gmail.com</a>.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
