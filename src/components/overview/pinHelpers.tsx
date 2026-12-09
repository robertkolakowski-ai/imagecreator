import React from 'react';

interface PinBadgeProps {
  n: number;
  activePin: number;
  setPin: (n: number) => void;
  className?: string;
}

/** Nummerert markør på et illustrert skjermbilde. */
export const PinBadge: React.FC<PinBadgeProps> = ({ n, activePin, setPin, className = '' }) => {
  const isCurrent = activePin === n;
  return (
    <button
      type="button"
      onMouseEnter={() => setPin(n)}
      onClick={(e) => {
        e.stopPropagation();
        setPin(n);
      }}
      className={`w-6 h-6 rounded-full font-mono text-xs font-bold flex items-center justify-center transition-all shadow-lg z-20 ${
        isCurrent
          ? 'bg-indigo-500 text-white ring-4 ring-indigo-400/50 scale-110'
          : 'bg-zinc-900/95 text-indigo-200 border border-indigo-400/60 hover:scale-105'
      } ${className}`}
      title={`Klikk for å fremheve punkt ${n}`}
      aria-label={`Fremhev punkt ${n}`}
      aria-pressed={isCurrent}
    >
      {n}
    </button>
  );
};

export const ringClass = (activePin: number, n: number) =>
  activePin === n
    ? 'ring-2 ring-indigo-400 shadow-[0_0_24px_rgba(99,102,241,0.35)] bg-indigo-500/[0.06]'
    : 'border border-white/[0.08]';
