import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn, focusRing } from './cn';

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-label' | 'children'
> {
  /** Required: icon-only buttons need an accessible name. */
  'aria-label': string;
  icon: ReactNode;
  /** Toggle state -> aria-pressed */
  pressed?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const sizes = { sm: 'w-8 h-8', md: 'w-9 h-9', lg: 'w-11 h-11' } as const;

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon, pressed, size = 'md', className, type = 'button', ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-pressed={pressed}
      className={cn(
        'inline-flex items-center justify-center rounded-lg transition',
        'text-zinc-300 hover:text-white hover:bg-white/[0.08] disabled:opacity-50 disabled:cursor-not-allowed',
        '[@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:min-h-[44px]',
        pressed && 'bg-indigo-500/20 text-white',
        focusRing,
        sizes[size],
        className
      )}
      {...rest}
    >
      <span aria-hidden="true" className="inline-flex">
        {icon}
      </span>
    </button>
  );
});
