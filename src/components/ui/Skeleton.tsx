import type { HTMLAttributes } from 'react';
import { cn } from './cn';

/** Shimmer/pulse block. Decorative: hidden from assistive tech. Animation off under prefers-reduced-motion. */
export function Skeleton({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'rounded-md bg-white/[0.07] animate-pulse motion-reduce:animate-none',
        className
      )}
      {...rest}
    />
  );
}

export function SkeletonImage({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <Skeleton className={cn('aspect-square w-full rounded-xl', className)} {...rest} />;
}

export function SkeletonCard({
  className,
  lines = 2,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { lines?: number }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Laster"
      className={cn('studio-card rounded-2xl p-3 flex flex-col gap-3', className)}
      {...rest}
    >
      <SkeletonImage />
      <Skeleton className="h-3 w-2/3" />
      {Array.from({ length: Math.max(0, lines - 1) }, (_, i) => (
        <Skeleton key={i} className="h-3 w-1/2" />
      ))}
    </div>
  );
}
