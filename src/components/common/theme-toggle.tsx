'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { UI_STRINGS } from '@/lib/i18n/strings';

const subscribeNoop = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={UI_STRINGS.accessibility.toggleTheme}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-surface hover:text-foreground sm:h-9 sm:w-9"
    >
      {isDark ? (
        <Sun className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
      ) : (
        <Moon className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
      )}
    </button>
  );
}
