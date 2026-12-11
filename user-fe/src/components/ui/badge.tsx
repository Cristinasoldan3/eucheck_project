import * as React from 'react';
import { cn } from '../lib/utils';



export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'indigo' | 'emerald' | 'amber' | 'purple' | 'rose';
}

export function Badge({
  className,
  variant = 'default',
  ...props
  
}: BadgeProps) {
  const variants: Record<string, string> = {
    default: 'bg-slate-800/90 text-slate-200 border-slate-700/80',
    indigo: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    purple: 'bg-purple-500/15 text-purple-300 border-purple-500/25',
    rose: 'bg-rose-500/15 text-rose-400 border-rose-500/25',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider',
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}