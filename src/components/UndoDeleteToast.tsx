import React, { useEffect } from 'react';

const VISIBLE_MS = 10_000;

interface UndoDeleteToastProps {
  count: number;
  onUndo: () => void;
  onExpire: () => void;
}

/** Tiden starter på nytt hver gang et nytt bilde slettes. */
export const UndoDeleteToast: React.FC<UndoDeleteToastProps> = ({
  count,
  onUndo,
  onExpire,
}) => {
  useEffect(() => {
    if (count === 0) return;
    const timer = window.setTimeout(onExpire, VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [count, onExpire]);

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(1rem+var(--bottom-nav))] z-50 flex justify-center pointer-events-none"
    >
      {count > 0 && (
        <div className="pointer-events-auto flex items-center gap-4 rounded-xl bg-zinc-100 pl-4 pr-2 py-1 text-sm text-zinc-900 shadow-2xl">
          <span>
            {count === 1 ? 'Bildet er slettet' : `${count} bilder er slettet`}
          </span>
          <button
            type="button"
            onClick={onUndo}
            className="min-h-[44px] px-3 rounded-lg font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            Angre
          </button>
        </div>
      )}
    </div>
  );
};
