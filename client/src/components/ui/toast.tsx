import { cn } from '@/utils/cn';

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

export interface ToastItem {
  id: string;
  title?: string;
  message?: string;
  variant?: ToastVariant;
}

export interface ToastViewportProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  className?: string;
}

const variantClasses: Record<ToastVariant, string> = {
  info: 'border-primary/40 bg-primary/5',
  success: 'border-success/40 bg-success/5',
  warning: 'border-warning/40 bg-warning/5',
  danger: 'border-danger/40 bg-danger/5',
};

export const ToastViewport = ({ toasts, onDismiss, className }: ToastViewportProps) => (
  <div className={cn('fixed right-4 top-4 z-50 flex flex-col gap-2', className)}>
    {toasts.map((t) => (
      <div
        key={t.id}
        role="status"
        className={cn(
          'min-w-[240px] rounded border bg-surface px-4 py-3 text-sm shadow-lg',
          variantClasses[t.variant || 'info'],
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            {t.title && <p className="font-semibold text-text">{t.title}</p>}
            {t.message && <p className="text-text-muted">{t.message}</p>}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-text-muted hover:text-text"
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      </div>
    ))}
  </div>
);

export default ToastViewport;