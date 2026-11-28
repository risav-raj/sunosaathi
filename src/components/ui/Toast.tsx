import { useState, useEffect, type ReactNode } from 'react';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { clsx } from 'clsx';

export type ToastVariant = 'default' | 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration?: number;
}

type ToastListener = (toasts: ToastItem[]) => void;

let toastList: ToastItem[] = [];
const listeners = new Set<ToastListener>();

function notifyListeners() {
  for (const listener of listeners) {
    listener([...toastList]);
  }
}

export function toast(
  title: string,
  options?: { description?: string; variant?: ToastVariant; duration?: number }
) {
  const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const item: ToastItem = {
    id,
    title,
    description: options?.description,
    variant: options?.variant || 'default',
    duration: options?.duration ?? 4500,
  };
  toastList = [...toastList, item];
  notifyListeners();

  if (item.duration !== 0) {
    setTimeout(() => {
      dismissToast(id);
    }, item.duration);
  }
  return id;
}

export function dismissToast(id: string) {
  toastList = toastList.filter((t) => t.id !== id);
  notifyListeners();
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>(toastList);

  useEffect(() => {
    listeners.add(setToasts);
    return () => {
      listeners.delete(setToasts);
    };
  }, []);

  return (
    <>
      {children}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm"
          role="region"
          aria-label="Notifications"
        >
          {toasts.map((item) => (
            <ToastItemComponent key={item.id} item={item} onClose={dismissToast} />
          ))}
        </div>
      )}
    </>
  );
}

function ToastItemComponent({
  item,
  onClose,
}: {
  item: ToastItem;
  onClose: (id: string) => void;
}) {
  const icons = {
    default: Info,
    success: CheckCircle,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info,
  };

  const variantStyles = {
    default: 'bg-white border-gray-200 dark:bg-slate-900 dark:border-slate-700',
    success: 'bg-green-50 border-green-200 dark:bg-green-950/90 dark:border-green-800',
    error: 'bg-red-50 border-red-200 dark:bg-red-950/90 dark:border-red-800',
    warning: 'bg-amber-50 border-amber-200 dark:bg-amber-950/90 dark:border-amber-800',
    info: 'bg-blue-50 border-blue-200 dark:bg-blue-950/90 dark:border-blue-800',
  };

  const iconColors = {
    default: 'text-gray-500 dark:text-slate-400',
    success: 'text-green-600 dark:text-green-400',
    error: 'text-red-600 dark:text-red-400',
    warning: 'text-amber-600 dark:text-amber-400',
    info: 'text-blue-600 dark:text-blue-400',
  };

  const Icon = icons[item.variant];

  return (
    <div
      role="status"
      className={clsx(
        'relative p-4 rounded-xl border shadow-lg transition-all',
        variantStyles[item.variant]
      )}
    >
      <div className="flex gap-3">
        <div className={clsx('flex-shrink-0 mt-0.5', iconColors[item.variant])}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 dark:text-slate-100 text-sm">{item.title}</p>
          {item.description && (
            <p className="mt-1 text-xs text-gray-600 dark:text-slate-300">{item.description}</p>
          )}
        </div>
        <button
          onClick={() => onClose(item.id)}
          className="flex-shrink-0 p-1 text-gray-400 hover:text-gray-600 dark:text-slate-400 dark:hover:text-slate-200 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
