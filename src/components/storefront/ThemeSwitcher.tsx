'use client';

import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { applyThemeToDocument, useThemeStore } from '@/stores/useThemeStore';

const emptySubscribe = () => () => {};

export function ThemeSwitcher() {
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const activeTheme = mounted ? theme : 'ebene';

  return (
    <button
      type="button"
      onClick={() => {
        toggleTheme();
        applyThemeToDocument(activeTheme === 'ebene' ? 'ivoire' : 'ebene');
      }}
      className="chip !px-2.5 sm:!px-3.5 shrink-0"
      aria-label={
        activeTheme === 'ebene'
          ? 'Passer au thème Ivoire'
          : 'Passer au thème Ébène'
      }
      title={activeTheme === 'ebene' ? 'Thème Ébène' : 'Thème Ivoire'}
    >
      {activeTheme === 'ebene' ? (
        <Sun className="h-3.5 w-3.5 text-[var(--gold)]" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-[var(--gold)]" />
      )}
      <span className="hidden sm:inline">
        {activeTheme === 'ebene' ? 'Ivoire' : 'Ébène'}
      </span>
    </button>
  );
}
