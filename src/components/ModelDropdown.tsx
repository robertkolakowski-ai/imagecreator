import { Check, ChevronDown, KeyRound } from 'lucide-react';
import React, { useEffect, useId, useRef, useState } from 'react';

export interface ModelOption<Id extends string> {
  id: Id;
  name: string;
  /** Kort råd om når modellen passer. */
  text: string;
  price: string;
  /** Om modellen brukes med nøkkelen fra fal.ai. */
  viaFal: boolean;
}

interface ModelDropdownProps<Id extends string> {
  value: Id;
  options: ModelOption<Id>[];
  /** Prisen for det som er valgt nå. */
  priceText: string;
  hasFalKey: boolean;
  onSelect: (id: Id) => void;
  footer?: (close: () => void) => React.ReactNode;
}

export const StepHeading: React.FC<{ step: number; children: React.ReactNode }> = ({ step, children }) => (
  <span className="flex items-center gap-2.5">
    <span
      aria-hidden
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-semibold text-indigo-200"
    >
      {step}
    </span>
    <span>{children}</span>
  </span>
);

/** Rullegardinen i steget «Velg modell», felles for bilde og video. */
export function ModelDropdown<Id extends string>({
  value,
  options,
  priceText,
  hasFalKey,
  onSelect,
  footer,
}: ModelDropdownProps<Id>) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const falId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const falOptions = options.filter((o) => o.viaFal);
  const selected = options.find((o) => o.id === value);

  // På PC ligger steget langt nede, så listen rulles fram når den åpnes.
  useEffect(() => {
    if (open && window.matchMedia('(min-width: 1024px)').matches) {
      listRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [open]);

  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      trigger.focus({ preventScroll: true });
      // Listen er lang på mobil. Uten dette blir valget liggende over skjermkanten.
      if (trigger.getBoundingClientRect().top < 80) trigger.scrollIntoView({ block: 'center' });
    });
  };

  const renderOption = (o: ModelOption<Id>) => (
    <li key={o.id}>
      <button
        type="button"
        aria-pressed={o.id === value}
        onClick={() => {
          onSelect(o.id);
          close();
        }}
        className={`flex w-full items-start gap-3 px-3.5 py-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-400 ${
          o.id === value ? 'bg-indigo-500/15' : 'hover:bg-white/[0.04]'
        }`}
      >
        <Check
          aria-hidden
          className={`mt-0.5 h-4 w-4 shrink-0 text-indigo-300 ${o.id === value ? '' : 'invisible'}`}
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="text-sm font-medium text-white">{o.name}</span>
            <span className="shrink-0 text-xs text-zinc-300">{o.price}</span>
          </span>
          <span className="mt-0.5 block text-xs leading-relaxed text-zinc-400">{o.text}</span>
        </span>
      </button>
    </li>
  );

  return (
    <div
      className="overflow-hidden rounded-xl border border-white/[0.12] bg-[#10131D]"
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') {
          e.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-12 w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-white/[0.03] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-400"
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="text-sm font-semibold text-white">
              <span className="sr-only">Modell: </span>
              {selected?.name}
            </span>
            <span className="shrink-0 text-sm text-zinc-300">{priceText}</span>
          </span>
          {!open && <span className="mt-0.5 block text-xs leading-relaxed text-zinc-400">{selected?.text}</span>}
        </span>
        <ChevronDown
          aria-hidden
          className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div ref={listRef} id={listId} className="motion-safe:animate-dropdown border-t border-white/[0.08]">
          <div className="lg:max-h-80 lg:overflow-y-auto">
            <ul>{options.filter((o) => !o.viaFal).map(renderOption)}</ul>
            {falOptions.length > 0 && (
              <>
                <div className="flex items-start gap-3 border-t border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5">
                  <KeyRound aria-hidden className={`mt-0.5 h-4 w-4 shrink-0 ${hasFalKey ? 'text-emerald-300' : 'text-amber-200'}`} />
                  <div>
                    <h4 id={falId} className="text-xs font-semibold text-white">
                      Modeller via fal.ai
                    </h4>
                    <p className={`text-xs ${hasFalKey ? 'text-zinc-400' : 'text-amber-200'}`}>
                      {hasFalKey ? 'Nøkkelen din gjelder for alle disse.' : 'Krever nøkkel. Samme nøkkel gjelder for alle.'}
                    </p>
                  </div>
                </div>
                <ul aria-labelledby={falId}>{falOptions.map(renderOption)}</ul>
              </>
            )}
          </div>
          {footer && <div className="border-t border-white/[0.08] px-3.5 py-2.5">{footer(close)}</div>}
        </div>
      )}
    </div>
  );
}
