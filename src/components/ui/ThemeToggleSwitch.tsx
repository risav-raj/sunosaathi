import { Sun, Moon, Palette } from 'lucide-react';
import { clsx } from 'clsx';
import { useTheme } from '../../context/ThemeContext';

export function ThemeToggleSwitch({
  showLabel = false,
  showStylePicker = false,
}: {
  showLabel?: boolean;
  showStylePicker?: boolean;
}) {
  const { isDark, toggleTheme, styleTheme, setStyleTheme, styleThemes } = useTheme();

  return (
    <div className="inline-flex flex-wrap items-center gap-2.5">
      {showStylePicker && (
        <div
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-900/90 px-2 py-1"
          role="group"
          aria-label="Style theme"
        >
          <Palette className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 ml-0.5" aria-hidden="true" />
          {styleThemes.map((item) => {
            const active = styleTheme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setStyleTheme(item.id)}
                title={item.label}
                aria-label={`Use ${item.label} theme`}
                aria-pressed={active}
                className={clsx(
                  'h-4 w-4 rounded-full transition-transform focus:outline-none',
                  active
                    ? 'scale-110 ring-2 ring-offset-2 ring-slate-700 dark:ring-white dark:ring-offset-slate-900'
                    : 'opacity-75 hover:opacity-100 hover:scale-105'
                )}
                style={{ backgroundColor: item.swatch }}
              />
            );
          })}
        </div>
      )}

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
