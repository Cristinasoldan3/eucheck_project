import * as React from 'react';
import { cn } from '@/components/lib/utils';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'ghost' | 'emerald';
  size?: 'default' | 'sm' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    const variants: Record<string, string> = {
      default:
        'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/25',
      secondary:
        'bg-slate-900/90 text-slate-200 border border-slate-800 hover:bg-slate-800 hover:text-white',
      outline:
        'border border-slate-700/80 bg-transparent text-slate-200 hover:bg-slate-800/70',
      ghost: 'text-slate-400 hover:text-white hover:bg-slate-800/50',
      emerald:
        'bg-emerald-600 text-white hover:bg-emerald-500 shadow-lg shadow-emerald-600/20',
    };

    const sizes: Record<string, string> = {
      default: 'h-10 px-4 py-2 text-sm rounded-xl',
      sm: 'h-8 px-3 text-xs rounded-xl',
      lg: 'h-11 px-6 text-sm rounded-xl',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-2 font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';