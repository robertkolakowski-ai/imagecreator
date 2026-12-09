/** Minimal class-name joiner (no dependencies). Falsy values are dropped. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/** Shared focus ring (matches the global :focus-visible indigo ring). */
export const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07080C]';

/** Coarse-pointer (touch) minimum target size. */
export const touchMin = '[@media(pointer:coarse)]:min-h-[44px]';
