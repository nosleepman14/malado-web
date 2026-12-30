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
  const nextLabel = activeTheme === 'ebene' ? 'Mode Ivoire' : 'Mode Ébène';

  return (
    <button
      type="button"
      onClick={() => {
        toggleTheme();
        applyThemeToDocument(activeTheme === 'ebene' ? 'ivoire' : 'ebene');
      }}
      className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--gold)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] transition-colors cursor-pointer shrink-0"
      aria-label={
        activeTheme === 'ebene'
          ? 'Passer au thème Ivoire'
          : 'Passer au thème Ébène'
      }
      title={nextLabel}
    >
      {activeTheme === 'ebene' ? (
        <Sun className="h-4 w-4 text-[var(--gold)] shrink-0" />
      ) : (
        <Moon className="h-4 w-4 text-[var(--gold)] shrink-0" />
      )}
      <span>{nextLabel}</span>
    </button>
  );
}
