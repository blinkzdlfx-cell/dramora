import * as React from 'react';
import { cn } from '../../lib/utils';

interface TooltipProps {
  label: string;
  children: React.ReactNode;
  className?: string;
}

export const Tooltip: React.FC<TooltipProps> = ({
  label,
  children,
  className,
}) => {
  return (
    <span className={cn('group relative inline-flex', className)} title={label}>
      {children}
    </span>
  );
};
