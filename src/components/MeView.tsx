import { ChevronRight } from 'lucide-react';
import React, { useRef } from 'react';
import { TITLES } from '../data/navigation';
import type { MainTabId } from '../types/studio';
import { displayName } from './AccountMenu';
import { useAuth } from './AuthProvider';
import { InstallHelp } from './InstallHelp';

interface MeViewProps {
  onNavigateTab: (tab: MainTabId) => void;
  onOpenAccount: () => void;
  totalSpentNok: number;
  cloudSaved: boolean;
  serverPinProtected: boolean;
  serverPinUnlocked: boolean;
  onExportLibrary: () => void;
  onImportLibrary: (file: File) => void;
}

const Row: React.FC<{ label: string; hint?: string; onClick: () => void }> = ({ label, hint, onClick }) => (
  <li>
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-white/[0.04]"
    >
      <span>
        <span className="block text-base font-medium text-white">{label}</span>
        {hint && <span className="block text-sm text-zinc-400">{hint}</span>}
      </span>
      <ChevronRight aria-hidden className="w-5 h-5 shrink-0 text-zinc-400" />
    </button>
  </li>
);

const listClass = 'divide-y divide-white/[0.07] overflow-hidden rounded-2xl bg-[#141824]';

export const MeView: React.FC<MeViewProps> = ({
  onNavigateTab,
  onOpenAccount,
  totalSpentNok,
  cloudSaved,
  serverPinProtected,
  serverPinUnlocked,
  onExportLibrary,
  onImportLibrary,
}) => {
  const { enabled, user } = useAuth();
  const importRef = useRef<HTMLInputElement>(null);

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-6 lg:py-10">
      <ul className={listClass}>
        {enabled && (
          <Row
            label={user ? displayName(user) : 'Logg inn'}
            hint={user ? 'Konto og utlogging' : 'Da følger bildene med på alle enheter'}
            onClick={onOpenAccount}
          />
        )}
        <Row label={TITLES.help} hint="Slik bruker du appen, og meld fra om feil" onClick={() => onNavigateTab('help')} />
        <Row
          label={TITLES.usage}
          hint={totalSpentNok > 0 ? `${totalSpentNok.toFixed(2).replace('.', ',')} kr brukt` : 'Ingenting brukt ennå'}
          onClick={() => onNavigateTab('usage')}
        />
      </ul>

      <InstallHelp />

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">Sikkerhetskopi</h2>
        <p className="text-sm text-zinc-400">
          {cloudSaved
            ? 'Bildene ligger i kontoen din. Du kan også lagre en kopi av alt i én fil.'
            : 'Bildene ligger bare i denne nettleseren. Lagre en kopi av alt i én fil, så mister du dem ikke.'}
        </p>
        <div className="flex gap-3">
          <button type="button" onClick={onExportLibrary} className="flex-1 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium text-white hover:bg-white/15">
            Lagre kopi
          </button>
          <button type="button" onClick={() => importRef.current?.click()} className="flex-1 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium text-white hover:bg-white/15">
            Hent inn kopi
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onImportLibrary(file);
            }}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">For viderekomne</h2>
        <ul className={listClass}>
          <Row
            label={TITLES.economy}
            hint={
              serverPinProtected
                ? serverPinUnlocked ? 'Koden er lagt inn' : 'Legg inn koden for å bruke betalte modeller'
                : 'Bruk betalte modeller med egen nøkkel'
            }
            onClick={() => onNavigateTab('economy')}
          />
          <Row label={TITLES.guide} hint="Hva hver modell er god til" onClick={() => onNavigateTab('guide')} />
          <Row label={TITLES.overview} hint="Alle funksjonene, steg for steg" onClick={() => onNavigateTab('overview')} />
          <Row label={TITLES.graph} hint="Hva som skjer med teksten din" onClick={() => onNavigateTab('graph')} />
          <Row label={TITLES.trial} hint="Se hvor ofte appen gjør det du ber om" onClick={() => onNavigateTab('trial')} />
        </ul>
      </section>
    </main>
  );
};
