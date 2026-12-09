import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn, focusRing } from './cn';

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> {
  /** Selected state -> aria-pressed */
  pressed: boolean;
}

export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  { pressed, className, type = 'button', ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-pressed={pressed}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition',
        '[@media(pointer:coarse)]:min-h-[44px] disabled:opacity-50 disabled:cursor-not-allowed',
        pressed
          ? 'bg-indigo-600 border-indigo-400/60 text-white'
          : 'bg-white/[0.04] border-white/[0.1] text-zinc-300 hover:bg-white/[0.09] hover:text-white',
        focusRing,
        className
      )}
      {...rest}
    />
  );
});
