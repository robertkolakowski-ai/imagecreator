import { X } from 'lucide-react';
import React from 'react';

interface ErrorNoticeProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  onClose?: () => void;
}

/** Kort feilmelding med «Prøv igjen». */
export const ErrorNotice = React.forwardRef<HTMLDivElement, ErrorNoticeProps>(({ title, message, onRetry, onClose }, ref) => (
  <div ref={ref} role="alert" className="flex w-full items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/85 py-3 pl-4 pr-2 text-sm text-rose-100">
    <div className="min-w-0 flex-1 space-y-2">
      {title && <p className="font-semibold text-white">{title}</p>}
      <p>{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="min-h-11 rounded-xl bg-white/15 px-4 font-semibold text-white hover:bg-white/25">
          Prøv igjen
        </button>
      )}
    </div>
    {onClose && (
      <button type="button" aria-label="Lukk" onClick={onClose} className="flex h-11 w-11 shrink-0 items-center justify-center text-rose-200 hover:text-white">
        <X aria-hidden className="h-5 w-5" />
      </button>
    )}
  </div>
));

export const CancelButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button type="button" onClick={onClick} className="mt-4 min-h-11 rounded-xl bg-white/15 px-6 text-sm font-semibold text-white hover:bg-white/25">
    Avbryt
  </button>
);
