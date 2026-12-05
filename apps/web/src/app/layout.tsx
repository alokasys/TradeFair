import type { Metadata } from 'next';
import { Nunito } from 'next/font/google';
import './globals.css';

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-nunito',
  display: 'swap',
});

const SITE_URL = 'https://cognimesh.alokasys.com';
const TITLE = 'CogniMesh — Adaptive K-8 Learning Platform';
const DESCRIPTION =
  'CogniMesh personalizes K-8 education in real time: an adaptive IRT engine adjusts difficulty per student, with gamified XP and achievement streaks, plus live dashboards for teachers and parents.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: '%s — CogniMesh' },
  description: DESCRIPTION,
  keywords: [
    'adaptive learning platform',
    'K-8 online learning',
    'personalized education software',
    'adaptive learning for kids',
    'IRT adaptive engine',
    'gamified learning app',
    'teacher dashboard software',
    'student progress tracking',
  ],
  robots: { index: true, follow: true },
  alternates: { canonical: SITE_URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: 'CogniMesh',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: TITLE,
    description: DESCRIPTION,
  },
};

// Applies the student's saved theme (if any) before first paint, so
// navigating/reloading doesn't flash the default Galaxy Quest colors first.
// This duplicates the id -> [primary, primary2] pairs from lib/theme.ts —
// keep the two in sync when adding/editing a theme.
const THEME_NO_FLASH_SCRIPT = `
(function () {
  try {
    var THEMES = {
      'galaxy-quest': ['#6D28D9', '#2563EB'],
      'ocean-wave':   ['#0E7490', '#1D4ED8'],
      'sunset-blaze': ['#C2410C', '#BE123C'],
      'jungle-trail': ['#047857', '#0F766E'],
      'candy-pop':    ['#A21CAF', '#6D28D9'],
      'dino-roar':    ['#B45309', '#78350F'],
    };
    var id = localStorage.getItem('mindmesh_theme');
    var colors = THEMES[id];
    if (colors) {
      var root = document.documentElement;
      root.dataset.theme = id;
      root.style.setProperty('--s-primary', colors[0]);
      root.style.setProperty('--s-primary-2', colors[1]);
    }
  } catch (e) {}
})();
`;

// suppressHydrationWarning below: the no-flash script mutates <html>'s
// data-theme attribute and inline style (--s-primary/--s-primary-2)
// before React hydrates, so a signed-in visitor with a saved theme never
// sees a flash of the default colors first. That means <html>'s real DOM
// attributes will legitimately differ from what the server rendered —
// exactly the documented, correct use of this prop (see
// https://react.dev/reference/react-dom/client/hydrateRoot#suppressing-unavoidable-hydration-mismatch-errors),
// not a bug to chase.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${nunito.variable}`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- this IS the root layout; it applies to every page, unlike the pages-router case that rule targets */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_NO_FLASH_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-student-bg text-student-text antialiased font-nunito">
        {children}
      </body>
    </html>
  );
}
