import * as React from 'react';
import { cn } from '../../lib/utils';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'ghost' | 'outline' | 'destructive';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', type = 'button', ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      default: 'bg-[#E3E3E3] text-[#131314] hover:bg-white',
      secondary: 'bg-[#242629] text-[#E3E3E3] hover:bg-[#2E3136]',
      ghost: 'text-[#9AA0A6] hover:bg-[#242629] hover:text-[#F1F3F4]',
      outline: 'border border-white/10 bg-[#1B1C1E] text-[#E3E3E3] hover:bg-[#242629]',
      destructive: 'bg-[#3A2224] text-[#F2B8B5] hover:bg-[#492B2D]',
    };
    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      default: 'h-9 px-4 text-xs',
      sm: 'h-8 px-3 text-xs',
      lg: 'h-10 px-5 text-sm',
      icon: 'h-8 w-8 p-0',
    };
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 rounded-full font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8C7FA] disabled:pointer-events-none disabled:opacity-40',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
