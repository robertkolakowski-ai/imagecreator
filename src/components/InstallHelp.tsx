import { Plus, Share } from 'lucide-react';
import React from 'react';
import { isAppleMobile, isInstalledApp, useInstallPrompt } from '../services/installApp';

export const InstallHelp: React.FC = () => {
  const install = useInstallPrompt();
  if (isInstalledApp()) return null;
  return (
    <section className="rounded-2xl bg-indigo-500/15 p-4 space-y-3">
      <h3 className="text-base font-semibold text-white">Legg appen på hjemskjermen</h3>
      {install ? (
        <button
          type="button"
          onClick={() => void install()}
          className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-base font-semibold text-white"
        >
          Installer appen
        </button>
      ) : isAppleMobile() ? (
        <ol className="space-y-2 text-sm text-zinc-200 list-decimal pl-5">
          <li>
            Trykk på Del <Share aria-hidden className="inline w-4 h-4 -mt-1" /> i nettleseren. I Safari kan den ligge bak de tre prikkene.
          </li>
          <li>
            Velg «Legg til på Hjem-skjerm» <Plus aria-hidden className="inline w-4 h-4 -mt-0.5" />
          </li>
          <li>Trykk «Legg til»</li>
        </ol>
      ) : (
        <p className="text-sm text-zinc-200">
          Åpne menyen i nettleseren, og velg «Installer app» eller «Legg til på startsiden».
        </p>
      )}
      <p className="text-sm text-zinc-300">
        Bilder du har laget uten å logge inn, blir ikke alltid med over i den installerte appen.
      </p>
    </section>
  );
};
