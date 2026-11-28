import { useEffect, useState } from 'react';
import { clsx } from 'clsx';

export function LoadingSplash({ fullScreen = true }: { fullScreen?: boolean }) {
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!fullScreen) return;
    const t1 = setTimeout(() => setFading(true), 650);
    const t2 = setTimeout(() => setHidden(true), 1050);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [fullScreen]);

  if (fullScreen && hidden) return null;

  return (
    <div
      role="status"
      aria-label="Loading Suno Saathi"
      className={clsx(
        fullScreen
          ? 'fixed inset-0 z-[120] bg-[#f4f6f9] dark:bg-[#070d18]'
          : 'min-h-[55vh] w-full bg-transparent',
        'flex flex-col items-center justify-center transition-opacity duration-400',
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      )}
    >
      <div className="relative flex flex-col items-center gap-5 animate-fade-up">
        <div className="relative">
          <div className="absolute -inset-3 rounded-3xl bg-primary-600/20 dark:bg-primary-400/20 blur-xl animate-pulse" />
          <img
            src="/icons/app-emblem.jpg"
            alt="Suno Saathi Crest"
            className="relative h-20 w-20 rounded-2xl object-cover shadow-xl ring-2 ring-white/80 dark:ring-slate-700"
          />
        </div>

        <div className="text-center space-y-1">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Suno Saathi
          </h2>
          <p className="text-xs font-medium uppercase tracking-widest text-primary-700 dark:text-primary-300">
            Awaaz Se Sarkari Seva
          </p>
        </div>

        <div className="flex items-center gap-1.5 h-6">
          {[0, 1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              className="voice-wave bg-primary-700 dark:bg-primary-400"
              style={{ animationDelay: `${idx * 110}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
