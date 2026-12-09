import React, { useState } from 'react';
import { KeyRound, Trash2, Unlock } from 'lucide-react';
import { VaultError } from '../services/keyVault';
import type { ApiKeyStorage } from '../services/useApiKeyStorage';

/** Vises øverst når nøklene er lagret med passfrase og ikke er låst opp ennå. */
export const KeyUnlockBanner: React.FC<{ keyStorage: ApiKeyStorage }> = ({ keyStorage }) => {
  const [passphrase, setPassphrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmForget, setConfirmForget] = useState(false);

  if (!keyStorage.locked) return null;

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase || busy) return;
    setBusy(true);
    setError(null);
    try {
      await keyStorage.unlock(passphrase);
      setPassphrase('');
    } catch (err) {
      setError(
        err instanceof VaultError && err.code === 'wrong_passphrase'
          ? 'Feil passfrase. Prøv igjen.'
          : err instanceof VaultError
            ? err.message
            : 'Kunne ikke låse opp nøklene.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-label="Lås opp lagrede nøkler"
      className="border-b border-amber-400/25 bg-amber-500/[0.07] px-4 py-3"
    >
      <form
        onSubmit={handleUnlock}
        className="max-w-6xl mx-auto flex flex-wrap items-end gap-3"
      >
        <div className="flex items-center gap-2 text-xs text-amber-100 min-w-[16rem] flex-1">
          <KeyRound className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">API-nøklene dine er låst med passfrase</p>
            <p className="text-[11px] text-amber-200/80">
              Skriv passfrasen for å bruke dem. Passfrasen lagres aldri, og nøklene ligger bare i minnet etter opplåsing.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="key-unlock-pass" className="text-[11px] text-amber-200">
            Passfrase
          </label>
          <input
            id="key-unlock-pass"
            type="password"
            autoComplete="current-password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'key-unlock-error' : undefined}
            className="bg-[#090B11] border border-white/15 rounded-lg px-3 py-1.5 text-xs text-zinc-100 w-56 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70"
          />
        </div>
        <button
          type="submit"
          disabled={!passphrase || busy}
          className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black text-xs font-semibold flex items-center gap-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200 [@media(pointer:coarse)]:min-h-[44px]"
        >
          <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
          {busy ? 'Låser opp…' : 'Lås opp'}
        </button>
        {confirmForget ? (
          <span className="flex items-center gap-2 text-[11px] text-amber-100">
            Slette de lagrede nøklene for godt?
            <button
              type="button"
              onClick={() => {
                keyStorage.forget();
                setConfirmForget(false);
              }}
              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold [@media(pointer:coarse)]:min-h-[44px]"
            >
              Ja, glem nøklene
            </button>
            <button
              type="button"
              onClick={() => setConfirmForget(false)}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-200 text-xs [@media(pointer:coarse)]:min-h-[44px]"
            >
              Avbryt
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmForget(true)}
            className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-xs flex items-center gap-1.5 [@media(pointer:coarse)]:min-h-[44px]"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Glem nøklene
          </button>
        )}
        {error && (
          <p id="key-unlock-error" role="alert" className="basis-full text-xs text-rose-300">
            {error}
          </p>
        )}
      </form>
    </section>
  );
};
