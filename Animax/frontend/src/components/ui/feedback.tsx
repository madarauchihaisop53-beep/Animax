import type { ReactNode } from 'react';

/** Section header with optional action link, used by every content rail. */
export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 px-1 mb-3">
      <h2 className="font-display text-lg sm:text-xl font-bold text-text-primary">{title}</h2>
      {action}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

/** Poster-shaped skeleton used while rails load. */
export function PosterSkeleton() {
  return (
    <div className="w-36 sm:w-44 shrink-0">
      <Skeleton className="aspect-[2/3] w-full rounded-[0.875rem]" />
      <Skeleton className="h-3.5 w-4/5 mt-2.5" />
      <Skeleton className="h-3 w-1/2 mt-1.5" />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="glass-card p-10 text-center">
      {icon && <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-accent/10 text-accent flex items-center justify-center">{icon}</div>}
      <h3 className="font-display text-lg font-semibold text-text-primary">{title}</h3>
      {description && <p className="mt-2 text-sm text-text-secondary max-w-md mx-auto leading-relaxed">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="glass-card p-8 text-center border-error/25">
      <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-error/10 text-error flex items-center justify-center">
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h3 className="font-display text-lg font-semibold text-text-primary">{title}</h3>
      {description && <p className="mt-2 text-sm text-text-secondary max-w-md mx-auto">{description}</p>}
      {onRetry && (
        <button onClick={onRetry} className="btn btn-secondary mt-5">
          Try again
        </button>
      )}
    </div>
  );
}

export function Spinner({ size = 40, label }: { size?: number; label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10">
      <div className="loading-spinner" style={{ width: size, height: size }} />
      {label && <p className="text-sm text-text-secondary">{label}</p>}
    </div>
  );
}
