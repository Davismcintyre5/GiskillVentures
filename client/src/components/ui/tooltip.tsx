import { useState, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface TooltipProps {
  content: string;
  children: ReactNode;
  className?: string;
}

export const Tooltip = ({ content, children, className }: TooltipProps) => {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && (
        <span
          role="tooltip"
          className={cn(
            'absolute bottom-full left-1/2 z-40 mb-2 -translate-x-1/2 whitespace-nowrap',
            'rounded bg-surface-muted px-2 py-1 text-xs text-text shadow',
            className,
          )}
        >
          {content}
        </span>
      )}
    </span>
  );
};

export default Tooltip;