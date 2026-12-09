import React from 'react';
import { Upload } from 'lucide-react';

interface Props {
  onPickFile: () => void;
}

/** Tom tilstand: eksempelbilder er ikke brukerens eget foto. */
export const EmptyUploadState: React.FC<Props> = ({ onPickFile }) => {
  return (
    <div className="rounded-2xl bg-[#0D101A] border border-dashed border-indigo-400/40 p-8 sm:p-12 flex flex-col items-center text-center gap-4 min-h-[320px] justify-center">
      <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 flex items-center justify-center">
        <Upload className="w-7 h-7 text-indigo-300" aria-hidden="true" />
      </div>
      <div className="space-y-1.5 max-w-sm">
        <h2 className="text-base font-semibold text-white">
          Last opp et bilde av deg selv for å starte
        </h2>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Velg et portrettfoto, så vises originalen side om side med arbeidsbildet mens du forbedrer
          det.
        </p>
      </div>
      <button
        type="button"
        onClick={() => onPickFile()}
        className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
      >
        <Upload className="w-4 h-4" aria-hidden="true" />
        Last opp foto
      </button>
    </div>
  );
};
