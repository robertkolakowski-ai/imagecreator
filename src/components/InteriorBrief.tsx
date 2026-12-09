import React, { useState } from 'react';
import { buildInteriorBrief, EMPTY_INTERIOR_CHOICES, INTERIOR_FIELDS, InteriorChoices } from '../services/interiorBrief';

export function InteriorBrief({ onApply }: { onApply: (prompt: string) => void }) {
  const [choices, setChoices] = useState<InteriorChoices>({ ...EMPTY_INTERIOR_CHOICES });
  const brief = buildInteriorBrief(choices);
  return (
    <details className="rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.04] p-4 text-sm text-zinc-200">
      <summary className="cursor-pointer font-semibold text-cyan-200">Interiørguide · bygg en rombrief</summary>
      <p className="mt-2 text-xs text-zinc-400">Velg bare det du vil styre. Knappen erstatter prompten, fjerner eventuelt referansebilde og setter objektiv og lys til auto. Rediger teksten fritt etterpå.</p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {INTERIOR_FIELDS.map(({ key, label, options }) => (
          <label key={key} className="space-y-1 text-xs text-zinc-300">
            <span className="block">{label}</span>
            <select value={choices[key]} onChange={(event) => setChoices((prev) => ({ ...prev, [key]: event.target.value }))} className="w-full rounded-lg border border-white/10 bg-[#10131D] px-3 py-2 text-zinc-100">
              <option value="">Ikke valgt</option>
              {options.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        ))}
      </div>
      <p className="mt-3 break-words text-xs text-zinc-300" aria-live="polite">{brief || 'Ingen valg ennå.'}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={!brief} onClick={() => onApply(brief)} className="rounded-lg bg-cyan-700 px-3 py-2 text-xs font-medium text-white hover:bg-cyan-600 disabled:opacity-40">Erstatt prompt med brief</button>
        <button type="button" onClick={() => setChoices({ ...EMPTY_INTERIOR_CHOICES })} className="rounded-lg border border-white/10 px-3 py-2 text-xs hover:bg-white/10">Nullstill valg</button>
      </div>
    </details>
  );
}
