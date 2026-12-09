import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from './cn';

export type BadgeVariant = 'neutral' | 'mono' | 'success' | 'warning' | 'info' | 'price';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variants: Record<BadgeVariant, string> = {
  neutral: 'bg-white/[0.07] text-zinc-300 border-white/10',
  mono: 'bg-black/40 text-zinc-300 border-white/10 font-mono',
  success: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  warning: 'bg-amber-500/15 text-amber-300 border-amber-400/40 uppercase tracking-wide',
  info: 'bg-indigo-500/15 text-indigo-200 border-indigo-400/30',
  price: 'bg-emerald-500/10 text-emerald-300 border-emerald-400/25 font-mono tabular-nums',
};

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { variant = 'neutral', className, ...rest },
  ref,
) {
  return (
    <span
      ref={ref}
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-none',
        variants[variant],
        className,
      )}
      {...rest}
    />
  );
});
