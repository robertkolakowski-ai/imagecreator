export const ringClass = (activePin: number, n: number) =>
  activePin === n
    ? 'ring-2 ring-indigo-400 shadow-[0_0_24px_rgba(99,102,241,0.35)] bg-indigo-500/[0.06]'
    : 'border border-white/[0.08]';
