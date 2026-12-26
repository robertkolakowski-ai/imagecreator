import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import type { SharedKeyStatus } from '@agents/accountKeys';
import { formatOre } from '@agents/studio-graph/imageModels';
import { supabase } from '../services/supabase';

type Member = { name: string; used_ore: number };

const START_LIMIT_KR = 50;
const buttonClass = 'px-4 py-2.5 rounded-xl text-xs font-semibold transition disabled:opacity-50';

/** Eieren slår deling av fal.ai-nøkkelen av og på. De andre ser hvor mye de har brukt. */
export const KeySharing: React.FC<{ usesSharedKey: boolean; ownsKey: boolean }> = ({ usesSharedKey, ownsKey }) => {
  const [status, setStatus] = useState<SharedKeyStatus | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [limitKr, setLimitKr] = useState(String(START_LIMIT_KR));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; failed?: boolean } | null>(null);

  const load = async () => {
    const { data } = await supabase!.rpc('shared_key_status');
    const next = data as SharedKeyStatus | null;
    setStatus(next);
    if (!next?.isOwner) return;
    setLimitKr(String(next.limitOre / 100));
    const { data: rows } = await supabase!.rpc('key_sharing_members');
    setMembers((rows as Member[] | null) ?? []);
  };

  useEffect(() => {
    if (supabase) void load();
  }, [ownsKey, usesSharedKey]);

  if (!status) return null;

  if (!status.isOwner) {
    if (!usesSharedKey) return null;
    return (
      <p className="studio-surface rounded-2xl p-5 text-sm text-zinc-200">
        Du bruker en delt fal.ai-nøkkel. Du har brukt {formatOre(status.usedOre)} av {formatOre(status.limitOre)} denne måneden.
      </p>
    );
  }

  const limit = Number(limitKr.replace(',', '.'));
  const limitValid = limitKr.trim() !== '' && limit >= 0 && limit <= 10000;

  const save = async (enabled: boolean) => {
    setBusy(true);
    setMessage(null);
    const { error } = await supabase!.rpc('set_key_sharing', { new_enabled: enabled, new_limit_ore: Math.round(limit * 100) });
    if (error) setMessage({ text: 'Fikk ikke lagret. Prøv igjen.', failed: true });
    else {
      await load();
      setMessage({ text: enabled ? 'Lagret. Nøkkelen er delt.' : 'Lagret. Nøkkelen er ikke delt.' });
    }
    setBusy(false);
  };

  return (
    <section aria-labelledby="key-sharing-title" className="studio-surface rounded-2xl p-6 space-y-4">
      <div className="flex items-start gap-2.5">
        <Users className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <div>
          <h2 id="key-sharing-title" className="text-base font-semibold text-white">Del fal.ai-nøkkelen med familie og venner</h2>
          <p className="text-xs text-zinc-300 mt-1 max-w-2xl leading-relaxed">
            {status.enabled ? 'Nøkkelen er delt.' : 'Nøkkelen er ikke delt.'} De du har godkjent, kan bruke den uten å se den. Du betaler for det de lager, opp til grensen per person.
          </p>
        </div>
      </div>

      {!ownsKey && <p className="text-xs text-amber-300">Lagre fal.ai-nøkkelen din på kontoen først.</p>}

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void save(status.enabled);
        }}
      >
        <label className="text-xs text-zinc-300 space-y-1">
          <span className="block">Grense per person i måneden (kr)</span>
          <input
            type="text"
            inputMode="decimal"
            value={limitKr}
            onChange={(e) => setLimitKr(e.target.value)}
            aria-invalid={!limitValid}
            className="w-32 bg-[#090B11] border border-white/[0.08] rounded-xl px-3.5 py-2 text-sm text-zinc-100"
          />
        </label>
        <button type="submit" disabled={busy || !limitValid} className={`${buttonClass} bg-white/10 hover:bg-white/15 text-white`}>
          Lagre grensen
        </button>
        <button
          type="button"
          disabled={busy || !limitValid || (!status.enabled && !ownsKey)}
          onClick={() => void save(!status.enabled)}
          className={`${buttonClass} text-white ${status.enabled ? 'bg-rose-600 hover:bg-rose-500' : 'bg-indigo-600 hover:bg-indigo-500'}`}
        >
          {status.enabled ? 'Slutt å dele' : 'Del nøkkelen'}
        </button>
      </form>
      {!limitValid && <p className="text-xs text-amber-300">Skriv et beløp fra 0 til 10 000 kr.</p>}
      {message && <p role="status" className={`text-xs ${message.failed ? 'text-amber-300' : 'text-emerald-400'}`}>{message.text}</p>}

      {members.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-white mb-1">Brukt denne måneden</h3>
          <ul className="text-xs text-zinc-300 divide-y divide-white/[0.06] max-w-md">
            {members.map((m) => (
              <li key={m.name} className="flex justify-between gap-4 py-2">
                <span className="truncate">{m.name}</span>
                <span className="font-mono shrink-0">{formatOre(m.used_ore)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
