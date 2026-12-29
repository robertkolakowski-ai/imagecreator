import React, { useEffect, useState } from 'react';
import { ProviderId } from '@agents/types';
import {
  Check,
  KeyRound,
  Lock,
  ShieldCheck,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { ProviderApiKeys } from '../types/studio';
import type { KeySaveResult } from '../services/accountKeys';
import { ApiKeySetupGuide, SAVE_MESSAGES } from './ApiKeySetupGuide';
import { isOwnSavedKey, SHARED_KEY } from '@agents/accountKeys';
import { KeyInput } from './KeyInput';
import { KeySharing } from './KeySharing';
import { isResultCheckOn, setResultCheckOn } from '../services/resultCheck';

interface EconomySettingsViewProps {
  section: 'usage' | 'keys';
  apiKeys: ProviderApiKeys;
  onSaveApiKeys: (next: ProviderApiKeys) => Promise<KeySaveResult>;
  savesToAccount: boolean;
  totalSpentNok: number;
  sessionGenerations: number;
  onResetLedger: () => void;
  serverPinProtected?: boolean;
  serverPinUnlocked?: boolean;
}

export const EconomySettingsView: React.FC<EconomySettingsViewProps> = ({
  section,
  apiKeys,
  onSaveApiKeys,
  savesToAccount,
  totalSpentNok,
  sessionGenerations,
  onResetLedger,
  serverPinProtected = false,
  serverPinUnlocked = true,
}) => {
  const [draftKeys, setDraftKeys] = useState<ProviderApiKeys>(apiKeys);
  const [checkOn, setCheckOn] = useState(isResultCheckOn);
  const [monthlyImages, setMonthlyImages] = useState<number>(120);
  const [hdSharePercent, setHdSharePercent] = useState<number>(25);
  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState<KeySaveResult | null>(null);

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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    // Et mellomrom fra innliming skal ikke gjøre nøkkelen ugyldig.
    setSaving(true);
    setSaveResult(null);
    const result = await onSaveApiKeys(
      Object.fromEntries(
        Object.entries(draftKeys).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])
      ) as unknown as ProviderApiKeys
    );
    setSaving(false);
    setSaveResult(result);
    if (result !== 'failed') setTimeout(() => setSaveResult(null), 6000);
  };

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-6 space-y-6">
      {section === 'usage' && (<>
      {/* Økonomioversikt */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="studio-surface rounded-2xl p-5">
          <span className="text-2xs font-mono uppercase text-zinc-400">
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
                className="text-indigo-400 hover:underline"
              >
                Nullstill teller
              </button>
            )}
          </div>
        </div>

        <div className="studio-surface rounded-2xl p-5">
          <span className="text-2xs font-mono uppercase text-zinc-400">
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
          <span className="text-2xs font-mono uppercase text-zinc-400">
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

      <label className="studio-surface flex cursor-pointer items-start gap-3 rounded-2xl p-5">
        <input
          type="checkbox"
          checked={checkOn}
          onChange={(e) => {
            setCheckOn(e.target.checked);
            setResultCheckOn(e.target.checked);
          }}
          className="mt-1 h-5 w-5 shrink-0 accent-indigo-500"
        />
        <span>
          <span className="block text-base font-semibold text-white">Sjekk om bildet ble som jeg ba om</span>
          <span className="mt-1 block text-sm text-zinc-300">
            Gjelder bilder du betaler for. Bildet, og originalen hvis du endret et bilde, sendes til Google Gemini via fal.ai.
            Det koster 1–2 øre per bilde.
          </span>
        </span>
      </label>

      {/* Interaktiv Priskalkulator: Pay-as-you-go vs Abonnementer */}
      <div className="studio-surface rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <TrendingDown className="w-5 h-5 shrink-0 text-emerald-400" />
            <div>
              <h2 className="text-base font-semibold text-white">
                Hva koster det i måneden?
              </h2>
              <p className="text-xs text-zinc-400">
                Appen har ingen fast avgift. Dra i linjene for å se omtrent hva du betaler.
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
                aria-label="Antall bilder per måned"
                type="range"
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
                aria-label="Andel i full Studio HD"
                type="range"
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

      </>)}

      {section === 'keys' && (<>
      {/* Komplett Steg-for-Steg Nøkkel-Guide med hurtiginnlegging */}
      <ApiKeySetupGuide savesToAccount={savesToAccount} apiKeys={apiKeys} onSaveApiKeys={onSaveApiKeys} draft={draftKeys} onDraftChange={setDraftKeys} />

      {savesToAccount && (
        <KeySharing usesSharedKey={apiKeys.falKey === SHARED_KEY} ownsKey={isOwnSavedKey(apiKeys.falKey)} />
      )}

      {/* API-Nøkkelhvelv (Samlet oversikt over alle felt) */}
      <form onSubmit={(e) => void handleSave(e)} className="studio-surface rounded-2xl p-6 space-y-5">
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
          <span className="flex items-center gap-1.5 text-2xs text-zinc-400 font-mono">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            {savesToAccount ? 'Lagres kryptert på kontoen din' : 'Lagres bare på denne enheten'}
          </span>
        </div>

        {/* Foretrukket aktiv motor */}
        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-2">
            Foretrukket Pro-leverandør når Kvalitet &gt; Gratis
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                ['builtin_free', 'Gratis Innebygd'],
                ['fal', 'fal.ai (FLUX Pro)'],
                ['together', 'Together AI'],
              ] as Array<[ProviderId, string]>
            ).map(([id, label]) => (
              <button
                type="button"
                key={id}
                onClick={() =>
                  setDraftKeys((p) => ({ ...p, activeProvider: id }))
                }
                className={`py-2 px-3 rounded-xl text-xs font-medium border transition ${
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
            <label className="block text-xs text-zinc-300 mb-1">
              Hugging Face Token (Valgfritt – 100 % gratis på huggingface.co/settings/tokens){' '}
              <span className="text-emerald-400 font-mono text-2xs">
                (Gir ekstra gratis ZeroGPU & FLUX.1 [schnell] kvote uten bankkort)
              </span>
            </label>
            <input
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
            <label className="block text-xs text-zinc-300 mb-1">
              fal.ai API-nøkkel{' '}
              <span className="text-emerald-400 font-mono text-2xs">
                (Anbefalt for FLUX Schnell 4 øre + FLUX 1.1 Pro 38 øre)
              </span>
            </label>
            <div className="relative">
              <KeyInput
                label="fal.ai-nøkkel"
                placeholder="key_id:key_secret..."
                value={draftKeys.falKey}
                saved={apiKeys.falKey}
                onChange={(value) => setDraftKeys((p) => ({ ...p, falKey: value }))}
                className="w-full bg-[#090B11] border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-300 mb-1">
              Together AI API-nøkkel (FLUX.1 / Schnell)
            </label>
            <div className="relative">
              <KeyInput
                label="Together AI-nøkkel"
                placeholder="tgp_v1_..."
                value={draftKeys.togetherKey}
                saved={apiKeys.togetherKey}
                onChange={(value) => setDraftKeys((p) => ({ ...p, togetherKey: value }))}
                className="w-full bg-[#090B11] border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-300 mb-1">
              OpenAI API-nøkkel (forstår teksten din og vurderer bilder)
            </label>
            <div className="relative">
              <KeyInput
                label="OpenAI-nøkkel"
                placeholder="sk-..."
                value={draftKeys.openaiKey}
                saved={apiKeys.openaiKey}
                onChange={(value) => setDraftKeys((p) => ({ ...p, openaiKey: value }))}
                className="w-full bg-[#090B11] border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-300 mb-1">
              Google Gemini API-nøkkel (forstår teksten din og vurderer bilder)
            </label>
            <div className="relative">
              <KeyInput
                label="Google Gemini-nøkkel"
                placeholder="AIzaSy..."
                value={draftKeys.geminiKey}
                saved={apiKeys.geminiKey}
                onChange={(value) => setDraftKeys((p) => ({ ...p, geminiKey: value }))}
                className="w-full bg-[#090B11] border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
              />
            </div>
          </div>
        </div>

        {/* Sikkerhets-PIN for Vercel-servernøkler */}
        <div className="p-4 rounded-2xl bg-[#090B11] border border-indigo-400/25 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Tilgangskode / PIN for Server-nøkler (STUDIO_ACCESS_CODE)</span>
            </label>
            {serverPinProtected ? (
              <span
                className={`text-2xs font-mono px-2 py-0.5 rounded ${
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
              <span className="text-2xs font-mono text-zinc-400">
                Valgfritt på Vercel
              </span>
            )}
          </div>
          <p className="text-2xs text-zinc-400 leading-relaxed">
            Hvis du legger inn <code className="text-indigo-300">FAL_KEY</code> + <code className="text-indigo-300">STUDIO_ACCESS_CODE</code> inne på Vercel Dashboard, er dine betalte kreditter 100 % låst bak denne PIN-koden – mens gratismodus fortsatt fungerer åpent. Er du innlogget og godkjent, trenger du ikke koden. Ellers skriver du den inn her:
          </p>
          <input
            type="password"
            placeholder="Skriv din STUDIO_ACCESS_CODE her hvis satt på Vercel..."
            value={draftKeys.accessPin || ''}
            onChange={(e) =>
              setDraftKeys((p) => ({ ...p, accessPin: e.target.value }))
            }
            className="w-full max-w-md bg-[#111420] border border-white/10 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          {saveResult && (
            <span role="status" className={`text-xs flex items-center gap-1 ${saveResult === 'failed' ? 'text-amber-300' : 'text-emerald-400'}`}>
              {saveResult !== 'failed' && <Check className="w-4 h-4 shrink-0" />} {SAVE_MESSAGES[saveResult]}
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 transition"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{saving ? 'Lagrer…' : 'Lagre motor-innstillinger'}</span>
          </button>
        </div>
      </form>
      </>)}
    </div>
  );
};
