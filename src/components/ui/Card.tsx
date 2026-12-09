import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from './cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Padding preset. Default 'md' (p-4). */
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const pads = { none: '', sm: 'p-3', md: 'p-4', lg: 'p-6' } as const;

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { padding = 'md', className, ...rest },
  ref
) {
  return (
    <div
      ref={ref}
      className={cn('studio-surface rounded-2xl', pads[padding], className)}
      {...rest}
    />
  );
});

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function CardHeader({ className, ...rest }, ref) {
    return (
      <div
        ref={ref}
        className={cn('flex items-center justify-between gap-3 mb-3', className)}
        {...rest}
      />
    );
  }
);

export interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: 'h2' | 'h3' | 'h4';
}

export const CardTitle = forwardRef<HTMLHeadingElement, CardTitleProps>(function CardTitle(
  { as: Tag = 'h3', className, ...rest },
  ref
) {
  return (
    <Tag ref={ref} className={cn('text-sm font-semibold text-zinc-100', className)} {...rest} />
  );
});
