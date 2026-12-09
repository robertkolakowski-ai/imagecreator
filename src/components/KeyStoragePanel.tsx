import React, { useState } from 'react';
import { HardDrive, KeyRound, Timer, Trash2 } from 'lucide-react';
import { keyStorageStatusLabel } from '../services/apiKeyStorage';
import { MIN_PASSPHRASE_LENGTH, VaultError } from '../services/keyVault';
import type { ApiKeyStorage } from '../services/useApiKeyStorage';

/** Valg for hvor API-nøklene lagres (enhet / bare økten) og valgfri passfrase-kryptering. */
export const KeyStoragePanel: React.FC<{ keyStorage: ApiKeyStorage }> = ({ keyStorage }) => {
  const { mode, encrypted, locked } = keyStorage;
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [encOpen, setEncOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmForget, setConfirmForget] = useState(false);

  const enable = async () => {
    setError(null);
    if (pass.length < MIN_PASSPHRASE_LENGTH) {
      setError(`Passfrasen må være minst ${MIN_PASSPHRASE_LENGTH} tegn.`);
      return;
    }
    if (pass !== pass2) {
      setError('Passfrasene er ikke like.');
      return;
    }
    setBusy(true);
    try {
      await keyStorage.enableEncryption(pass);
      setPass('');
      setPass2('');
      setEncOpen(false);
    } catch (err) {
      setError(err instanceof VaultError ? err.message : 'Kunne ikke slå på passfrase.');
    } finally {
      setBusy(false);
    }
  };

  const radio = (
    value: 'device' | 'session',
    title: string,
    text: string,
    icon: React.ReactNode
  ) => (
    <label
      className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
        mode === value
          ? 'bg-indigo-500/15 border-indigo-400/50'
          : 'bg-[#10131D] border-white/[0.08] hover:border-white/20'
      } ${locked ? 'opacity-60 cursor-not-allowed' : ''}`}
    >
      <input
        type="radio"
        name="key-storage-mode"
        value={value}
        checked={mode === value}
        disabled={locked}
        onChange={() => keyStorage.setMode(value)}
        className="mt-0.5 accent-indigo-500"
      />
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
          {icon}
          {title}
        </span>
        <span className="block text-[11px] text-zinc-400 leading-snug mt-0.5">{text}</span>
      </span>
    </label>
  );

  return (
    <fieldset className="p-4 rounded-2xl bg-[#090B11] border border-white/[0.08] space-y-3">
      <legend className="px-1 text-xs font-semibold text-white flex items-center gap-1.5">
        <KeyRound className="w-3.5 h-3.5 text-indigo-400" aria-hidden="true" />
        Lagring av nøklene
      </legend>

      <div className="grid sm:grid-cols-2 gap-2">
        {radio(
          'device',
          'Husk nøklene på denne enheten',
          'Nøklene blir liggende i denne nettleseren og er klare neste gang du åpner appen.',
          <HardDrive className="w-3.5 h-3.5 text-indigo-300" aria-hidden="true" />
        )}
        {radio(
          'session',
          'Bare denne økten',
          'Nøklene slettes når du lukker fanen. Det blir ingen kopi igjen på enheten.',
          <Timer className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
        )}
      </div>

      {mode === 'device' && !locked && (
        <div className="space-y-2">
          {encrypted ? (
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-300">
              <span>
                Den lagrede kopien er beskyttet med passfrase. Passfrasen lagres aldri, så du må
                skrive den inn hver gang du åpner appen.
              </span>
              <button
                type="button"
                onClick={() => void keyStorage.disableEncryption()}
                className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-xs [@media(pointer:coarse)]:min-h-[44px]"
              >
                Fjern passfrase
              </button>
            </div>
          ) : encOpen ? (
            // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Enter bobler opp fra passfrase-feltene; selve gruppen er ikke interaktiv
            <div
              role="group"
              aria-label="Slå på passfrase"
              className="flex flex-wrap items-end gap-2"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void enable();
                }
              }}
            >
              <div>
                <label htmlFor="key-pass-1" className="block text-[11px] text-zinc-400 mb-1">
                  Ny passfrase (minst {MIN_PASSPHRASE_LENGTH} tegn)
                </label>
                <input
                  id="key-pass-1"
                  type="password"
                  autoComplete="new-password"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  className="bg-[#111420] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-zinc-100 w-52"
                />
              </div>
              <div>
                <label htmlFor="key-pass-2" className="block text-[11px] text-zinc-400 mb-1">
                  Gjenta passfrasen
                </label>
                <input
                  id="key-pass-2"
                  type="password"
                  autoComplete="new-password"
                  value={pass2}
                  onChange={(e) => setPass2(e.target.value)}
                  className="bg-[#111420] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-zinc-100 w-52"
                />
              </div>
              <button
                type="button"
                onClick={() => void enable()}
                disabled={busy}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold [@media(pointer:coarse)]:min-h-[44px]"
              >
                {busy ? 'Beskytter…' : 'Slå på passfrase'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEncOpen(false);
                  setError(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-white/[0.06] text-zinc-300 text-xs [@media(pointer:coarse)]:min-h-[44px]"
              >
                Avbryt
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEncOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-xs [@media(pointer:coarse)]:min-h-[44px]"
            >
              Beskytt den lagrede kopien med passfrase (valgfritt)
            </button>
          )}
          {error && (
            <p role="alert" className="text-xs text-rose-300">
              {error}
            </p>
          )}
          {keyStorage.storageError && (
            <p role="alert" className="text-xs text-amber-300">
              {keyStorage.storageError}
            </p>
          )}
        </div>
      )}

      {locked && (
        <p className="text-[11px] text-amber-200">
          Nøklene er låst. Lås dem opp øverst på siden før du endrer lagringen.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/[0.06]">
        <span className="text-[11px] text-zinc-400">
          Status:{' '}
          <span className="text-zinc-200 font-mono">{keyStorageStatusLabel(mode, encrypted)}</span>
        </span>
        {confirmForget ? (
          <span className="flex items-center gap-2 text-[11px] text-zinc-300">
            Slette alle lagrede nøkler?
            <button
              type="button"
              onClick={() => {
                keyStorage.forget();
                setConfirmForget(false);
                setEncOpen(false);
              }}
              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold [@media(pointer:coarse)]:min-h-[44px]"
            >
              Ja, glem nøklene
            </button>
            <button
              type="button"
              onClick={() => setConfirmForget(false)}
              className="px-2.5 py-1 rounded-lg bg-white/10 text-zinc-200 text-xs [@media(pointer:coarse)]:min-h-[44px]"
            >
              Avbryt
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmForget(true)}
            className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-rose-500/20 text-zinc-300 hover:text-rose-200 text-xs flex items-center gap-1.5 [@media(pointer:coarse)]:min-h-[44px]"
          >
            <Trash2 className="w-3 h-3" aria-hidden="true" />
            Glem nøklene
          </button>
        )}
      </div>
    </fieldset>
  );
};
