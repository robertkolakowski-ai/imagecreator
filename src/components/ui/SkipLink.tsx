import { cn } from './cn';

export interface SkipLinkProps {
  /** id of the main content element, without '#'. Default 'main-content'. */
  targetId?: string;
  children?: string;
  className?: string;
}

/** Place first in <body>/app root; the target needs id and tabIndex={-1}. */
export function SkipLink({
  targetId = 'main-content',
  children = 'Hopp til innhold',
  className,
}: SkipLinkProps) {
  return (
    <a
      href={`#${targetId}`}
      className={cn(
        'sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100]',
        'focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white',
        'focus:outline-none focus:ring-2 focus:ring-white',
        className
      )}
    >
      {children}
    </a>
  );
}
