export interface NavLink {
  label: string;
  href: string;
  emoji: string;
}

const STUDENT_NAV: NavLink[] = [
  { label: 'Home',     href: '/dashboard', emoji: '🏠' },
  { label: 'Subjects', href: '/subjects',  emoji: '📚' },
  { label: 'Awards',   href: '/awards',    emoji: '🏆' },
  { label: 'Progress', href: '/progress',  emoji: '📊' },
  { label: 'Profile',  href: '/profile',   emoji: '👤' },
];

// Awards and Progress are a student's own gamification and mastery views;
// a teacher's class progress lives on Home.
const TEACHER_NAV: NavLink[] = [
  { label: 'Home',      href: '/dashboard', emoji: '🏠' },
  { label: 'Classroom', href: '/classroom', emoji: '🏫' },
  { label: 'Subjects',  href: '/subjects',  emoji: '📚' },
  { label: 'Profile',   href: '/profile',   emoji: '👤' },
];

const TEACHER_LOGIN_ENABLED = process.env.NEXT_PUBLIC_ENABLE_TEACHER_LOGIN !== 'false';

export function navLinksFor(role: string | null): NavLink[] {
  return role === 'teacher' && TEACHER_LOGIN_ENABLED ? TEACHER_NAV : STUDENT_NAV;
}

export function isActiveLink(pathname: string, href: string): boolean {
  return pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
}
