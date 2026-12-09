import type { ButtonSize, ButtonVariant } from './Button';

export const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-indigo-600 hover:bg-indigo-500 text-white',
  secondary: 'bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-zinc-100',
  ghost: 'bg-transparent hover:bg-white/[0.07] text-zinc-300 hover:text-white',
  danger: 'bg-red-600/90 hover:bg-red-500 text-white',
  accent: 'bg-cyan-600 hover:bg-cyan-500 text-white',
};

export const buttonSizes: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-3.5 py-2 text-sm gap-2',
  lg: 'px-5 py-2.5 text-sm gap-2',
};
