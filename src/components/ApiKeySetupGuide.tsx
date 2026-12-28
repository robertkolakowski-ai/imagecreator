import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Server,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { isSavedKey, SHARED_KEY } from '@agents/accountKeys';
import type { KeySaveResult } from '../services/accountKeys';
import { ProviderApiKeys } from '../types/studio';
import { KeyInput } from './KeyInput';
import { FalModelList } from './FalModelList';

type GuideTabId = 'hf' | 'fal' | 'gemini' | 'openai_together' | 'vercel';

interface ApiKeySetupGuideProps {
  apiKeys: ProviderApiKeys;
  onSaveApiKeys: (next: ProviderApiKeys) => Promise<KeySaveResult>;
  /** Om nøkler lagres på kontoen (innlogget og godkjent) eller bare på enheten. */
  savesToAccount: boolean;
  /** Hvis gitt, vises guiden som en lukkbar modal-popup */
  onCloseModal?: () => void;
  /** Felles utkast når et annet skjema på siden viser de samme feltene. */
  draft?: ProviderApiKeys;
  onDraftChange?: React.Dispatch<React.SetStateAction<ProviderApiKeys>>;
}

export const SAVE_MESSAGES: Record<KeySaveResult, string> = {
  account: 'Lagret på kontoen din. Nøkkelen virker på alle enheter der du er logget inn.',
  device: 'Lagret på denne enheten.',
  failed: 'Fikk ikke kontakt med kontoen din. Nye nøkler ligger på denne enheten så lenge. Prøv å lagre igjen.',
};

function checkKeyFormat(
  kind: 'hf' | 'fal' | 'gemini' | 'openai' | 'together',
  raw: string
): { ok: boolean; hint: string } {
  const v = raw.trim();
  if (!v) return { ok: false, hint: 'Ingen nøkkel lagt inn ennå' };
  if (v === SHARED_KEY) return { ok: true, hint: 'Du bruker en delt nøkkel, så du trenger ikke egen.' };
  if (isSavedKey(v)) return { ok: true, hint: 'Lagret på kontoen din. Lim inn en ny for å bytte den.' };
  if (kind === 'hf') {
    return v.startsWith('hf_') && v.length >= 20
      ? { ok: true, hint: 'Gyldig Hugging Face-format (hf_...)' }
      : { ok: false, hint: 'Sjekk nøkkelen: Hugging Face-tokens starter alltid med hf_' };
  }
  if (kind === 'fal') {
    return v.includes(':') && v.length >= 24
      ? { ok: true, hint: 'Gyldig fal.ai-format (id:secret)' }
      : v.length >= 20
        ? { ok: true, hint: 'Nøkkel registrert' }
        : { ok: false, hint: 'Sjekk nøkkelen: fal.ai-nøkler har normalt formatet key_id:key_secret' };
  }
  if (kind === 'gemini') {
    return v.startsWith('AIza') && v.length >= 30
      ? { ok: true, hint: 'Gyldig Google Gemini-format (AIza...)' }
      : { ok: false, hint: 'Sjekk nøkkelen: Google AI Studio-nøkler starter med AIza' };
  }
  if (kind === 'openai') {
    return v.startsWith('sk-') && v.length >= 25
      ? { ok: true, hint: 'Gyldig OpenAI-format (sk-...)' }
      : { ok: false, hint: 'Sjekk nøkkelen: OpenAI-nøkler starter med sk-' };
  }
  return v.length >= 20
    ? { ok: true, hint: 'Gyldig Together AI-nøkkel' }
    : { ok: false, hint: 'Lim inn hele API-nøkkelen fra Together AI' };
}

export const ApiKeySetupGuide: React.FC<ApiKeySetupGuideProps> = ({
  apiKeys,
  onSaveApiKeys,
  savesToAccount,
  onCloseModal,
  draft: sharedDraft,
  onDraftChange,
}) => {
  const [activeTab, setActiveTab] = useState<GuideTabId>('fal');
  const [ownDraft, setOwnDraft] = useState<ProviderApiKeys>(apiKeys);
  const draft = sharedDraft ?? ownDraft;
  const setDraft = onDraftChange ?? setOwnDraft;
  const [showSecret, setShowSecret] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState<KeySaveResult | null>(null);

  const handleQuickSave = async () => {
    const cleaned: ProviderApiKeys = {
      ...draft,
      hfToken: draft.hfToken.trim(),
      falKey: draft.falKey.trim(),
      geminiKey: draft.geminiKey.trim(),
      openaiKey: draft.openaiKey.trim(),
      togetherKey: draft.togetherKey.trim(),
      accessPin: (draft.accessPin || '').trim(),
      // Hvis brukeren nettopp la inn falKey og stod på gratis, aktiver fal som foretrukket Pro-motor
      activeProvider:
        draft.falKey.trim() && draft.activeProvider === 'builtin_free'
          ? 'fal'
          : draft.activeProvider,
    };
    setSaving(true);
    setSaveResult(null);
    setDraft(cleaned);
    const result = await onSaveApiKeys(cleaned);
    setSaving(false);
    setSaveResult(result);
    if (result !== 'failed') setTimeout(() => setSaveResult(null), 6000);
  };

  const innerContent = (
    <div className="rounded-2xl bg-[#0C0F19] border border-indigo-400/30 p-5 lg:p-6 space-y-5 shadow-2xl">
      {/* Overskrift */}
      <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center">
              <KeyRound className="w-4 h-4 text-indigo-300" />
            </span>
            <h2 className="text-base lg:text-lg font-bold text-white">
               Komplett Nøkkel-Guide: Slik lager og legger du inn API-nøkler
            </h2>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed max-w-3xl">
            Du kan bruke appen gratis uten nøkler, men en egen nøkkel fjerner all ventekø og låser opp verdens råeste portrett- og bilderedigeringsmodeller. Under ser du <strong>nøyaktig steg-for-steg oppskrift</strong> og kan lime nøkkelen rett inn!
          </p>
        </div>

        {onCloseModal && (
          <button
            type="button"
            onClick={onCloseModal}
            className="px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-xs text-white flex items-center gap-1 shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Lukk</span>
          </button>
        )}
      </div>

      {/* 3 kjappe fakta-kort øverst */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl bg-[#080A11] border border-emerald-500/25 p-3 space-y-1">
          <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> 1. Gratis eller øre-pris
          </span>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            <strong>Hugging Face</strong> og <strong>Google Gemini</strong> er 100 % gratis uten bankkort. <strong>fal.ai</strong> har ingen månedspris – du fyller kun på f.eks. 55 kr ($5) som gir over 130 Pro-portretter.
          </p>
        </div>

        <div className="rounded-xl bg-[#080A11] border border-indigo-400/25 p-3 space-y-1">
          <span className="font-semibold text-indigo-300 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" /> 2. Trygt lagret hos deg
          </span>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            {savesToAccount ? (
              <>Nøkkelen lagres <strong>kryptert på kontoen din</strong> og virker på alle enhetene dine. Etterpå viser appen bare de siste tegnene. Hugging Face-token og PIN-kode lagres bare på denne enheten.</>
            ) : (
              <>Nøkkelen lagres <strong>bare i denne nettleseren</strong>. Med en godkjent konto lagres den kryptert på kontoen, og virker på alle enhetene dine.</>
            )}
          </p>
        </div>

        <div className="rounded-xl bg-[#080A11] border border-amber-400/25 p-3 space-y-1">
          <span className="font-semibold text-amber-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> 3. Vår anbefaling til deg
          </span>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Start gjerne med <strong>fal.ai</strong> (best på LinkedIn-ansikt, klær og smil med <em>FLUX.1 Kontext Pro</em>) + gratis <strong>Hugging Face</strong>-token som reserve!
          </p>
        </div>
      </div>

      {/* Leverandør-faner */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        {(
          [
            {
              id: 'fal',
              label: '★ 1. fal.ai (Anbefalt Pro · ~42 øre)',
              done: Boolean(draft.falKey.trim()),
            },
            {
              id: 'hf',
              label: '2. Hugging Face (100 % Gratis)',
              done: Boolean(draft.hfToken.trim()),
            },
            {
              id: 'gemini',
              label: '3. Google Gemini (Gratis AI-Tolk)',
              done: Boolean(draft.geminiKey.trim()),
            },
            {
              id: 'openai_together',
              label: '4. OpenAI & Together AI',
              done: Boolean(draft.openaiKey.trim() || draft.togetherKey.trim()),
            },
            {
              id: 'vercel',
              label: '5. Sky-oppsett på Vercel + PIN',
              done: Boolean((draft.accessPin || '').trim()),
            },
          ] as Array<{ id: GuideTabId; label: string; done: boolean }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-2 rounded-xl text-xs font-medium border transition flex items-center gap-1.5 ${
              activeTab === tab.id
                ? 'bg-indigo-600 border-indigo-400 text-white shadow'
                : 'bg-[#080A11] border-white/[0.08] text-zinc-300 hover:text-white'
            }`}
          >
            {tab.done && <Check className="w-3.5 h-3.5 text-emerald-300" />}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* === FANE 1: FAL.AI === */}
      {activeTab === 'fal' && (
        <div className="rounded-2xl bg-[#080A11] border border-white/[0.08] p-4 lg:p-5 space-y-4">
          <FalModelList />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                Best på LinkedIn-portrett, ansikt, klær, rynker & video
              </span>
              <h3 className="text-sm font-bold text-white mt-1.5">
                Slik lager du en fal.ai API-nøkkel (tar ca. 2 minutter)
              </h3>
            </div>
            <a
              href="https://fal.ai/dashboard/keys"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow"
            >
              <span>Åpne fal.ai/dashboard/keys</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <ol className="space-y-2 text-xs text-zinc-300 list-decimal list-inside leading-relaxed bg-[#0D101B] p-4 rounded-xl border border-white/[0.06]">
            <li>
              Klikk knappen <strong>«Åpne fal.ai/dashboard/keys»</strong> over og logg inn med <strong>Google</strong> eller <strong>GitHub</strong>.
            </li>
            <li>
              Klikk på <strong>Billing / Credits</strong> i menyen til venstre og legg til f.eks. <strong>$5 (ca. 55 kr)</strong>.{' '}
              <span className="text-emerald-300">
                (Tips: Skru gjerne AV «Auto top-up», så trekkes aldri mer enn beløpet du selv velger! $5 holder til over 130 Pro-portretter).
              </span>
            </li>
            <li>
              Gå tilbake til <strong>Keys</strong> i venstremenyen → klikk <strong>«Add key»</strong> → velg Scope <strong>«API»</strong> → gi den navnet <code className="text-indigo-300">ImageCreator</code> → trykk <strong>«Create key»</strong>.
            </li>
            <li>
              Trykk <strong>Copy</strong> på nøkkelen som dukker opp (den inneholder et kolon <code className="text-indigo-300">:</code> i midten) og lim den rett inn i boksen under:
            </li>
          </ol>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-white">
              Lim inn din fal.ai API-nøkkel her:
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <KeyInput
                  type={showSecret ? 'text' : 'password'}
                  label="fal.ai-nøkkel"
                  placeholder="f.eks. 8f92a1b0-...:4c91e8d2..."
                  value={draft.falKey}
                  saved={apiKeys.falKey}
                  onChange={(value) => setDraft((p) => ({ ...p, falKey: value }))}
                  className="w-full bg-[#111522] border border-white/15 focus:border-indigo-400 focus:outline-none rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  title={showSecret ? 'Skjul nøkkel' : 'Vis nøkkel'}
                >
                  {showSecret ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleQuickSave()}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
              >
                <Check className="w-4 h-4" />
                <span>Lagre nøkkel nå</span>
              </button>
            </div>
            <p
              className={`text-[11px] font-mono ${
                checkKeyFormat('fal', draft.falKey).ok
                  ? 'text-emerald-400'
                  : 'text-zinc-400'
              }`}
            >
              {checkKeyFormat('fal', draft.falKey).ok ? '✓ ' : 'ℹ '}
              {checkKeyFormat('fal', draft.falKey).hint}
            </p>
          </div>
        </div>
      )}

      {/* === FANE 2: HUGGING FACE (100% GRATIS) === */}
      {activeTab === 'hf' && (
        <div className="rounded-2xl bg-[#080A11] border border-white/[0.08] p-4 lg:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                100 % Gratis · Krever IKKE bankkort
              </span>
              <h3 className="text-sm font-bold text-white mt-1.5">
                Slik lager du et gratis Hugging Face Token (tar 1 minutt)
              </h3>
            </div>
            <a
              href="https://huggingface.co/settings/tokens"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow"
            >
              <span>Åpne huggingface.co/settings/tokens</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <ol className="space-y-2 text-xs text-zinc-300 list-decimal list-inside leading-relaxed bg-[#0D101B] p-4 rounded-xl border border-white/[0.06]">
            <li>
              Klikk <strong>«Åpne huggingface.co/settings/tokens»</strong> over. Lag en gratis konto (og bekreft e-posten din!).
            </li>
            <li>
              Klikk knappen <strong>«+ Create new token»</strong> øverst til høyre.
            </li>
            <li>
              Velg fanen <strong>«Read»</strong> øverst (det enkleste valget!), skriv <code className="text-indigo-300">ImageCreator</code> som Token name, og trykk <strong>«Create token»</strong> nederst.
            </li>
            <li>
              Klikk <strong>Copy</strong> på koden som starter med <code className="text-emerald-300">hf_...</code> og lim den rett inn her:
            </li>
          </ol>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-white">
              Lim inn ditt Hugging Face Token (<code className="text-emerald-300">hf_...</code>):
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <input
                  type={showSecret ? 'text' : 'password'}
                  placeholder="hf_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  value={draft.hfToken}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, hfToken: e.target.value }))
                  }
                  className="w-full bg-[#111522] border border-white/15 focus:border-indigo-400 focus:outline-none rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  {showSecret ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleQuickSave()}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
              >
                <Check className="w-4 h-4" />
                <span>Lagre token nå</span>
              </button>
            </div>
            <p
              className={`text-[11px] font-mono ${
                checkKeyFormat('hf', draft.hfToken).ok
                  ? 'text-emerald-400'
                  : 'text-zinc-400'
              }`}
            >
              {checkKeyFormat('hf', draft.hfToken).ok ? '✓ ' : 'ℹ '}
              {checkKeyFormat('hf', draft.hfToken).hint}
            </p>
          </div>
        </div>
      )}

      {/* === FANE 3: GOOGLE GEMINI === */}
      {activeTab === 'gemini' && (
        <div className="rounded-2xl bg-[#080A11] border border-white/[0.08] p-4 lg:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                Gratis kvote på 20 sekunder · Smart norsk språktolk & bildekritikk
              </span>
              <h3 className="text-sm font-bold text-white mt-1.5">
                Slik henter du en Google Gemini API-nøkkel fra Google AI Studio
              </h3>
            </div>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow"
            >
              <span>Åpne aistudio.google.com/apikey</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <ol className="space-y-2 text-xs text-zinc-300 list-decimal list-inside leading-relaxed bg-[#0D101B] p-4 rounded-xl border border-white/[0.06]">
            <li>
              Klikk knappen over og logg inn med din vanlige Google-/Gmail-konto.
            </li>
            <li>
              Klikk den blå knappen <strong>«Create API key»</strong> øverst til høyre.
            </li>
            <li>
              Kopier nøkkelen som starter med <code className="text-indigo-300">AIzaSy...</code> og lim den inn her (gir lynrask norsk instruksjonsforståelse med <em>Gemini 2.0 Flash</em> + ekte visuell AI Foto-Regissør):
            </li>
          </ol>

          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <KeyInput
                  type={showSecret ? 'text' : 'password'}
                  label="Google Gemini-nøkkel"
                  placeholder="AIzaSy..."
                  value={draft.geminiKey}
                  saved={apiKeys.geminiKey}
                  onChange={(value) => setDraft((p) => ({ ...p, geminiKey: value }))}
                  className="w-full bg-[#111522] border border-white/15 focus:border-indigo-400 focus:outline-none rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  {showSecret ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleQuickSave()}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
              >
                <Check className="w-4 h-4" />
                <span>Lagre Gemini-nøkkel</span>
              </button>
            </div>
            <p
              className={`text-[11px] font-mono ${
                checkKeyFormat('gemini', draft.geminiKey).ok
                  ? 'text-emerald-400'
                  : 'text-zinc-400'
              }`}
            >
              {checkKeyFormat('gemini', draft.geminiKey).ok ? '✓ ' : 'ℹ '}
              {checkKeyFormat('gemini', draft.geminiKey).hint}
            </p>
          </div>
        </div>
      )}

      {/* === FANE 4: OPENAI & TOGETHER AI === */}
      {activeTab === 'openai_together' && (
        <div className="rounded-2xl bg-[#080A11] border border-white/[0.08] p-4 lg:p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">
            Valgfrie tilleggsnøkler: OpenAI & Together AI
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[#0D101B] border border-white/[0.06] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">OpenAI API-nøkkel</span>
                <a
                  href="https://platform.openai.com/api-keys"
                  target="_blank"
                  rel="noreferrer"
                  className="text-indigo-300 hover:underline flex items-center gap-1"
                >
                  <span>platform.openai.com</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-[11px] text-zinc-400">
                Opprett med <strong>«+ Create new secret key»</strong> (krever forhåndspåfylt API-saldo på Billing, separat fra ChatGPT Plus). Starter med <code>sk-...</code>. Brukes til å forstå teksten din og vurdere bilder, ikke til å lage bilder.
              </p>
              <div className="relative">
                <KeyInput
                  type={showSecret ? 'text' : 'password'}
                  label="OpenAI-nøkkel"
                  placeholder="sk-proj-..."
                  value={draft.openaiKey}
                  saved={apiKeys.openaiKey}
                  onChange={(value) => setDraft((p) => ({ ...p, openaiKey: value }))}
                  className="w-full bg-[#111522] border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#0D101B] border border-white/[0.06] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">Together AI API-nøkkel</span>
                <a
                  href="https://api.together.ai/settings/api-keys"
                  target="_blank"
                  rel="noreferrer"
                  className="text-indigo-300 hover:underline flex items-center gap-1"
                >
                  <span>api.together.ai</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-[11px] text-zinc-400">
                Rask og rimelig sky-motor for <em>FLUX.1 [schnell]</em>, <em>FLUX.1 Pro</em> og <em>Llama 3.3 70B</em> språktolkning.
              </p>
              <div className="relative">
                <KeyInput
                  type={showSecret ? 'text' : 'password'}
                  label="Together AI-nøkkel"
                  placeholder="tgp_v1_..."
                  value={draft.togetherKey}
                  saved={apiKeys.togetherKey}
                  onChange={(value) => setDraft((p) => ({ ...p, togetherKey: value }))}
                  className="w-full bg-[#111522] border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
                onClick={() => void handleQuickSave()}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Lagre nøkler</span>
            </button>
          </div>
        </div>
      )}

      {/* === FANE 5: PERMANENT VERCEL-OPPSETT MED PIN === */}
      {activeTab === 'vercel' && (
        <div className="rounded-2xl bg-[#080A11] border border-white/[0.08] p-4 lg:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold text-white">
              Proff-tips: Legg nøklene permanent på Vercel (fungerer på både PC og mobil!)
            </h3>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Hvis du vil slippe å lime inn nøkler på hver enhet (mobil, nettbrett, jobb-PC), kan du lagre dem som miljøvariabler på din egen Vercel-konto og beskytte dem med en privat PIN-kode:
          </p>

          <ol className="space-y-2 text-xs text-zinc-300 list-decimal list-inside leading-relaxed bg-[#0D101B] p-4 rounded-xl border border-white/[0.06]">
            <li>
              Logg inn på <strong>vercel.com</strong> → klikk på prosjektet <strong>imagecreator</strong> → gå til <strong>Settings</strong> i toppmenyen → klikk <strong>Environment Variables</strong> til venstre.
            </li>
            <li>
              Legg til nøklene du har opprettet, f.eks. Key: <code className="text-indigo-300">FAL_KEY</code> (med din fal.ai-verdi) og/eller Key: <code className="text-emerald-300">HF_TOKEN</code> (med din <code className="text-emerald-300">hf_...</code>-verdi).
            </li>
            <li>
              Legg også til Key: <code className="text-amber-300">STUDIO_ACCESS_CODE</code> med et valgfritt passord/PIN (f.eks. <code className="text-amber-300">Sommer2026</code>). Da kan ingen andre enn deg bruke dine betalte nøkler!
            </li>
            <li>
              Gå til fanen <strong>Deployments</strong> øverst på Vercel → klikk <strong>•••</strong> på øverste linje → velg <strong>Redeploy</strong>.
            </li>
            <li>
              Skriv inn samme PIN-kode i boksen under her i appen:
            </li>
          </ol>

          <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
            <div className="relative flex-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showSecret ? 'text' : 'password'}
                placeholder="Din STUDIO_ACCESS_CODE / PIN-kode..."
                value={draft.accessPin || ''}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, accessPin: e.target.value }))
                }
                className="w-full bg-[#111522] border border-white/15 rounded-xl pl-9 pr-3.5 py-2.5 text-xs font-mono text-white"
              />
            </div>
            <button
              type="button"
              disabled={saving}
                onClick={() => void handleQuickSave()}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
            >
              <Check className="w-4 h-4" />
              <span>Lagre PIN-kode</span>
            </button>
          </div>
        </div>
      )}

      {saving && <p role="status" className="text-xs text-zinc-300">Lagrer…</p>}
      {saveResult && (
        <div role="status" className={`rounded-xl border px-4 py-2.5 text-xs ${saveResult === 'failed' ? 'bg-amber-500/15 border-amber-400/40 text-amber-200' : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'} flex items-center justify-between`}>
          <span className="flex items-center gap-1.5 font-semibold">
            <Check className="w-4 h-4 text-emerald-300" />
            {SAVE_MESSAGES[saveResult]}
          </span>
          {onCloseModal && (
            <button
              type="button"
              onClick={onCloseModal}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/30 hover:bg-emerald-500/40 text-white font-semibold"
            >
              Tilbake til bildet mitt →
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (onCloseModal) {
    return (
      <div
        onClick={onCloseModal}
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-3 sm:p-6 overflow-y-auto flex items-start sm:items-center justify-center"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="max-w-4xl w-full my-auto"
        >
          {innerContent}
        </div>
      </div>
    );
  }

  return innerContent;
};
