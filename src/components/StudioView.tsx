import React, { useRef, useState } from 'react';
import {
  ASPECT_RATIOS,
  GENRES,
  LENSES,
  LIGHTING_PRESETS,
  QUALITY_TIERS,
} from '@agents/studio-graph/catalog';
import {
  AspectRatioId,
  GenreId,
  LensPresetId,
  LightingPresetId,
  QualityTierId,
  StudioGenerationRequest,
} from '@agents/types';
import {
  ArrowUpRight,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Columns2,
  Copy,
  Download,
  Eye,
  GitBranch,
  Heart,
  ImagePlus,
  Loader2,
  Lock,
  Maximize2,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  SunMedium,
  Unlock,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { QUICK_PROMPT_IDEAS } from '../data/presets';
import { SynthesisProgressEvent } from '../services/imageEngine';
import { LUT_PRESETS, MainTabId, ProviderApiKeys, StudioImageItem } from '../types/studio';

interface StudioViewProps {
  items: StudioImageItem[];
  selectedItem: StudioImageItem;
  onSelectItem: (item: StudioImageItem) => void;
  onToggleFavorite: (id: string) => void;
  onOpenInDarkroom: (item: StudioImageItem) => void;
  onNavigateTab: (tab: MainTabId) => void;
  onGenerate: (req: StudioGenerationRequest) => Promise<void>;
  isGenerating: boolean;
  progressEvent: SynthesisProgressEvent | null;
  generationError?: string | null;
  onClearError?: () => void;
  lastEngineNotice?: string | null;
  apiKeys: ProviderApiKeys;
  studioForm: {
    prompt: string;
    negativePrompt: string;
    genre: GenreId;
    qualityTier: QualityTierId;
    aspectRatio: AspectRatioId;
    lens: LensPresetId;
    lighting: LightingPresetId;
    magicPrompt: boolean;
    seedLocked: boolean;
    seedValue: number;
    creativity: number;
    batchCount: number;
    referenceImageDataUrl: string | null;
  };
  setStudioForm: React.Dispatch<
    React.SetStateAction<StudioViewProps['studioForm']>
  >;
}

export const StudioView: React.FC<StudioViewProps> = ({
  items,
  selectedItem,
  onSelectItem,
  onToggleFavorite,
  onOpenInDarkroom,
  onNavigateTab,
  onGenerate,
  isGenerating,
  progressEvent,
  generationError,
  onClearError,
  lastEngineNotice,
  apiKeys,
  studioForm,
  setStudioForm,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showPromptInspector, setShowPromptInspector] = useState(false);
  const [splitCompareMode, setSplitCompareMode] = useState(false);
  const [splitPercent, setSplitPercent] = useState(50);
  const [zoomed, setZoomed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasPaidKey = Boolean(
    apiKeys.falKey.trim() ||
      apiKeys.togetherKey.trim() ||
      apiKeys.openaiKey.trim() ||
      apiKeys.geminiKey.trim()
  );

  const currentTier = QUALITY_TIERS[studioForm.qualityTier];
  const currentAspect = ASPECT_RATIOS[studioForm.aspectRatio];
  const currentGenre = GENRES[studioForm.genre];

  const effectiveUnitNok =
    studioForm.qualityTier === 'free' || !hasPaidKey ? 0 : currentTier.costNok;
  const totalEstNok = effectiveUnitNok * studioForm.batchCount;

  const triggerGenerate = async (override?: Partial<StudioGenerationRequest>) => {
    if (isGenerating) return;
    await onGenerate({
      prompt: studioForm.prompt,
      negativePrompt: studioForm.negativePrompt,
      genre: studioForm.genre,
      qualityTier: studioForm.qualityTier,
      aspectRatio: studioForm.aspectRatio,
      lens: studioForm.lens,
      lighting: studioForm.lighting,
      magicPrompt: studioForm.magicPrompt,
      seed: studioForm.seedLocked ? studioForm.seedValue : null,
      creativity: studioForm.creativity,
      batchCount: studioForm.batchCount,
      preferredProvider: apiKeys.activeProvider,
      hasReferenceImage: Boolean(studioForm.referenceImageDataUrl),
      ...override,
    });
  };

  const handleUpgradeSameSeed = async () => {
    const nextTier: QualityTierId =
      selectedItem.qualityTier === 'studio_hd' ? 'master_4k' : 'studio_hd';
    setStudioForm((prev) => ({
      ...prev,
      prompt: selectedItem.promptNo,
      genre: selectedItem.genre,
      qualityTier: nextTier,
      aspectRatio: selectedItem.aspectRatio,
      lens: selectedItem.lens,
      lighting: selectedItem.lighting,
      seedLocked: true,
      seedValue: selectedItem.seed,
    }));
    await triggerGenerate({
      prompt: selectedItem.promptNo,
      genre: selectedItem.genre,
      qualityTier: nextTier,
      aspectRatio: selectedItem.aspectRatio,
      lens: selectedItem.lens,
      lighting: selectedItem.lighting,
      seed: selectedItem.seed,
      batchCount: 1,
    });
  };

  const handleLoadRecipe = (item: StudioImageItem) => {
    onSelectItem(item);
    setStudioForm((prev) => ({
      ...prev,
      prompt: item.promptNo,
      genre: item.genre,
      aspectRatio: item.aspectRatio,
      lens: item.lens,
      lighting: item.lighting,
      seedValue: item.seed,
    }));
  };

  const handleDownloadQuick = () => {
    const link = document.createElement('a');
    link.href = selectedItem.imageUrl;
    link.download = `imagecreator-${selectedItem.genre}-${selectedItem.seed}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleReferenceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setStudioForm((prev) => ({
        ...prev,
        referenceImageDataUrl: String(reader.result || ''),
      }));
    };
    reader.readAsDataURL(file);
  };

  const activeLut =
    LUT_PRESETS.find(
      (l) => l.id === (selectedItem.darkroom?.lutId || selectedItem.graphTrace.recommendedLut)
    ) ?? LUT_PRESETS[1];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)_210px] xl:grid-cols-[340px_minmax(0,1fr)_236px] min-h-[calc(100vh-3.5rem)]">
      {/* VENSTRE DOKK: Sjanger, Kamera, Format & Kvalitet */}
      <aside className="border-b lg:border-b-0 lg:border-r border-white/[0.07] bg-[#0A0C13] p-4 space-y-5 overflow-y-auto lg:max-h-[calc(100vh-3.5rem)]">
        {/* 1. Kvalitet & Prisnivå */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              1. Kvalitet & Økonomi
            </span>
            <span className="text-[11px] font-mono text-emerald-400">
              Pay-as-you-go
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(QUALITY_TIERS) as QualityTierId[]).map((tierId) => {
              const t = QUALITY_TIERS[tierId];
              const active = studioForm.qualityTier === tierId;
              return (
                <button
                  key={tierId}
                  onClick={() =>
                    setStudioForm((prev) => ({ ...prev, qualityTier: tierId }))
                  }
                  className={`p-2.5 rounded-xl text-left transition border ${
                    active
                      ? 'bg-indigo-500/15 border-indigo-400/45 shadow-sm'
                      : 'bg-[#10131D] border-white/[0.06] hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-medium text-zinc-100 truncate">
                      {t.label}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        tierId === 'free'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : active
                            ? 'bg-indigo-500/30 text-indigo-200'
                            : 'bg-white/[0.06] text-zinc-400'
                      }`}
                    >
                      {t.badge}
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-1 truncate">
                    {t.modelLabel}
                  </p>
                </button>
              );
            })}
          </div>
          {!hasPaidKey && studioForm.qualityTier !== 'free' && (
            <p className="mt-2 text-[11px] text-indigo-300/90 bg-indigo-500/10 border border-indigo-500/20 rounded-lg px-2.5 py-1.5 leading-relaxed">
              Ingen API-nøkkel registrert ennå – kjører kostnadsfritt på{' '}
              <span className="font-medium">Gratis FLUX Cloud (0 kr)</span> med full Studio HD prompt-regi.
            </p>
          )}
        </section>

        {/* 2. Bildesjanger (Fotorealisme + alle andre typer) */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              2. Bildesjanger
            </span>
            <span className="text-[11px] text-zinc-500 truncate max-w-[155px]">
              {currentGenre.shortLabel}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(Object.keys(GENRES) as GenreId[]).map((gId) => {
              const g = GENRES[gId];
              const active = studioForm.genre === gId;
              return (
                <button
                  key={gId}
                  onClick={() =>
                    setStudioForm((prev) => ({
                      ...prev,
                      genre: gId,
                    }))
                  }
                  className={`px-2 py-2 rounded-lg text-left transition border ${
                    active
                      ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                      : 'bg-[#10131D] border-white/[0.05] text-zinc-400 hover:text-zinc-200 hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: g.accentColor }}
                    />
                    <span className="text-[11px] font-medium truncate">
                      {g.shortLabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1.5 leading-snug">
            {currentGenre.tagline}
          </p>
        </section>

        {/* 3. Bildeformat (Aspect Ratio) */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              3. Bildeformat
            </span>
            <span className="text-[11px] font-mono text-zinc-500">
              {currentAspect.width}×{currentAspect.height}px
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(Object.keys(ASPECT_RATIOS) as AspectRatioId[]).map((arId) => {
              const ar = ASPECT_RATIOS[arId];
              const active = studioForm.aspectRatio === arId;
              return (
                <button
                  key={arId}
                  onClick={() =>
                    setStudioForm((prev) => ({ ...prev, aspectRatio: arId }))
                  }
                  className={`py-2 px-2.5 rounded-lg border text-center transition ${
                    active
                      ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                      : 'bg-[#10131D] border-white/[0.05] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <div className="text-xs font-mono font-medium">{ar.label}</div>
                  <div className="text-[10px] text-zinc-500 truncate">
                    {ar.useCase.split('·')[0]}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Virtuelt Kamera & Lys */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              4. Optikk & Lyssetting
            </span>
            <span className="text-[10px] font-mono text-indigo-300">
              {currentGenre.isPhotographic ? 'Fysisk Kamera' : 'Stil-regi'}
            </span>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] text-zinc-400 mb-1">
              <Camera className="w-3.5 h-3.5 text-zinc-500" />
              <span>Linse / Utsnitt</span>
            </label>
            <select
              value={studioForm.lens}
              onChange={(e) =>
                setStudioForm((prev) => ({
                  ...prev,
                  lens: e.target.value as LensPresetId,
                }))
              }
              className="w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-indigo-400"
            >
              {(Object.keys(LENSES) as LensPresetId[]).map((lId) => {
                const l = LENSES[lId];
                return (
                  <option key={lId} value={lId} className="bg-[#10131D]">
                    {l.label} ({l.focalBadge})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] text-zinc-400 mb-1">
              <SunMedium className="w-3.5 h-3.5 text-zinc-500" />
              <span>Lys & Atmosfære</span>
            </label>
            <select
              value={studioForm.lighting}
              onChange={(e) =>
                setStudioForm((prev) => ({
                  ...prev,
                  lighting: e.target.value as LightingPresetId,
                }))
              }
              className="w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-indigo-400"
            >
              {(Object.keys(LIGHTING_PRESETS) as LightingPresetId[]).map((ltId) => {
                const lt = LIGHTING_PRESETS[ltId];
                return (
                  <option key={ltId} value={ltId} className="bg-[#10131D]">
                    {lt.label} — {lt.description.slice(0, 28)}
                  </option>
                );
              })}
            </select>
          </div>
        </section>

        {/* 5. Avansert kontroll & Referansebilde */}
        <section className="pt-1 border-t border-white/[0.06]">
          <button
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full flex items-center justify-between py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200"
          >
            <span>Avansert kontroll & Bilde-referanse</span>
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {showAdvanced && (
            <div className="mt-3 space-y-3.5">
              {/* Referansebilde */}
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleReferenceUpload}
                  className="hidden"
                />
                {studioForm.referenceImageDataUrl ? (
                  <div className="relative rounded-lg overflow-hidden border border-indigo-400/40 bg-[#10131D] p-2 flex items-center gap-2.5">
                    <img
                      src={studioForm.referenceImageDataUrl}
                      alt="Referanse"
                      className="w-12 h-12 rounded object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-zinc-200">
                        Referansebilde aktivt
                      </p>
                      <p className="text-[10px] text-zinc-500">
                        Brukes som komposisjonsanker
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        setStudioForm((prev) => ({
                          ...prev,
                          referenceImageDataUrl: null,
                        }))
                      }
                      className="p-1 text-zinc-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-2.5 px-3 rounded-lg border border-dashed border-white/15 hover:border-indigo-400/50 bg-[#10131D]/60 text-xs text-zinc-400 hover:text-zinc-200 flex items-center justify-center gap-2 transition"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Last opp referansebilde (Valgfritt)</span>
                  </button>
                )}
              </div>

              {/* Kreativitet / Guidance */}
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-zinc-400">Prompt-trofasthet (CFG)</span>
                  <span className="font-mono text-zinc-300">
                    {studioForm.creativity.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={9}
                  step={0.5}
                  value={studioForm.creativity}
                  onChange={(e) =>
                    setStudioForm((prev) => ({
                      ...prev,
                      creativity: Number(e.target.value),
                    }))
                  }
                  className="w-full studio-slider"
                />
              </div>

              {/* Seed Lås */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-zinc-400">Seed (Reproduserbarhet)</span>
                  <button
                    onClick={() =>
                      setStudioForm((prev) => ({
                        ...prev,
                        seedLocked: !prev.seedLocked,
                      }))
                    }
                    className={`flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded ${
                      studioForm.seedLocked
                        ? 'bg-indigo-500/25 text-indigo-200'
                        : 'bg-white/[0.05] text-zinc-400'
                    }`}
                  >
                    {studioForm.seedLocked ? (
                      <>
                        <Lock className="w-2.5 h-2.5" /> Låst
                      </>
                    ) : (
                      <>
                        <Unlock className="w-2.5 h-2.5" /> Tilfeldig
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="number"
                  disabled={!studioForm.seedLocked}
                  value={studioForm.seedValue}
                  onChange={(e) =>
                    setStudioForm((prev) => ({
                      ...prev,
                      seedValue: Number(e.target.value) || 100000,
                    }))
                  }
                  className="w-full bg-[#10131D] border border-white/[0.08] disabled:opacity-50 rounded-lg px-2.5 py-1.5 text-xs font-mono text-zinc-200"
                />
              </div>

              {/* Negativ Prompt */}
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  Ekstra negativt filter (hva som skal unngås)
                </label>
                <input
                  type="text"
                  placeholder="f.eks. tekst, vannmerke, uskarphet..."
                  value={studioForm.negativePrompt}
                  onChange={(e) =>
                    setStudioForm((prev) => ({
                      ...prev,
                      negativePrompt: e.target.value,
                    }))
                  }
                  className="w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-600"
                />
              </div>
            </div>
          )}
        </section>
      </aside>

      {/* SENTER-SCENE: Agent-telemetri + Bilde-lerret + Kommandolinje */}
      <main className="flex flex-col justify-between studio-dot-grid relative min-h-[640px] p-4 lg:p-6">
        {/* Topp: Live 6-Node Agent Pipeline Indikator */}
        <div className="space-y-2.5">
          <div className="studio-surface rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
              {selectedItem.graphTrace.nodes.map((node, idx) => {
                const isRunningThis =
                  isGenerating && progressEvent && progressEvent.stepIndex === idx;
                const isDoneThis =
                  !isGenerating ||
                  (progressEvent && progressEvent.stepIndex > idx);

                return (
                  <React.Fragment key={node.nodeId}>
                    <button
                      onClick={() => setShowPromptInspector((v) => !v)}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] whitespace-nowrap transition border ${
                        isRunningThis
                          ? 'bg-indigo-500/25 border-indigo-400 text-white animate-pulse'
                          : isDoneThis
                            ? 'bg-white/[0.03] border-white/[0.07] text-zinc-300 hover:border-white/20'
                            : 'bg-transparent border-white/[0.04] text-zinc-600'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isRunningThis
                            ? 'bg-indigo-400'
                            : isDoneThis
                              ? 'bg-emerald-400'
                              : 'bg-zinc-700'
                        }`}
                      />
                      <span className="font-mono text-[10px] text-zinc-500">
                        0{idx + 1}
                      </span>
                      <span>
                        {[
                          'Intensjon',
                          'Magisk Prompt',
                          'Optikk & Lys',
                          'Modellruter',
                          'AI-Syntese',
                          'Kvalitetssjekk',
                        ][idx] || node.name}
                      </span>
                    </button>
                    {idx < 5 && (
                      <span className="text-zinc-700 text-xs select-none">→</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                onClick={() => setShowPromptInspector((v) => !v)}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 flex items-center gap-1 transition"
              >
                <Eye className="w-3.5 h-3.5 text-indigo-400" />
                <span>{showPromptInspector ? 'Skjul Prompt-regi' : 'Se Magisk Prompt'}</span>
              </button>
              <button
                onClick={() => onNavigateTab('graph')}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/25 flex items-center gap-1 transition"
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Åpne Graf</span>
              </button>
            </div>
          </div>

          {/* Utvidbar Magisk Prompt-inspektør */}
          {showPromptInspector && (
            <div className="studio-surface rounded-2xl p-4 space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-semibold text-zinc-200">
                    Agent-kompilert Master Prompt (fra norsk inndata)
                  </span>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(selectedItem.masterPrompt);
                    setCopiedPrompt(true);
                    setTimeout(() => setCopiedPrompt(false), 1800);
                  }}
                  className="text-[11px] flex items-center gap-1 px-2 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" /> Kopiert
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" /> Kopier engelsk prompt
                    </>
                  )}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="bg-[#090B11] rounded-xl p-3 border border-white/[0.06]">
                  <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-1">
                    Norsk beskrivelse (Bruker)
                  </span>
                  <p className="text-zinc-200 leading-relaxed">{selectedItem.promptNo}</p>
                </div>
                <div className="bg-[#090B11] rounded-xl p-3 border border-indigo-500/20">
                  <span className="text-[10px] font-mono uppercase text-indigo-300 block mb-1">
                    Studio Master Prompt (Agent 02 + 03)
                  </span>
                  <p className="text-zinc-300 font-mono text-[11px] leading-relaxed">
                    {selectedItem.masterPrompt}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Midt: Selve Hovedbildet / Lerretet */}
        <div className="my-4 flex-1 flex flex-col items-center justify-center">
          <div className="relative group max-w-4xl w-full flex flex-col items-center">
            <div
              className={`relative rounded-2xl overflow-hidden border border-white/10 shadow-[0_28px_70px_-15px_rgba(0,0,0,0.85)] bg-[#0B0D14] transition-all duration-300 ${
                zoomed ? 'max-h-none cursor-zoom-out' : 'max-h-[54vh] cursor-zoom-in'
              }`}
              onClick={() => !splitCompareMode && setZoomed((z) => !z)}
            >
              {/* Hovedbilde */}
              <img
                src={selectedItem.imageUrl}
                alt={selectedItem.title}
                style={{
                  filter: splitCompareMode ? activeLut.cssFilter : 'none',
                }}
                className={`block w-full h-full object-contain ${
                  zoomed ? 'max-h-[82vh]' : 'max-h-[54vh]'
                }`}
              />

              {/* Før / Etter sammenlignings-lag (Original Rå vs Studio LUT Gradering) */}
              {splitCompareMode && (
                <>
                  <div
                    className="absolute inset-0 overflow-hidden pointer-events-none"
                    style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                  >
                    <img
                      src={selectedItem.compareBeforeUrl || selectedItem.imageUrl}
                      alt="Før etterbehandling"
                      className={`block w-full h-full object-contain ${
                        zoomed ? 'max-h-[82vh]' : 'max-h-[54vh]'
                      }`}
                      style={{ filter: 'contrast(0.92) saturate(0.85)' }}
                    />
                  </div>
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_12px_rgba(255,255,255,0.9)] pointer-events-none"
                    style={{ left: `${splitPercent}%` }}
                  >
                    <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-zinc-950/90 border border-white/40 flex items-center justify-center text-[10px] font-mono text-white">
                      ⇄
                    </div>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={splitPercent}
                    onChange={(e) => setSplitPercent(Number(e.target.value))}
                    onClick={(e) => e.stopPropagation()}
                    aria-label="Før og etter sammenligning"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                  />
                  <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/70 text-[10px] font-mono text-zinc-300 border border-white/10">
                    FØR: Råutkast
                  </span>
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-indigo-950/85 text-[10px] font-mono text-indigo-200 border border-indigo-400/30">
                    ETTER: {activeLut.label}
                  </span>
                </>
              )}

              {/* Live Genererings-overlegg */}
              {isGenerating && (
                <div className="absolute inset-0 bg-[#07080C]/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center mb-3">
                    <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                  </div>
                  <p className="text-sm font-medium text-white">
                    {progressEvent?.message || 'Kjører AI Agent Graph...'}
                  </p>
                  <p className="text-xs font-mono text-indigo-300 mt-1">
                    Steg {(progressEvent?.stepIndex ?? 0) + 1} av 6 · {currentTier.modelLabel}
                  </p>
                </div>
              )}
            </div>

            {/* Metadata- og hurtighandlingslinje rett under bildet */}
            <div className="mt-3 w-full flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-zinc-400">
                <span className="px-2 py-0.5 rounded bg-white/[0.05] text-zinc-200">
                  {GENRES[selectedItem.genre].shortLabel}
                </span>
                <span>
                  {selectedItem.width}×{selectedItem.height}
                </span>
                <span>·</span>
                <span>{LENSES[selectedItem.lens]?.focalBadge || 'AUTO'}</span>
                <span>·</span>
                <span>Seed #{selectedItem.seed}</span>
                <span>·</span>
                <span className="text-emerald-400">
                  {selectedItem.costNok === 0
                    ? '0,00 kr'
                    : `${selectedItem.costNok.toFixed(2).replace('.', ',')} kr`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setSplitCompareMode((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border transition ${
                    splitCompareMode
                      ? 'bg-indigo-500/25 border-indigo-400/50 text-white'
                      : 'bg-[#10131D] border-white/[0.08] text-zinc-300 hover:text-white'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  <span>Før/Etter</span>
                </button>

                <button
                  onClick={handleUpgradeSameSeed}
                  disabled={isGenerating}
                  title="Generer motivet på nytt i høyere oppløsning med nøyaktig samme Seed"
                  className="px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/30 transition disabled:opacity-50"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>Oppgrader til HD/4K</span>
                </button>

                <button
                  onClick={() => onOpenInDarkroom(selectedItem)}
                  className="px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 bg-[#10131D] hover:bg-white/[0.08] text-zinc-200 border border-white/[0.08] transition"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Mørkerom</span>
                </button>

                <button
                  onClick={() => onToggleFavorite(selectedItem.id)}
                  className={`p-1.5 rounded-lg border transition ${
                    selectedItem.isFavorite
                      ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                      : 'bg-[#10131D] border-white/[0.08] text-zinc-400 hover:text-white'
                  }`}
                  title="Lagre som favoritt"
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${selectedItem.isFavorite ? 'fill-current' : ''}`}
                  />
                </button>

                <button
                  onClick={() => setLightboxOpen(true)}
                  className="p-1.5 rounded-lg bg-[#10131D] border border-white/[0.08] text-zinc-400 hover:text-white transition"
                  title="Fullskjermsvisning"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={handleDownloadQuick}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Last ned</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bunn: Flytende Studio Command Bar (Krea / Runway-stil) */}
        <div className="max-w-4xl w-full mx-auto space-y-2">
          {generationError && (
            <div className="rounded-xl bg-rose-950/80 border border-rose-500/40 px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs text-rose-200">
              <div>
                <span className="font-semibold text-rose-100 block">
                  Generering feilet:
                </span>
                <span className="text-[11px] leading-relaxed">{generationError}</span>
              </div>
              {onClearError && (
                <button
                  onClick={onClearError}
                  className="p-1 text-rose-300 hover:text-white shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {lastEngineNotice && !generationError && (
            <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/30 px-3 py-1.5 flex items-center justify-between text-[11px] text-emerald-200">
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                {lastEngineNotice}
              </span>
              <span className="font-mono text-emerald-400/80">Seed #{selectedItem.seed}</span>
            </div>
          )}
          {/* Hurtig-idéer */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="text-[11px] text-zinc-500 shrink-0 mr-1">Prøv idé:</span>
            {QUICK_PROMPT_IDEAS.map((idea) => (
              <button
                key={idea.label}
                onClick={() =>
                  setStudioForm((prev) => ({
                    ...prev,
                    prompt: idea.prompt,
                    genre: idea.genre,
                  }))
                }
                className="text-[11px] whitespace-nowrap px-2.5 py-1 rounded-full bg-[#10131D] hover:bg-indigo-500/15 text-zinc-400 hover:text-indigo-200 border border-white/[0.07] hover:border-indigo-400/30 transition"
              >
                {idea.label}
              </button>
            ))}
          </div>

          <div className="studio-surface rounded-2xl p-3 focus-within:ring-1 focus-within:ring-indigo-400/50 transition">
            <textarea
              rows={2}
              value={studioForm.prompt}
              onChange={(e) =>
                setStudioForm((prev) => ({ ...prev, prompt: e.target.value }))
              }
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  triggerGenerate();
                }
              }}
              placeholder="Beskriv bildet du vil skape på norsk eller engelsk (f.eks. «En rød sportsbil på Trollstigen i regnvær ved solnedgang» eller «Minimalistisk logo med teksten NORDKAPP»)..."
              className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 resize-none focus:outline-none leading-relaxed"
            />

            <div className="mt-2 pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setStudioForm((prev) => ({
                      ...prev,
                      magicPrompt: !prev.magicPrompt,
                    }))
                  }
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                    studioForm.magicPrompt
                      ? 'bg-indigo-500/20 border-indigo-400/40 text-indigo-200'
                      : 'bg-white/[0.04] border-white/[0.07] text-zinc-400'
                  }`}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Magisk Prompt {studioForm.magicPrompt ? 'PÅ' : 'AV'}</span>
                </button>

                {/* Antall varianter */}
                <div className="flex items-center gap-1 bg-white/[0.04] rounded-lg p-0.5 border border-white/[0.06]">
                  {[1, 2].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() =>
                        setStudioForm((prev) => ({ ...prev, batchCount: count }))
                      }
                      className={`px-2 py-0.5 rounded text-[11px] font-mono transition ${
                        studioForm.batchCount === count
                          ? 'bg-indigo-500/30 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {count}x
                    </button>
                  ))}
                </div>

                <span className="text-[11px] font-mono text-zinc-500 hidden sm:inline">
                  Est. pris:{' '}
                  <strong className="text-emerald-400 font-medium">
                    {totalEstNok === 0
                      ? '0,00 kr (Gratis)'
                      : `${totalEstNok.toFixed(2).replace('.', ',')} kr`}
                  </strong>
                </span>
              </div>

              <button
                type="button"
                disabled={isGenerating || !studioForm.prompt.trim()}
                onClick={() => triggerGenerate()}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-500/25 transition"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Genererer...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generer bilde</span>
                    <span className="text-[10px] font-mono opacity-75 hidden sm:inline">
                      ⌘↵
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* HØYRE DOKK: Filmrull / Historikk & Oppskrifter */}
      <aside className="border-t lg:border-t-0 lg:border-l border-white/[0.07] bg-[#0A0C13] p-3.5 overflow-y-auto lg:max-h-[calc(100vh-3.5rem)]">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Studio-filmrull ({items.length})
          </span>
          <button
            onClick={() => onNavigateTab('gallery')}
            className="text-[11px] text-indigo-400 hover:text-indigo-300"
          >
            Se alle →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-2.5">
          {items.map((item) => {
            const isSelected = item.id === selectedItem.id;
            return (
              <button
                key={item.id}
                onClick={() => handleLoadRecipe(item)}
                className={`group relative rounded-xl overflow-hidden border text-left transition ${
                  isSelected
                    ? 'border-indigo-400 ring-2 ring-indigo-500/30'
                    : 'border-white/[0.07] hover:border-white/20'
                }`}
              >
                <div className="aspect-[16/10] bg-[#111420] overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="p-2 bg-[#0F121B]">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-mono text-indigo-300">
                      {GENRES[item.genre].shortLabel}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">
                      {item.costNok === 0
                        ? '0 kr'
                        : `${Math.round(item.costNok * 100)} øre`}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-300 truncate mt-0.5">
                    {item.promptNo}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Fullskjerms Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xl flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 right-5 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={selectedItem.imageUrl}
            alt={selectedItem.title}
            className="max-w-[95vw] max-h-[90vh] object-contain rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
