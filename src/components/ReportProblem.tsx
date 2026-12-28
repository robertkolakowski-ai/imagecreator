import React, { useState } from 'react';
import { buildReport } from '../services/errorReport';

const buttonClass = 'min-h-12 flex-1 rounded-xl px-4 text-base font-semibold text-white';

/** Lager en ferdig tekst som brukeren selv sender til den som passer på appen. */
export const ReportProblem: React.FC = () => {
  const [whatHappened, setWhatHappened] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const report = buildReport(whatHappened);
  const canShare = typeof navigator.share === 'function';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setStatus('Teksten er kopiert. Lim den inn i en melding til Robert.');
    } catch {
      setStatus('Teksten ble ikke kopiert. Åpne «Se hele teksten», og kopier den derfra.');
    }
  };

  const share = async () => {
    try {
      await navigator.share({ text: report });
    } catch (error) {
      // Brukeren lukket delingsarket. Andre feil faller tilbake til kopiering.
      if (!(error instanceof DOMException && error.name === 'AbortError')) await copy();
    }
  };

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold text-white">Meld fra om feil</h2>
      <div className="space-y-4 rounded-2xl bg-[#141824] p-4">
        <label className="block space-y-2">
          <span className="block text-base text-white">Hva skjedde?</span>
          <textarea
            rows={3}
            value={whatHappened}
            onChange={(e) => {
              setWhatHappened(e.target.value);
              setStatus(null);
            }}
            placeholder="For eksempel: Jeg trykket «Lag bilde», men det kom ikke noe bilde"
            className="w-full resize-none rounded-xl border border-white/10 bg-[#0D101A] p-3 text-base text-zinc-100 placeholder:text-zinc-400"
          />
        </label>
        <p className="text-sm text-zinc-300">
          Appen legger til opplysninger om telefonen og de siste feilene. Bildene, nøklene og kontoen din er ikke med.
          Ingenting sendes før du velger det selv.
        </p>
        <div className="flex gap-3">
          {canShare && (
            <button type="button" onClick={() => void share()} className={`${buttonClass} bg-indigo-600 hover:bg-indigo-500`}>
              Send til Robert
            </button>
          )}
          <button
            type="button"
            onClick={() => void copy()}
            className={`${buttonClass} ${canShare ? 'bg-white/10 hover:bg-white/15' : 'bg-indigo-600 hover:bg-indigo-500'}`}
          >
            Kopier teksten
          </button>
        </div>
        {status && <p role="status" className="text-sm text-zinc-200">{status}</p>}
        <details>
          <summary className="min-h-11 cursor-pointer py-2.5 text-sm text-indigo-300">Se hele teksten</summary>
          <pre className="whitespace-pre-wrap break-words rounded-xl bg-[#0D101A] p-3 text-sm text-zinc-300">{report}</pre>
        </details>
      </div>
    </section>
  );
};
