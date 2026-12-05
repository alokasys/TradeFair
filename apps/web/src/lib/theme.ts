export interface Theme {
  id: string;
  name: string;
  emoji: string;
  primary: string;
  primary2: string;
}

// Keep this list in sync with the inline no-flash script in app/layout.tsx —
// that script duplicates just the id -> [primary, primary2] pairs so it can
// apply the stored theme before first paint without importing this module.
export const THEMES: Theme[] = [
  { id: 'galaxy-quest', name: 'Galaxy Quest', emoji: '🚀', primary: '#6D28D9', primary2: '#2563EB' },
  { id: 'ocean-wave',   name: 'Ocean Wave',   emoji: '🌊', primary: '#0E7490', primary2: '#1D4ED8' },
  { id: 'sunset-blaze', name: 'Sunset Blaze', emoji: '🌅', primary: '#C2410C', primary2: '#BE123C' },
  { id: 'jungle-trail', name: 'Jungle Trail', emoji: '🌿', primary: '#047857', primary2: '#0F766E' },
  { id: 'candy-pop',    name: 'Candy Pop',    emoji: '🍭', primary: '#A21CAF', primary2: '#6D28D9' },
  { id: 'dino-roar',    name: 'Dino Roar',    emoji: '🦖', primary: '#B45309', primary2: '#78350F' },
];

export const DEFAULT_THEME_ID = THEMES[0]!.id;
const THEME_KEY = 'mindmesh_theme';

export function getTheme(id: string): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]!;
}

export function getStoredThemeId(): string {
  try {
    return localStorage.getItem(THEME_KEY) || DEFAULT_THEME_ID;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

export function applyTheme(id: string): void {
  const theme = getTheme(id);
  const root = document.documentElement;
  root.dataset['theme'] = theme.id;
  root.style.setProperty('--s-primary', theme.primary);
  root.style.setProperty('--s-primary-2', theme.primary2);
}

export function setTheme(id: string): void {
  try {
    localStorage.setItem(THEME_KEY, id);
  } catch {
    // best-effort — theme still applies for this page load
  }
  applyTheme(id);
}
