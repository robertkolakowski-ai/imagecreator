import React, { useState } from 'react';
import type { EditStep } from '../services/followUp';

const SHOWN = 3;

/** Det brukeren har bedt om til nå. Neste endring skrives rett under. */
export const EditConversation: React.FC<{ steps: EditStep[] }> = ({ steps }) => {
  const [showAll, setShowAll] = useState(false);
  if (steps.length === 0) return null;
  const shown = showAll ? steps : steps.slice(-SHOWN);
  return (
    <div className="space-y-2">
      {steps.length > SHOWN && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="min-h-11 text-sm text-zinc-300 underline underline-offset-4 hover:text-white"
        >
          {showAll ? 'Vis bare de siste' : `Vis alle ${steps.length} endringene`}
        </button>
      )}
      <ol aria-label="Endringer til nå" className="space-y-2">
        {shown.map((step) => (
          <li key={step.id} className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-[#232842] px-3.5 py-2 text-sm text-zinc-100">
            <p className="break-words">{step.typed}</p>
            {step.instruction !== step.typed && (
              <p className="mt-0.5 break-words text-xs text-zinc-300">Forstått som: {step.instruction}</p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
};
