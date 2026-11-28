import { Sun, Moon } from 'lucide-react';
import { clsx } from 'clsx';
import { useTheme } from '../../context/ThemeContext';

export function ThemeToggleSwitch({ showLabel = false }: { showLabel?: boolean }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="inline-flex items-center gap-2">
      {showLabel && (
        <span className="text-xs font-medium text-gray-700 dark:text-slate-300">
          {isDark ? 'Dark Mode' : 'Light Mode'}
        </span>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Turn off Dark Mode (Light)' : 'Turn on Dark Mode'}
        onClick={toggleTheme}
        className={clsx(
          'relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border p-1 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500',
          isDark
            ? 'bg-slate-800 border-slate-700'
            : 'bg-sky-100 border-sky-200'
        )}
      >
        <span
          className={clsx(
            'inline-flex h-6 w-6 transform items-center justify-center rounded-full shadow-sm transition-transform duration-200',
            isDark
              ? 'translate-x-6 bg-slate-950 text-sky-400'
              : 'translate-x-0 bg-white text-amber-500'
          )}
        >
          {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
        </span>
      </button>
    </div>
  );
}
