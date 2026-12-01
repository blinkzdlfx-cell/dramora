import * as React from 'react';
import { cn } from '../../lib/utils';

interface TabsProps {
  value: string;
  onValueChange: (val: string) => void;
  items: Array<{ id: string; label: string; count?: number }>;
  ariaLabel?: string;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  value,
  onValueChange,
  items,
  ariaLabel = 'Sections',
  className,
}) => {
  return (
    <div
      className={cn(
        'flex items-center gap-1 overflow-x-auto border-b border-white/[0.06] pb-3',
        className
      )}
      role="tablist"
      aria-label={ariaLabel}
    >
      {items.map((item) => {
        const active = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onValueChange(item.id)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8C7FA]',
              active
                ? 'bg-[#282A2C] text-[#F1F3F4]'
                : 'text-[#9AA0A6] hover:bg-[#1B1C1E] hover:text-[#E3E3E3]'
            )}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span className="ml-1.5 text-[11px] text-[#80868B] tabular-nums">
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
