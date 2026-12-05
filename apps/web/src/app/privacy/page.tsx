import Link from 'next/link';

export const metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#0a091a] text-white/80">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <Link href="/" className="text-indigo-400 hover:text-indigo-300 text-sm">← Back to CogniMesh</Link>
        <h1 className="text-3xl font-bold text-white mt-6 mb-2">Privacy Policy</h1>
        <p className="text-white/50 text-sm mb-10">Last updated November 14, 2026</p>

        <div className="space-y-8 text-sm leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-white mb-2">What we collect</h2>
            <p>
              For a student account, we collect a first name or chosen nickname (never a
              full name), grade level, and learning activity — the questions attempted,
              answers given, time spent, and the mastery scores our adaptive engine
              computes from them. For books in the Library, we keep the student&apos;s place
              in each book they open, and when they finish it. We do not require a student&apos;s email address when a
              teacher or parent creates the account.
            </p>
            <p className="mt-2">
              For a teacher account, we collect an email address and display name. When a
              parent or guardian signs a child up, we collect the parent&apos;s name and email
              address (the email is how the child signs in) and a record of their consent:
              when it was given, and the IP address and browser it came from.
            </p>
            <p className="mt-2">
              If someone sends us a message from the Help &amp; feedback page, we receive the
              message, the account it was sent from, and the browser it was sent with. We
              email a copy of it to the account&apos;s email address, which for a student
              account a parent signed up is the parent&apos;s, so a parent sees what was
              sent.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Children&apos;s privacy (COPPA)</h2>
            <p>
              CogniMesh is built for use by children under 13 under the supervision of a
              parent or school. A student account is created one of two ways: a parent or
              guardian signs their child up and gives consent, or a teacher provisions accounts for their
              class as part of the school&apos;s use of CogniMesh — both are recognized bases
              for consent under COPPA (direct parental consent, or a school authorizing use
              for an educational purpose). We do not knowingly collect personal information
              from a child outside of one of these two paths.
            </p>
            <p className="mt-2">
              A parent can review the personal information we hold about their child, request
              a correction, or request deletion at any time — see &quot;Your rights&quot; below.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">How we use it</h2>
            <p>
              Learning activity data drives the adaptive engine that selects each student&apos;s
              next question and reports mastery to their teacher or parent. We do not use a
              student&apos;s data for advertising, and we do not sell it.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Who can see it</h2>
            <p>
              A student&apos;s teacher and linked parent can see that student&apos;s progress.
              Students cannot see other students&apos; data. CogniMesh staff can access account
              data only to operate and support the service, and third-party processors we
              rely on for hosting, database, and email delivery only ever see what&apos;s needed
              to run those services.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Google Sign-In</h2>
            <p>
              If you sign in with Google, we receive your Google account&apos;s email and
              display name to create or match your CogniMesh account. We don&apos;t receive
              your Google password, and we don&apos;t post to your Google account.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Data retention</h2>
            <p>
              We keep account and learning data for as long as the account is active.
              There is no self-serve account deletion yet. To delete a student&apos;s data, a
              parent or teacher emails us (see &quot;Your rights&quot;) and we delete it by hand.
              Our daily backups are kept for 7 days, so deleted data leaves the backups
              within 7 days after that.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Your rights</h2>
            <p>
              Parents and teachers can request access to, correction of, or deletion of a
              student&apos;s data at any time by emailing{' '}
              <a href="mailto:admin.alokasys@gmail.com" className="text-indigo-400 underline hover:text-indigo-300">admin.alokasys@gmail.com</a>.
              We respond to verified requests within 30 days.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">Contact</h2>
            <p>
              Questions about this policy: <a href="mailto:admin.alokasys@gmail.com" className="text-indigo-400 underline hover:text-indigo-300">admin.alokasys@gmail.com</a>.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
