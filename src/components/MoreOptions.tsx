import { ChevronDown } from 'lucide-react';
import React from 'react';

/** Sammenleggbar del for valg de fleste ikke trenger. Innholdet beholdes når den lukkes. */
export const MoreOptions: React.FC<{
  title: string;
  hint?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ title, hint, defaultOpen, children }) => (
  <details open={defaultOpen} className="group rounded-2xl bg-[#141824]">
    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
      <span className="max-w-[70%] shrink-0 text-sm font-semibold text-white">{title}</span>
      <span className="flex min-w-0 items-center gap-2 text-xs text-zinc-400">
        {hint && <span className="truncate">{hint}</span>}
        <ChevronDown aria-hidden className="w-4 h-4 shrink-0 transition group-open:rotate-180" />
      </span>
    </summary>
    <div className="space-y-4 px-4 pb-4">{children}</div>
  </details>
);
