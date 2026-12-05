import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        nunito: ['var(--font-nunito)', 'Nunito', 'ui-rounded', 'sans-serif'],
      },
      colors: {
        brand: {
          50:  '#eef2ff',
          100: '#e0e7ff',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          900: '#312e81',
        },
        /* ── Student mode palette ── */
        student: {
          bg:      '#F0F4FF',
          surface: '#FFFFFF',
          alt:     '#F8FAFF',
          text:    '#1E1B4B',
          // Was #9CA3AF (2.3-2.5:1 on white/s-bg — fails WCAG AA's 4.5:1 for
          // normal text). #6B7280 matches what was already used as a manual
          // override in subjects/page.tsx's "not started" pill; 4.83:1.
          muted:   '#4B5563', // gray-600: ≥5.8:1 on every tinted card; gray-500 failed WCAG AA
          border:  '#E0E7FF',
        },
        success: {
          DEFAULT: '#059669',
          light:   '#ECFDF5',
          border:  '#6EE7B7',
          text:    '#065F46',
        },
        warning: {
          DEFAULT: '#D97706',
          light:   '#FFFBEB',
          border:  '#FCD34D',
          text:    '#92400E',
        },
        danger: {
          DEFAULT: '#DC2626',
          light:   '#FEF2F2',
          border:  '#FCA5A5',
          text:    '#991B1B',
        },
        xp: {
          DEFAULT: '#F59E0B',
          light:   '#FEF3C7',
          border:  '#FDE68A',
        },
        streak: {
          DEFAULT: '#F97316',
          light:   '#FFF7ED',
          border:  '#FDBA74',
        },
        hint: {
          // Was #0D9488 (3.6-3.7:1 — fails 4.5:1 for the "Hint" label text).
          DEFAULT: '#0F766E',
          light:   '#F0FDFA',
          border:  '#99F6E4',
        },
      },
      animation: {
        /* existing */
        'float':       'float 6s ease-in-out infinite',
        'float-delay': 'float 6s ease-in-out 2s infinite',
        'float-slow':  'float 8s ease-in-out 1s infinite',
        'pulse-slow':  'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-up':     'fadeUp 0.5s ease-out forwards',
        'shimmer':     'shimmer 2.5s linear infinite',
        /* new */
        'bounce-in':   'bounceIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        'shake':       'shake 0.45s ease-in-out',
        'pop':         'pop 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'count-up':    'fadeUp 0.3s ease-out forwards',
        'slide-up':    'slideUp 0.35s ease-out forwards',
        'progress-fill': 'progressFill 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        'badge-unlock':  'badgeUnlock 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-12px)' },
        },
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition:  '200% center' },
        },
        bounceIn: {
          '0%':   { opacity: '0', transform: 'scale(0.6)' },
          '60%':  { opacity: '1', transform: 'scale(1.08)' },
          '80%':  { transform: 'scale(0.96)' },
          '100%': { transform: 'scale(1)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '15%':      { transform: 'translateX(-6px)' },
          '30%':      { transform: 'translateX(6px)' },
          '45%':      { transform: 'translateX(-5px)' },
          '60%':      { transform: 'translateX(5px)' },
          '75%':      { transform: 'translateX(-3px)' },
          '90%':      { transform: 'translateX(3px)' },
        },
        pop: {
          '0%':   { transform: 'scale(1)' },
          '50%':  { transform: 'scale(1.06)' },
          '100%': { transform: 'scale(1)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(24px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        progressFill: {
          from: { width: '0%' },
          to:   { width: 'var(--progress-width, 0%)' },
        },
        badgeUnlock: {
          '0%':   { opacity: '0', transform: 'scale(0) rotate(-15deg)' },
          '60%':  { opacity: '1', transform: 'scale(1.15) rotate(5deg)' },
          '80%':  { transform: 'scale(0.95) rotate(-2deg)' },
          '100%': { transform: 'scale(1) rotate(0deg)' },
        },
      },
      backgroundImage: {
        'mesh-gradient':    'radial-gradient(ellipse at top left, #312e81 0%, #1e1b4b 40%, #0f0e1a 100%)',
        'student-gradient': 'linear-gradient(135deg, var(--s-primary) 0%, var(--s-primary-2) 100%)',
        'success-gradient': 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
        'warning-gradient': 'linear-gradient(135deg, #D97706 0%, #F59E0B 100%)',
        'xp-gradient':      'linear-gradient(135deg, #F59E0B 0%, #F97316 100%)',
        'streak-gradient':  'linear-gradient(135deg, #F97316 0%, #EF4444 100%)',
      },
      boxShadow: {
        'card':    '0 2px 12px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)',
        'card-lg': '0 8px 32px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.06)',
        'answer':  '0 2px 8px rgba(0,0,0,0.08)',
        'answer-hover': '0 4px 16px rgba(99,102,241,0.20)',
        'answer-correct': '0 0 0 2px #059669, 0 4px 16px rgba(5,150,105,0.25)',
        'answer-wrong':   '0 0 0 2px #DC2626, 0 4px 16px rgba(220,38,38,0.20)',
        'answer-selected':'0 0 0 2px #6D28D9, 0 4px 16px rgba(109,40,217,0.20)',
        'brand-glow': '0 4px 24px color-mix(in srgb, var(--s-primary) 35%, transparent)',
      },
    },
  },
  plugins: [],
};

export default config;
