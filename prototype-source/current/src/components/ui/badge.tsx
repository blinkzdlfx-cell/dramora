import * as React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'accent' | 'success' | 'warning' | 'danger' | 'outline';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  ...props
}) => {
  const variants: Record<NonNullable<BadgeProps['variant']>, string> = {
    default: 'bg-[#282A2C] text-[#C4C7C5]',
    accent: 'bg-[#1F2D42] text-[#A8C7FA]',
    success: 'bg-[#192A20] text-[#81C995]',
    warning: 'bg-[#2D2516] text-[#F4C46D]',
    danger: 'bg-[#331B1E] text-[#F2B8B5]',
    outline: 'border border-white/15 text-[#9AA0A6]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
        variants[variant],
        className
      )}
      {...props}
    />
  );
};
