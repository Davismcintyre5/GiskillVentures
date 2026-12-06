import { useState, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface AccordionItem {
  title: string;
  content: ReactNode;
}

export interface AccordionProps {
  items: AccordionItem[];
  className?: string;
}

export const Accordion = ({ items, className }: AccordionProps) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className={cn('divide-y divide-border rounded border border-border', className)}>
      {items.map((item, i) => (
        <div key={i}>
          <button
            type="button"
            className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-text hover:bg-surface-muted"
            onClick={() => setOpenIndex(openIndex === i ? null : i)}
          >
            {item.title}
            <span className="text-text-muted">{openIndex === i ? '−' : '+'}</span>
          </button>
          {openIndex === i && (
            <div className="border-t border-border px-4 py-3 text-sm text-text">
              {item.content}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default Accordion;