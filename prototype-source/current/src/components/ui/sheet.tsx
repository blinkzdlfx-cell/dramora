import React, { useEffect } from 'react';
import { cn } from '../../lib/utils';

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side?: 'left' | 'right' | 'bottom';
  ariaLabel?: string;
  children: React.ReactNode;
}

export const Sheet: React.FC<SheetProps> = ({
  open,
  onOpenChange,
  side = 'right',
  ariaLabel = 'Panel',
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const sideAlign =
    side === 'left'
      ? 'justify-start'
      : side === 'bottom'
      ? 'items-end justify-center'
      : 'justify-end';

  return (
    <div
      className={cn('fixed inset-0 z-50 flex', sideAlign)}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <div
        className={cn(
          'relative z-10 flex bg-[#18191B] text-[#E3E3E3] shadow-2xl',
          side === 'right' && 'h-full w-full max-w-4xl flex-col border-l border-white/10',
          side === 'left' && 'h-full w-[280px] max-w-[85vw] flex-col border-r border-white/10',
          side === 'bottom' && 'w-full max-h-[85vh] flex-col rounded-t-2xl border-t border-white/10 pb-[env(safe-area-inset-bottom)]'
        )}
      >
        {children}
      </div>
    </div>
  );
};
