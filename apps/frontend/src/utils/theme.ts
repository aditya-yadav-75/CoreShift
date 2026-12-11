import type { ResolvedTheme, ThemePreference } from '../types';

export const THEME_STORAGE_KEY = 'coreshift_theme';

export function resolveThemeValue(
  pref: ThemePreference,
  osPrefersDark: boolean
): ResolvedTheme {
  if (pref === 'dark') return 'dark';
  if (pref === 'light') return 'light';
  return osPrefersDark ? 'dark' : 'light';
}
