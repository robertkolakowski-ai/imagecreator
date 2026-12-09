import React, { useEffect, useState } from 'react';
import { ProviderId } from '@agents/types';
import {
  Check,
  KeyRound,
  Lock,
  Settings,
  ShieldCheck,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { keyStorageStatusLabel } from '../services/apiKeyStorage';
import type { ApiKeyStorage } from '../services/useApiKeyStorage';
import { ProviderApiKeys, ServerBudget } from '../types/studio';
import { KeyStoragePanel } from './KeyStoragePanel';
import { Button } from './ui';
import { ApiKeySetupGuide } from './ApiKeySetupGuide';

interface EconomySettingsViewProps {
  apiKeys: ProviderApiKeys;
  onSaveApiKeys: (next: ProviderApiKeys) => void;
  totalSpentNok: number;
  sessionGenerations: number;
  onResetLedger: () => void;
  serverPinProtected?: boolean;
  serverPinUnlocked?: boolean;
  /** Serverens dagsbudsjett (fra /api/health), når tilgjengelig. */
  serverBudget?: ServerBudget | null;
  keyStorage: ApiKeyStorage;
}

function ServerBudgetMeter({ budget }: { budget: ServerBudget }) {
  const unlimited = budget.limitNok <= 0;
  const pct = unlimited ? 0 : Math.min(100, Math.round((budget.spentNok / budget.limitNok) * 100));
  const fmt = (n: number) => n.toFixed(2).replace('.', ',');
  return (
    <div className="p-4 rounded-2xl bg-[#090B11] border border-white/[0.08] space-y-2" data-testid="server-budget">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white">Serverens dagsbudsjett (betalte nøkler)</span>
        <span className="text-[11px] font-mono text-zinc-300">
          {unlimited
            ? `${fmt(budget.spentNok)} kr brukt i dag (ingen grense)`
            : `${fmt(budget.spentNok)} av ${fmt(budget.limitNok)} kr brukt i dag`}
        </span>
      </div>
      {!unlimited && (
        <div
          role="progressbar"
          aria-label="Brukt av serverens dagsbudsjett"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="h-2 rounded-full bg-white/[0.07] overflow-hidden"
        >
          <div
            className={`h-full rounded-full ${pct >= 90 ? 'bg-rose-400' : pct >= 70 ? 'bg-amber-400' : 'bg-emerald-400'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
      <p className="text-[11px] text-zinc-400">Nullstilles ved midnatt UTC. Når budsjettet er brukt opp, bruker appen gratis motorer eller dine egne nøkler.</p>
    </div>
  );
}

export const EconomySettingsView: React.FC<EconomySettingsViewProps> = ({
  apiKeys,
  onSaveApiKeys,
  totalSpentNok,
  sessionGenerations,
  onResetLedger,
  serverPinProtected = false,
  serverPinUnlocked = true,
  serverBudget = null,
  keyStorage,
}) => {
  const storageStatus = keyStorageStatusLabel(keyStorage.mode, keyStorage.encrypted);
  const [draftKeys, setDraftKeys] = useState<ProviderApiKeys>(apiKeys);
  const [monthlyImages, setMonthlyImages] = useState<number>(120);
  const [hdSharePercent, setHdSharePercent] = useState<number>(25);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setDraftKeys(apiKeys);
  }, [apiKeys]);

  // Kalkyle: Utkast à 0.04 kr, Studio HD à 0.38 kr
  const hdCount = Math.round((monthlyImages * hdSharePercent) / 100);
  const draftCount = monthlyImages - hdCount;
  const paygMonthlyNok = Number((draftCount * 0.04 + hdCount * 0.38).toFixed(2));
  const midjourneyNok = 330;
  const chatgptPlusNok = 260;
  const yearlySavingsVsMj = Math.max(
    0,
    Math.round((midjourneyNok - paygMonthlyNok) * 12)
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveApiKeys(draftKeys);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2400);
  };

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-6 space-y-6">
      {/* Sidehode: Tydelig samlet Innstillinger-, API-nøkkel- og Økonomiside */}
      <header className="studio-surface rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center">
            <Settings className="w-5 h-5 text-indigo-300" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white leading-tight">
              Innstillinger, API-nøkler & Økonomi
            </h1>
            <p className="text-xs text-zinc-400">
              Legg inn tjeneste-nøkler, lås appen med PIN, og følg ditt NOK-forbruk — atskilt fra selve bildeskapingen.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>{storageStatus}</span>
        </div>
      </header>

      {/* Økonomioversikt */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="studio-surface rounded-2xl p-5">
          <span className="text-[11px] font-mono uppercase text-zinc-400">
            Ditt totale forbruk i appen
          </span>
          <div className="text-2xl font-mono font-semibold text-emerald-400 mt-1">
            {totalSpentNok.toFixed(2).replace('.', ',')} kr
          </div>
          <div className="flex items-center justify-between mt-2 text-xs text-zinc-400">
            <span>{sessionGenerations} genererte bilder</span>
            {totalSpentNok > 0 && (
              <button
                onClick={onResetLedger}
                className="text-indigo-400 hover:underline [@media(pointer:coarse)]:min-h-[44px]"
              >
                Nullstill teller
              </button>
            )}
          </div>
        </div>

        <div className="studio-surface rounded-2xl p-5">
          <span className="text-[11px] font-mono uppercase text-zinc-400">
            Hurtigutkast (FLUX Schnell)
          </span>
          <div className="text-2xl font-mono font-semibold text-white mt-1">
            ~4 øre <span className="text-xs font-normal text-zinc-400">/ bilde</span>
          </div>
          <p className="text-xs text-zinc-400 mt-2">
            25 raske komposisjonstester koster kun ~1 krone totalt.
          </p>
        </div>

        <div className="studio-surface rounded-2xl p-5">
          <span className="text-[11px] font-mono uppercase text-zinc-400">
            Studio HD + 4K Oppskalering
          </span>
          <div className="text-2xl font-mono font-semibold text-indigo-300 mt-1">
            38–42 øre <span className="text-xs font-normal text-zinc-400">/ bilde</span>
          </div>
          <p className="text-xs text-zinc-400 mt-2">
            Betal kun for blinkskuddene du faktisk vil beholde i toppkvalitet.
          </p>
        </div>
      </div>

      {/* Interaktiv Priskalkulator: Pay-as-you-go vs Abonnementer */}
      <div className="studio-surface rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <TrendingDown className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-semibold text-white">
                Priskalkulator: Hvor mye sparer «Utkast → Studio HD»-arbeidsflyten?
              </h2>
              <p className="text-xs text-zinc-400">
                Ingen fast månedsavgift – juster antall bilder under for å se reell månedskostnad i NOK
              </p>
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-semibold">
            Spar opptil {yearlySavingsVsMj.toLocaleString('no-NO')} kr / år
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-zinc-300">Antall bilder per måned</span>
                <span className="font-mono font-semibold text-white">
                  {monthlyImages} bilder / mnd
                </span>
              </div>
              <input
                type="range"
                aria-label="Bilder per måned"
                min={20}
                max={600}
                step={10}
                value={monthlyImages}
                onChange={(e) => setMonthlyImages(Number(e.target.value))}
                className="w-full studio-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-zinc-300">
                  Andel i full Studio HD ({hdCount} HD + {draftCount} hurtigutkast)
                </span>
                <span className="font-mono font-semibold text-indigo-300">
                  {hdSharePercent}% Studio HD
                </span>
              </div>
              <input
                type="range"
                aria-label="Andel Studio HD i prosent"
                min={10}
                max={100}
                step={5}
                value={hdSharePercent}
                onChange={(e) => setHdSharePercent(Number(e.target.value))}
                className="w-full studio-slider"
              />
            </div>
          </div>

          <div className="space-y-2.5 bg-[#090B11] p-4 rounded-xl border border-white/[0.07]">
            {[
              {
                name: 'ImageCreator (Gratis FLUX Cloud)',
                cost: 0,
                highlight: false,
                badge: 'Ut-av-boksen',
              },
              {
                name: 'ImageCreator Pro (fal.ai Pay-as-you-go)',
                cost: paygMonthlyNok,
                highlight: true,
                badge: 'Anbefalt for toppkvalitet',
              },
              {
                name: 'ChatGPT Plus (Fast abonnement)',
                cost: chatgptPlusNok,
                highlight: false,
              },
              {
                name: 'Midjourney Standard (Fast abonnement)',
                cost: midjourneyNok,
                highlight: false,
              },
            ].map((row) => {
              const widthPct = Math.min(
                100,
                Math.max(4, (row.cost / midjourneyNok) * 100)
              );
              return (
                <div key={row.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={
                        row.highlight ? 'text-white font-semibold' : 'text-zinc-400'
                      }
                    >
                      {row.name}
                    </span>
                    <span
                      className={`font-mono ${
                        row.highlight ? 'text-emerald-400 font-semibold' : 'text-zinc-300'
                      }`}
                    >
                      {row.cost.toFixed(2).replace('.', ',')} kr / mnd
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/[0.05] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        row.highlight
                          ? 'bg-gradient-to-r from-emerald-400 to-indigo-500'
                          : row.cost === 0
                            ? 'bg-emerald-500/50'
                            : 'bg-zinc-600'
                      }`}
                      style={{ width: `${row.cost === 0 ? 3 : widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Komplett Steg-for-Steg Nøkkel-Guide med hurtiginnlegging */}
      <ApiKeySetupGuide apiKeys={apiKeys} onSaveApiKeys={onSaveApiKeys} />

      {/* API-Nøkkelhvelv (Samlet oversikt over alle felt) */}
      <form onSubmit={handleSave} className="studio-surface rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-base font-semibold text-white">
                AI Bilde-motorer & API-nøkler (Valgfritt)
              </h2>
              <p className="text-xs text-zinc-400">
                Appen fungerer gratis rett ut av boksen! Legg inn en nøkkel fra f.eks. fal.ai når du ønsker ekte FLUX 1.1 Pro Studio HD.
              </p>
            </div>
          </div>
          <span className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-mono">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            {storageStatus}
          </span>
        </div>

        {/* Foretrukket aktiv motor */}
        <div>
          <span className="block text-xs font-medium text-zinc-300 mb-2">
            Foretrukket Pro-leverandør når Kvalitet &gt; Gratis
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {(
              [
                ['builtin_free', 'Gratis Innebygd'],
                ['fal', 'fal.ai (FLUX Pro)'],
                ['together', 'Together AI'],
                ['openai', 'OpenAI HD'],
                ['gemini', 'Google Imagen 3'],
              ] as Array<[ProviderId, string]>
            ).map(([id, label]) => (
              <button
                type="button"
                key={id}
                onClick={() =>
                  setDraftKeys((p) => ({ ...p, activeProvider: id }))
                }
                className={`[@media(pointer:coarse)]:min-h-[44px] py-2 px-3 rounded-xl text-xs font-medium border transition ${
                  draftKeys.activeProvider === id
                    ? 'bg-indigo-500/25 border-indigo-400 text-white'
                    : 'bg-[#0C0F18] border-white/[0.07] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="eco-f2" className="block text-xs text-zinc-300 mb-1">
              Hugging Face Token (Valgfritt – 100 % gratis på huggingface.co/settings/tokens){' '}
              <span className="text-emerald-400 font-mono text-[11px]">
                (Gir ekstra gratis ZeroGPU & FLUX.1 [schnell] kvote uten bankkort)
              </span>
            </label>
            <input id="eco-f2"
              type="password"
              placeholder="hf_..."
              value={draftKeys.hfToken || ''}
              onChange={(e) =>
                setDraftKeys((p) => ({ ...p, hfToken: e.target.value }))
              }
              className="w-full bg-[#090B11] border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
            />
          </div>

          <div>
            <label htmlFor="eco-f3" className="block text-xs text-zinc-300 mb-1">
              fal.ai API-nøkkel{' '}
              <span className="text-emerald-400 font-mono text-[11px]">
                (Anbefalt for FLUX Schnell 4 øre + FLUX 1.1 Pro 38 øre)
              </span>
            </label>
            <input id="eco-f3"
              type="password"
              placeholder="key_id:key_secret..."
              value={draftKeys.falKey}
              onChange={(e) =>
                setDraftKeys((p) => ({ ...p, falKey: e.target.value }))
              }
              className="w-full bg-[#090B11] border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
            />
          </div>

          <div>
            <label htmlFor="eco-f4" className="block text-xs text-zinc-300 mb-1">
              Together AI API-nøkkel (FLUX.1 / Schnell)
            </label>
            <input id="eco-f4"
              type="password"
              placeholder="tgp_v1_..."
              value={draftKeys.togetherKey}
              onChange={(e) =>
                setDraftKeys((p) => ({ ...p, togetherKey: e.target.value }))
              }
              className="w-full bg-[#090B11] border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
            />
          </div>

          <div>
            <label htmlFor="eco-f5" className="block text-xs text-zinc-300 mb-1">
              OpenAI API-nøkkel (DALL·E 3 / GPT Image)
            </label>
            <input id="eco-f5"
              type="password"
              placeholder="sk-..."
              value={draftKeys.openaiKey}
              onChange={(e) =>
                setDraftKeys((p) => ({ ...p, openaiKey: e.target.value }))
              }
              className="w-full bg-[#090B11] border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
            />
          </div>

          <div>
            <label htmlFor="eco-f6" className="block text-xs text-zinc-300 mb-1">
              Google Gemini API-nøkkel (Imagen 3 + Vision Foto-Regissør)
            </label>
            <input id="eco-f6"
              type="password"
              placeholder="AIzaSy..."
              value={draftKeys.geminiKey}
              onChange={(e) =>
                setDraftKeys((p) => ({ ...p, geminiKey: e.target.value }))
              }
              className="w-full bg-[#090B11] border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
            />
          </div>
        </div>

        <KeyStoragePanel keyStorage={keyStorage} />

        {/* Sikkerhets-PIN for Vercel-servernøkler */}
        <div className="p-4 rounded-2xl bg-[#090B11] border border-indigo-400/25 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="eco-f7" className="text-xs font-semibold text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Tilgangskode / PIN for Server-nøkler (STUDIO_ACCESS_CODE)</span>
            </label>
            {serverPinProtected ? (
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded ${
                  serverPinUnlocked
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {serverPinUnlocked
                  ? 'Server-PIN aktiv & låst opp'
                  : 'Server krever PIN for betalte nøkler'}
              </span>
            ) : (
              <span className="text-[11px] font-mono text-zinc-400">
                Valgfritt på Vercel
              </span>
            )}
          </div>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Hvis du legger inn <code className="text-indigo-300">FAL_KEY</code> + <code className="text-indigo-300">STUDIO_ACCESS_CODE</code> inne på Vercel Dashboard, er dine betalte kreditter 100 % låst bak denne PIN-koden – mens gratismodus fortsatt fungerer åpent. Skriv inn samme kode her i nettleseren din:
          </p>
          <input id="eco-f7"
            type="password"
            placeholder="Skriv din STUDIO_ACCESS_CODE her hvis satt på Vercel..."
            value={draftKeys.accessPin || ''}
            onChange={(e) =>
              setDraftKeys((p) => ({ ...p, accessPin: e.target.value }))
            }
            className="w-full max-w-md bg-[#111420] border border-white/10 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
          />
        </div>

        {serverBudget && (!serverPinProtected || serverPinUnlocked) && (
          <ServerBudgetMeter budget={serverBudget} />
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          {savedBanner && (
            <span className="text-xs text-emerald-400 flex items-center gap-1">
              <Check className="w-4 h-4" /> Innstillinger lagret!
            </span>
          )}
          <Button
            type="submit"
            size="sm"
            disabled={keyStorage.locked}
            title={keyStorage.locked ? 'Lås opp nøklene før du lagrer nye' : undefined}
            icon={<Zap className="w-3.5 h-3.5" aria-hidden="true" />}
            className="px-5 py-2.5"
          >
            Lagre motor-innstillinger
          </Button>
        </div>
      </form>
    </div>
  );
};
