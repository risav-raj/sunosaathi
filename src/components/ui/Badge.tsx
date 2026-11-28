import { type ReactNode } from 'react';
import { clsx } from 'clsx';

interface BadgeProps {
  children: ReactNode;
  variant?:
    | 'default'
    | 'success'
    | 'warning'
    | 'error'
    | 'info'
    | 'pending'
    | 'review'
    | 'progress'
    | 'resolved'
    | 'rejected';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  dot?: boolean;
}

export function Badge({
  children,
  variant = 'default',
  size = 'md',
  className = '',
  dot = false,
}: BadgeProps) {
  const baseStyles = 'inline-flex items-center gap-1.5 font-medium rounded-full';

  const variantStyles = {
    default: 'bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-slate-200',
    success: 'bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300',
    warning: 'bg-yellow-100 text-yellow-800 dark:bg-amber-950/60 dark:text-amber-300',
    error: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
    info: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
    pending: 'bg-yellow-100 text-yellow-800 dark:bg-amber-950/60 dark:text-amber-300',
    review: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
    progress: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300',
    resolved: 'bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300',
    rejected: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
  };

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-0.5 text-xs',
    lg: 'px-3 py-1 text-sm',
  };

  const dotStyles = {
    sm: 'w-1.5 h-1.5',
    md: 'w-2 h-2',
    lg: 'w-2.5 h-2.5',
  };

  const dotColors = {
    default: 'bg-gray-400',
    success: 'bg-green-500',
    warning: 'bg-yellow-500',
    error: 'bg-red-500',
    info: 'bg-blue-500',
    pending: 'bg-yellow-500',
    review: 'bg-blue-500',
    progress: 'bg-purple-500',
    resolved: 'bg-green-500',
    rejected: 'bg-red-500',
  };

  return (
    <span className={clsx(baseStyles, variantStyles[variant], sizeStyles[size], className)}>
      {dot && <span className={clsx(dotStyles[size], dotColors[variant], 'rounded-full')} />}
      {children}
    </span>
  );
}

export function StatusBadge({
  status,
  size = 'md',
  className = '',
}: {
  status: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const statusMap: Record<string, BadgeProps['variant']> = {
    submitted: 'pending',
    under_review: 'review',
    in_progress: 'progress',
    resolved: 'resolved',
    rejected: 'rejected',
  };

  const statusLabels: Record<string, string> = {
    submitted: 'Submitted',
    under_review: 'Under Review',
    in_progress: 'In Progress',
    resolved: 'Resolved',
    rejected: 'Rejected',
  };

  return (
    <Badge variant={statusMap[status] || 'default'} size={size} className={className} dot>
      {statusLabels[status] || status}
    </Badge>
  );
}
