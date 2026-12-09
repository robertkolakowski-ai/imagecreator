import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn, focusRing } from './cn';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  /** Visible title; also the accessible name (aria-labelledby). */
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** 'center' = modal dialog, 'bottom' = bottom sheet (mobile menus). Default 'center'. */
  placement?: 'center' | 'bottom';
  /** Close on backdrop click. Default true. */
  closeOnBackdrop?: boolean;
  className?: string;
}

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  placement = 'center',
  closeOnBackdrop = true,
  className,
}: DialogProps) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel)?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const a = items[0];
      const z = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === a || active === panel)) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && active === z) {
        e.preventDefault();
        a.focus();
      } else if (!panel.contains(active)) {
        e.preventDefault();
        a.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
      trigger?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-[60] flex',
        placement === 'center' ? 'items-center justify-center p-4' : 'items-end'
      )}
      role="presentation"
    >
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        aria-hidden="true"
        onClick={closeOnBackdrop ? onClose : undefined}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          'relative w-full border border-white/10 bg-[#0B0E16] shadow-2xl outline-none flex flex-col max-h-[90vh]',
          placement === 'center'
            ? 'max-w-lg rounded-2xl'
            : 'rounded-t-2xl pb-[env(safe-area-inset-bottom)]',
          className
        )}
      >
        <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2">
          <div>
            <h2 id={titleId} className="text-sm font-semibold text-zinc-100">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-xs text-zinc-400">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Lukk"
            className={cn(
              'p-2 -m-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.08]',
              '[@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:min-h-[44px] inline-flex items-center justify-center',
              focusRing
            )}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <div className="px-4 pb-4 overflow-y-auto text-sm text-zinc-300">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 px-4 py-3 border-t border-white/[0.07]">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

/** Bottom sheet: Dialog with placement="bottom". */
export function Sheet(props: Omit<DialogProps, 'placement'>) {
  return <Dialog {...props} placement="bottom" />;
}
