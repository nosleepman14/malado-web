import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type MaladoTheme = 'ebene' | 'ivoire';

interface ThemeState {
  theme: MaladoTheme;
  setTheme: (theme: MaladoTheme) => void;
  toggleTheme: () => void;
}

export function applyThemeToDocument(theme: MaladoTheme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', theme);
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'ebene',
      setTheme: (theme) => {
        applyThemeToDocument(theme);
        set({ theme });
      },
      toggleTheme: () => {
        const next: MaladoTheme = get().theme === 'ebene' ? 'ivoire' : 'ebene';
        applyThemeToDocument(next);
        set({ theme: next });
      },
    }),
    {
      name: 'malado-web-theme',
      onRehydrateStorage: () => (state) => {
        applyThemeToDocument(state?.theme ?? 'ebene');
      },
    },
  ),
);
