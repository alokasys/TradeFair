import AuthGuard from '@/components/AuthGuard';
import SideNav from './SideNav';
import TopNav from './TopNav';
import BottomNav from './BottomNav';
import KeepFocusClear from './KeepFocusClear';

/**
 * `focus` hides all app navigation, for screens a student should finish
 * without distractions (a practice session). The page must then provide its
 * own way out.
 */
export default function AppLayout({ children, focus = false }: { children: React.ReactNode; focus?: boolean }) {
  return (
    <AuthGuard>
      <div className="min-h-screen bg-student-bg relative">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-white focus:text-student-text focus:font-nunito focus:font-bold focus:shadow-card-lg"
        >
          Skip to main content
        </a>

        {!focus && <SideNav />}
        {!focus && <TopNav />}
        {!focus && <KeepFocusClear />}

        {/* pb-32 leaves room to scroll clear of the bottom bar, which shows until lg (an upright iPad). */}
        <main
          id="main-content"
          tabIndex={-1}
          className={`relative z-10 outline-none px-6 pt-6 md:px-10 md:pt-10 max-w-screen-2xl mx-auto ${focus ? 'pb-10' : 'lg:ml-64 pb-32 lg:pb-10'}`}
        >
          {children}
        </main>

        {!focus && <BottomNav />}
      </div>
    </AuthGuard>
  );
}
