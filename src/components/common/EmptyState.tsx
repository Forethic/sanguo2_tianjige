import { Scroll, RotateCcw } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center px-6 py-14 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-border-default bg-surface-card text-gold/80">
        <Scroll className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-3 font-serif-cn text-base font-bold text-ink-primary">
        {title}
      </h3>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-muted">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-gold/60 bg-surface-active px-3.5 py-1.5 text-xs font-semibold text-gold-bright transition-colors hover:border-gold hover:bg-[#493725]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
