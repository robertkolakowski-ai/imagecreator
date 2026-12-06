import React, { useMemo, useRef, useState } from 'react';
import {
  ASPECT_RATIOS,
  GENRES,
  LENSES,
  LIGHTING_PRESETS,
  QUALITY_TIERS,
} from '@agents/studio-graph/catalog';
import { parseSemanticStudioIntent } from '@agents/studio-graph/intentParser';
import {
  AspectRatioId,
  GenreId,
  LensPresetId,
  LightingPresetId,
  QualityTierId,
  SpecialistModelId,
  StudioGenerationRequest,
} from '@agents/types';
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Brush,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Columns2,
  Copy,
  Cpu,
  Download,
  Eye,
  Film,
  GitBranch,
  Heart,
  ImagePlus,
  Lightbulb,
  Loader2,
  Lock,
  Maximize2,
  Plus,
  Puzzle,
  RefreshCw,
  ScanEye,
  SlidersHorizontal,
  Sparkles,
  SunMedium,
  Unlock,
  Wand2,
  X,
} from 'lucide-react';
import { QUICK_PROMPT_IDEAS } from '../data/presets';
import { SynthesisProgressEvent } from '../services/imageEngine';
import {
  analyzeImageWithDirector,
  PhotoCritiqueReport,
} from '../services/photoCritic';
import {
  analyzePromptQuality,
  buildThreePromptSuggestions,
  LINKEDIN_QUICK_PRESETS,
  STEP_BY_STEP_BUILDER,
} from '../services/promptCoach';
import {
  DarkroomAdjustments,
  LUT_PRESETS,
  MainTabId,
  ProviderApiKeys,
  StudioImageItem,
} from '../types/studio';

export interface StudioFormState {
  prompt: string;
  negativePrompt: string;
  genre: GenreId;
  qualityTier: QualityTierId;
  aspectRatio: AspectRatioId;
  lens: LensPresetId;
  lighting: LightingPresetId;
  specialistModel: SpecialistModelId;
  magicPrompt: boolean;
  seedLocked: boolean;
  seedValue: number;
  creativity: number;
  batchCount: number;
  referenceImageDataUrl: string | null;
}

interface StudioViewProps {
  items: StudioImageItem[];
  selectedItem: StudioImageItem;
  onSelectItem: (item: StudioImageItem) => void;
  onToggleFavorite: (id: string) => void;
  onOpenInDarkroom: (item: StudioImageItem) => void;
  onOpenDarkroomWithTool?: (
    item: StudioImageItem,
    tool: 'grade' | 'inpaint' | 'cutout',
    presetAdjustments?: DarkroomAdjustments
  ) => void;
  onNavigateTab: (tab: MainTabId) => void;
  onGenerate: (req: StudioGenerationRequest) => Promise<unknown>;
  isGenerating: boolean;
  progressEvent: SynthesisProgressEvent | null;
  generationError?: string | null;
  onClearError?: () => void;
  lastEngineNotice?: string | null;
  uploadPromptBanner?: boolean;
  onDismissUploadBanner?: () => void;
  apiKeys: ProviderApiKeys;
  studioForm: StudioFormState;
  setStudioForm: React.Dispatch<React.SetStateAction<StudioFormState>>;
}

const SPECIALIST_MODEL_OPTIONS: Array<{
  id: SpecialistModelId;
  label: string;
  hint: string;
}> = [
  {
    id: 'auto',
    label: 'AI Auto-Ruter (Anbefalt)',
    hint: 'Velger beste modell automatisk ut fra om du lager foto, portrett, tekst/logo eller redigerer et bilde.',
  },
  {
    id: 'flux_photoreal',
    label: 'FLUX Pro / Schnell · Foto & Portrett',
    hint: 'Best på naturlig hudtekstur, lysfysikk, norsk natur, mat og arkitektur.',
  },
  {
    id: 'flux_kontext_edit',
    label: 'FLUX.1 Kontext · Bilderedigering & LinkedIn',
    hint: 'Endrer klær, lys og bakgrunn på et opplastet bilde mens personens ansikt beholdes 100 % likt!',
  },
  {
    id: 'ideogram_text',
    label: 'Ideogram V3 · Tekst, Skilt & Plakat',
    hint: 'Spesialist på feilfri bokstavering i plakater, skilt og bokomslag (krever FAL_KEY for Pro, ellers FLUX).',
  },
  {
    id: 'recraft_vector',
    label: 'Recraft V3 · Logo & Vektordesign',
    hint: 'Designernes favoritt for rene merkevarelogoer, ikoner og skandinavisk grafikk.',
  },
  {
    id: 'gpt_image',
    label: 'OpenAI GPT Image / DALL·E 3',
    hint: 'God på lange sammensatte instrukser, men har strengere sensur på ekte ansikter (krever OPENAI_API_KEY).',
  },
  {
    id: 'imagen3',
    label: 'Google Imagen 3',
    hint: 'Sterk på rene produktbilder og jevn kommersiell lyssetting (krever GEMINI_API_KEY).',
  },
];

async function compressImageToDataUrl(file: File, maxDim = 1152): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(64, Math.round(img.width * scale));
      const h = Math.max(64, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export const StudioView: React.FC<StudioViewProps> = ({
  items,
  selectedItem,
  onSelectItem,
  onToggleFavorite,
  onOpenInDarkroom,
  onOpenDarkroomWithTool,
  onNavigateTab,
  onGenerate,
  isGenerating,
  progressEvent,
  generationError,
  onClearError,
  lastEngineNotice,
  uploadPromptBanner,
  onDismissUploadBanner,
  apiKeys,
  studioForm,
  setStudioForm,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showPromptInspector, setShowPromptInspector] = useState(false);
  const [activeHelperDrawer, setActiveHelperDrawer] = useState<
    null | 'enhance3' | 'linkedin' | 'builder'
  >(null);
  const [splitCompareMode, setSplitCompareMode] = useState(false);
  const [splitPercent, setSplitPercent] = useState(50);
  const [zoomed, setZoomed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [critiqueReport, setCritiqueReport] =
    useState<PhotoCritiqueReport | null>(null);
  const [critiqueRunning, setCritiqueRunning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const promptInputRef = useRef<HTMLTextAreaElement>(null);

  const handleRunPhotoCritique = async () => {
    if (critiqueRunning) return;
    setCritiqueRunning(true);
    try {
      const rep = await analyzeImageWithDirector(selectedItem, apiKeys);
      setCritiqueReport(rep);
    } finally {
      setCritiqueRunning(false);
    }
  };

  const handleApplyCritiqueKontext = async () => {
    if (!critiqueReport || isGenerating) return;
    const promptNo = critiqueReport.suggestedKontextPromptNo;
    setStudioForm((prev) => ({
      ...prev,
      referenceImageDataUrl: selectedItem.imageUrl,
      specialistModel: 'flux_kontext_edit',
      prompt: promptNo,
    }));
    setCritiqueReport(null);
    await onGenerate({
      prompt: promptNo,
      genre: selectedItem.genre,
      qualityTier: studioForm.qualityTier,
      aspectRatio: selectedItem.aspectRatio,
      lens: selectedItem.lens,
      lighting: selectedItem.lighting,
      specialistModel: 'flux_kontext_edit',
      magicPrompt: true,
      creativity: 3.5,
      batchCount: 1,
      hasReferenceImage: true,
      referenceImageDataUrl: selectedItem.imageUrl,
    });
  };

  const hasPaidKey = Boolean(
    apiKeys.falKey.trim() ||
      apiKeys.togetherKey.trim() ||
      apiKeys.openaiKey.trim() ||
      apiKeys.geminiKey.trim()
  );

  const currentTier = QUALITY_TIERS[studioForm.qualityTier];
  const currentAspect = ASPECT_RATIOS[studioForm.aspectRatio];
  const currentGenre = GENRES[studioForm.genre];
  const currentLens = LENSES[studioForm.lens];
  const currentLighting = LIGHTING_PRESETS[studioForm.lighting];
  const currentSpecialistInfo =
    SPECIALIST_MODEL_OPTIONS.find((m) => m.id === studioForm.specialistModel) ??
    SPECIALIST_MODEL_OPTIONS[0];

  const effectiveUnitNok =
    studioForm.qualityTier === 'free' || !hasPaidKey ? 0 : currentTier.costNok;
  const totalEstNok = effectiveUnitNok * studioForm.batchCount;

  // Sanntids Norsk Prompt-Coach!
  const coach = useMemo(
    () =>
      analyzePromptQuality(
        studioForm.prompt,
        studioForm.genre,
        Boolean(studioForm.referenceImageDataUrl),
        studioForm.aspectRatio,
        studioForm.lens,
        studioForm.specialistModel
      ),
    [
      studioForm.prompt,
      studioForm.genre,
      studioForm.referenceImageDataUrl,
      studioForm.aspectRatio,
      studioForm.lens,
      studioForm.specialistModel,
    ]
  );

  const threeSuggestions = useMemo(
    () =>
      buildThreePromptSuggestions(
        studioForm.prompt,
        studioForm.genre,
        Boolean(studioForm.referenceImageDataUrl)
      ),
    [studioForm.prompt, studioForm.genre, studioForm.referenceImageDataUrl]
  );

  const appendChipToPrompt = (fragment: string) => {
    setStudioForm((prev) => {
      const trimmed = prev.prompt.trim().replace(/[,.]+$/, '');
      const nextPrompt = trimmed ? `${trimmed}, ${fragment}` : fragment;
      return { ...prev, prompt: nextPrompt };
    });
    promptInputRef.current?.focus();
  };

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
      specialistModel: studioForm.specialistModel,
      magicPrompt: studioForm.magicPrompt,
      seed: studioForm.seedLocked ? studioForm.seedValue : null,
      creativity: studioForm.creativity,
      batchCount: studioForm.batchCount,
      preferredProvider: apiKeys.activeProvider,
      hasReferenceImage: Boolean(studioForm.referenceImageDataUrl),
      referenceImageDataUrl: studioForm.referenceImageDataUrl,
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

  const handleEditCurrentImageWithKontext = () => {
    setStudioForm((prev) => ({
      ...prev,
      referenceImageDataUrl: selectedItem.imageUrl,
      specialistModel: 'flux_kontext_edit',
      prompt: '',
    }));
    setActiveHelperDrawer('linkedin');
    setTimeout(() => promptInputRef.current?.focus(), 60);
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

  const handleReferenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageToDataUrl(file);
    setStudioForm((prev) => ({
      ...prev,
      referenceImageDataUrl: compressed,
      specialistModel: 'flux_kontext_edit',
    }));
    onDismissUploadBanner?.();
  };

  const activeLut =
    LUT_PRESETS.find(
      (l) => l.id === (selectedItem.darkroom?.lutId || selectedItem.graphTrace.recommendedLut)
    ) ?? LUT_PRESETS[1];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[330px_minmax(0,1fr)_210px] xl:grid-cols-[350px_minmax(0,1fr)_236px] min-h-[calc(100vh-3.5rem)]">
      {/* VENSTRE DOKK: Kvalitet, Modellvalg, Sjanger, Format & Kamera */}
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
          <button
            type="button"
            onClick={() => onNavigateTab('economy')}
            className="mt-2 w-full py-1.5 px-2.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-400/25 text-[11px] text-indigo-200 flex items-center justify-between transition"
          >
            <span>🔑 Slik lager og legger du inn nøkler</span>
            <span className="font-mono text-indigo-300">Steg-for-steg →</span>
          </button>
        </section>

        {/* NY: Spesialist-modell & Kunnskap */}
        <section className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <Cpu className="w-3.5 h-3.5 text-indigo-400" />
              <span>AI-Generator / Spesialist</span>
            </label>
            <button
              type="button"
              onClick={() => onNavigateTab('guide')}
              className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              <BookOpen className="w-3 h-3" />
              <span>Hvem er best?</span>
            </button>
          </div>
          <select
            value={studioForm.specialistModel}
            onChange={(e) =>
              setStudioForm((prev) => ({
                ...prev,
                specialistModel: e.target.value as SpecialistModelId,
              }))
            }
            className="w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-indigo-400"
          >
            {SPECIALIST_MODEL_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id} className="bg-[#10131D]">
                {opt.label}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-zinc-500 leading-snug">
            {currentSpecialistInfo.hint}
          </p>
        </section>

        {/* Bilde-opplasting / FLUX Kontext Redigering & LinkedIn */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              2. Eget Bilde / LinkedIn-modus
            </span>
            <span className="text-[10px] font-mono text-emerald-400">
              FLUX Kontext
            </span>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleReferenceUpload}
            className="hidden"
          />

          {studioForm.referenceImageDataUrl ? (
            <div className="rounded-xl border border-indigo-400/45 bg-indigo-500/10 p-2.5 space-y-2">
              <div className="flex items-center gap-2.5">
                <img
                  src={studioForm.referenceImageDataUrl}
                  alt="Kildebilde for redigering"
                  className="w-12 h-12 rounded-lg object-cover border border-white/15 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-indigo-100">
                    Bilde-redigering aktiv!
                  </p>
                  <p className="text-[10px] text-indigo-200/80 leading-snug">
                    FLUX Kontext beholder ansikt/motiv og endrer kun det du beskriver under.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setStudioForm((prev) => ({
                      ...prev,
                      referenceImageDataUrl: null,
                      specialistModel:
                        prev.specialistModel === 'flux_kontext_edit'
                          ? 'auto'
                          : prev.specialistModel,
                    }))
                  }
                  title="Fjern opplastet bilde og gå tilbake til vanlig tekst-til-bilde"
                  className="p-1.5 rounded-lg bg-black/30 text-zinc-300 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setActiveHelperDrawer('linkedin')}
                className="w-full py-1.5 px-2.5 rounded-lg bg-indigo-500/25 hover:bg-indigo-500/35 text-[11px] font-medium text-indigo-100 flex items-center justify-center gap-1.5 transition"
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>Velg ferdig LinkedIn-stil for bildet →</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`w-full py-2.5 px-3 rounded-xl border border-dashed text-left transition flex items-center gap-2.5 ${
                uploadPromptBanner
                  ? 'border-indigo-400 bg-indigo-500/15 text-white ring-2 ring-indigo-500/30'
                  : 'border-white/15 hover:border-indigo-400/50 bg-[#10131D]/70 text-zinc-300'
              }`}
            >
              <ImagePlus className="w-4 h-4 text-indigo-400 shrink-0" />
              <div className="min-w-0">
                <span className="text-xs font-medium block">
                  Last opp foto / selfie for redigering
                </span>
                <span className="text-[10px] text-zinc-500 block">
                  Tilpass til LinkedIn eller endre klær/bakgrunn
                </span>
              </div>
            </button>
          )}
        </section>

        {/* 3. Bildesjanger */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              3. Bildesjanger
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

        {/* 4. Bildeformat (Aspect Ratio) */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              4. Bildeformat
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

        {/* 5. Virtuelt Kamera & Lys med folkelige forklaringer */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              5. Optikk & Lyssetting
            </span>
            <span className="text-[10px] font-mono text-indigo-300">
              {currentGenre.isPhotographic ? 'Fysisk Kamera' : 'Stil-regi'}
            </span>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] text-zinc-400 mb-1">
              <Camera className="w-3.5 h-3.5 text-zinc-500" />
              <span>Linse / Avstand til motiv</span>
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
            <p className="text-[11px] text-zinc-500 mt-1 leading-snug">
              {currentLens.description}
            </p>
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
                    {lt.label}
                  </option>
                );
              })}
            </select>
            <p className="text-[11px] text-zinc-500 mt-1 leading-snug">
              {currentLighting.description}
            </p>
          </div>
        </section>

        {/* 6. Avansert kontroll */}
        <section className="pt-1 border-t border-white/[0.06]">
          <button
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full flex items-center justify-between py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200"
          >
            <span>Avansert kontroll (Seed & Filter)</span>
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {showAdvanced && (
            <div className="mt-3 space-y-3.5">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-zinc-400">Prompt-trofasthet</span>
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
                <p className="text-[10px] text-zinc-500 mt-0.5">
                  3.5–5.0 gir mest naturlig fotorealisme. Høyere tall følger teksten mer bokstavelig.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-zinc-400">Seed (Lås komposisjon)</span>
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
                <p className="text-[10px] text-zinc-500 mt-0.5">
                  Lås Seed når du liker utsnittet og bare vil finjustere små ting i teksten.
                </p>
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  Ekstra negativt filter (hva som skal unngås)
                </label>
                <input
                  type="text"
                  placeholder="f.eks. briller, tekst, vannmerke..."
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

      {/* SENTER-SCENE: Agent-telemetri + Bilde-lerret + Interaktiv Prompt-Coach */}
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
                onClick={() => onNavigateTab('overview')}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-500/30 flex items-center gap-1 transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Slik fungerer alt</span>
              </button>
              <button
                onClick={() => onNavigateTab('graph')}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 flex items-center gap-1 transition"
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Graf</span>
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
                    Slik oversatte og beriket Agent-grafen beskrivelsen din:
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
                    Din norske beskrivelse
                  </span>
                  <p className="text-zinc-200 leading-relaxed">{selectedItem.promptNo}</p>
                </div>
                <div className="bg-[#090B11] rounded-xl p-3 border border-indigo-500/20">
                  <span className="text-[10px] font-mono uppercase text-indigo-300 block mb-1">
                    Engelsk Master Prompt sendt til {selectedItem.modelLabel}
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
                zoomed ? 'max-h-none cursor-zoom-out' : 'max-h-[50vh] cursor-zoom-in'
              }`}
              onClick={() => !splitCompareMode && setZoomed((z) => !z)}
            >
              <img
                src={selectedItem.imageUrl}
                alt={selectedItem.title}
                style={{
                  filter: splitCompareMode ? activeLut.cssFilter : 'none',
                }}
                className={`block w-full h-full object-contain ${
                  zoomed ? 'max-h-[80vh]' : 'max-h-[50vh]'
                }`}
              />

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
                        zoomed ? 'max-h-[80vh]' : 'max-h-[50vh]'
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

              {isGenerating && (
                <div className="absolute inset-0 bg-[#07080C]/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center mb-3">
                    <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                  </div>
                  <p className="text-sm font-medium text-white">
                    {progressEvent?.message || 'Kjører AI Agent Graph...'}
                  </p>
                  <p className="text-xs font-mono text-indigo-300 mt-1">
                    Steg {(progressEvent?.stepIndex ?? 0) + 1} av 6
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
                  onClick={handleRunPhotoCritique}
                  disabled={critiqueRunning}
                  title="La AI Foto-Regissøren vurdere lys, farge og skarphet og foreslå 1-klikks forbedring"
                  className="px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-400/35 transition"
                >
                  {critiqueRunning ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ScanEye className="w-3.5 h-3.5" />
                  )}
                  <span>AI-Regissør</span>
                </button>

                <button
                  onClick={handleEditCurrentImageWithKontext}
                  title="Bruk FLUX.1 Kontext for å endre klær, bakgrunn eller lys på akkurat dette bildet"
                  className="px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200 border border-indigo-400/35 transition"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Kontext</span>
                </button>

                <button
                  onClick={() =>
                    onOpenDarkroomWithTool
                      ? onOpenDarkroomWithTool(selectedItem, 'inpaint')
                      : onOpenInDarkroom(selectedItem)
                  }
                  title="Mal med pensel over området du vil endre, eller klipp ut bakgrunnen"
                  className="px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 bg-[#10131D] hover:bg-white/[0.08] text-zinc-200 border border-white/[0.08] transition"
                >
                  <Brush className="w-3.5 h-3.5 text-violet-400" />
                  <span>Pensel / BG</span>
                </button>

                <button
                  onClick={() => onNavigateTab('video')}
                  title="Lag en 5 sekunders video av dette bildet"
                  className="px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 bg-[#10131D] hover:bg-white/[0.08] text-zinc-200 border border-white/[0.08] transition"
                >
                  <Film className="w-3.5 h-3.5 text-sky-400" />
                  <span>Lag Video</span>
                </button>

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
                  <span>HD/4K</span>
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

            {/* AI Foto-Regissør / Bildekritikk-rapport */}
            {critiqueReport && (
              <div className="mt-3 w-full rounded-2xl bg-[#0D111C] border border-emerald-400/35 p-4 space-y-3 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-mono text-xs font-bold">
                      {critiqueReport.overallScore}/10
                    </span>
                    <span className="text-xs font-semibold text-white">
                      AI Foto-Regissør {critiqueReport.usedVisionAi ? '(Vision AI + Optisk måling)' : '(Optisk Lys- & Pikselmåling)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-400">
                    <span>Lys {critiqueReport.exposureScore}</span>
                    <span>Farge {critiqueReport.colorScore}</span>
                    <span>Skarphet {critiqueReport.sharpnessScore}</span>
                    <button
                      onClick={() => setCritiqueReport(null)}
                      className="text-zinc-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-zinc-200 font-medium">
                  {critiqueReport.headlineNo}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-emerald-500/[0.06] border border-emerald-500/20 space-y-1">
                    <span className="font-semibold text-emerald-300 block">
                      Sterke sider:
                    </span>
                    {critiqueReport.strengthsNo.map((s, i) => (
                      <p key={i} className="text-zinc-300 leading-snug">
                        • {s}
                      </p>
                    ))}
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-500/[0.06] border border-amber-500/20 space-y-1">
                    <span className="font-semibold text-amber-300 block">
                      Anbefalte forbedringer:
                    </span>
                    {critiqueReport.improvementsNo.map((imp, i) => (
                      <p key={i} className="text-zinc-300 leading-snug">
                        • {imp}
                      </p>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    onClick={() => {
                      if (onOpenDarkroomWithTool) {
                        onOpenDarkroomWithTool(
                          selectedItem,
                          'grade',
                          critiqueReport.recommendedDarkroom
                        );
                      } else {
                        onOpenInDarkroom(selectedItem);
                      }
                      setCritiqueReport(null);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>
                      1-Klikks Lys- & Fargefiks i Mørkerom ({critiqueReport.darkroomSummaryNo}) · 0 kr
                    </span>
                  </button>

                  <button
                    onClick={handleApplyCritiqueKontext}
                    disabled={isGenerating}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>1-Klikks FLUX Kontext-forbedring</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bunn: Interaktiv Prompt-Coach + Studio Command Bar */}
        <div className="max-w-4xl w-full mx-auto space-y-2.5">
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

          {/* Smart Oppsett-Rådgiver når teksten ber om LinkedIn / Portrett / Logo */}
          {coach.setupRecommendation && (
            <div className="rounded-xl bg-indigo-950/60 border border-indigo-400/35 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-start gap-2 text-indigo-100">
                <Lightbulb className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  {coach.setupRecommendation.reason}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const rec = coach.setupRecommendation!;
                  setStudioForm((prev) => ({
                    ...prev,
                    ...(rec.genre ? { genre: rec.genre } : {}),
                    ...(rec.aspectRatio ? { aspectRatio: rec.aspectRatio } : {}),
                    ...(rec.lens ? { lens: rec.lens } : {}),
                    ...(rec.lighting ? { lighting: rec.lighting } : {}),
                    ...(rec.specialistModel
                      ? { specialistModel: rec.specialistModel }
                      : {}),
                  }));
                }}
                className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-medium whitespace-nowrap shrink-0 transition"
              >
                {coach.setupRecommendation.actionLabel}
              </button>
            </div>
          )}

          {/* HJELPE-SKUFF 1: 3 Ferdige Mester-Forslag basert på brukerens ord */}
          {activeHelperDrawer === 'enhance3' && (
            <div className="studio-surface rounded-2xl p-4 space-y-3 border border-indigo-400/35 animate-fadeIn">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-semibold text-white">
                    3 forbedrede prompt-forslag ut fra ideen din (klikk for å bruke):
                  </span>
                </div>
                <button
                  onClick={() => setActiveHelperDrawer(null)}
                  className="p-1 text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {threeSuggestions.map((sug) => (
                  <div
                    key={sug.id}
                    className="rounded-xl bg-[#090B11] border border-white/[0.08] hover:border-indigo-400/45 p-3 flex flex-col justify-between gap-2.5 transition"
                  >
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 inline-block">
                        {sug.styleBadge}
                      </span>
                      <p className="text-xs font-medium text-white">{sug.title}</p>
                      <p className="text-[11px] text-zinc-300 leading-relaxed">
                        «{sug.promptNo}»
                      </p>
                      <p className="text-[10px] text-emerald-300/85 leading-snug pt-1 border-t border-white/[0.05]">
                        ✓ {sug.whyItWorks}
                      </p>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setStudioForm((prev) => ({
                            ...prev,
                            prompt: sug.promptNo,
                            genre: sug.recommendedGenre,
                            aspectRatio: sug.recommendedAspect,
                            lens: sug.recommendedLens,
                            lighting: sug.recommendedLighting,
                            specialistModel: sug.recommendedSpecialist,
                          }));
                          setActiveHelperDrawer(null);
                        }}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-medium transition"
                      >
                        Bruk tekst + optimalt kamera
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStudioForm((prev) => ({
                            ...prev,
                            prompt: sug.promptNo,
                          }));
                          setActiveHelperDrawer(null);
                        }}
                        className="w-full py-1 px-2.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-zinc-300 text-[10px] transition"
                      >
                        Kun bruk teksten
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* HJELPE-SKUFF 2: LinkedIn & Portrett-Studio */}
          {activeHelperDrawer === 'linkedin' && (
            <div className="studio-surface rounded-2xl p-4 space-y-3 border border-indigo-400/35 animate-fadeIn">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-semibold text-white">
                    Portrett- & LinkedIn-assistent (FLUX.1 Kontext & 85mm Portrett)
                  </span>
                </div>
                <button
                  onClick={() => setActiveHelperDrawer(null)}
                  className="p-1 text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl bg-[#090B11] border border-white/[0.07] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <span className="font-medium text-zinc-100 block">
                    {studioForm.referenceImageDataUrl
                      ? '✓ Bilde er lastet inn – velg ønsket LinkedIn-stil under!'
                      : 'Vil du tilpasse et bilde av deg selv til LinkedIn (beholde ansiktet)?'}
                  </span>
                  <span className="text-[11px] text-zinc-400 block">
                    Last opp en vanlig selfie i godt lys, så bytter FLUX Kontext antrekk og bakgrunn uten å endre utseendet ditt.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-indigo-500/25 hover:bg-indigo-500/35 border border-indigo-400/40 text-indigo-100 font-medium whitespace-nowrap shrink-0"
                >
                  {studioForm.referenceImageDataUrl
                    ? 'Bytt opplastet foto'
                    : 'Last opp eget foto'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {LINKEDIN_QUICK_PRESETS.map((lp) => (
                  <button
                    key={lp.id}
                    type="button"
                    onClick={() => {
                      setStudioForm((prev) => ({
                        ...prev,
                        prompt: lp.promptNo,
                        genre: 'portrait',
                        aspectRatio: lp.aspectRatio,
                        lens: lp.lens,
                        lighting: lp.lighting,
                        specialistModel:
                          lp.mode === 'edit_uploaded'
                            ? 'flux_kontext_edit'
                            : 'flux_photoreal',
                      }));
                      if (
                        lp.mode === 'edit_uploaded' &&
                        !studioForm.referenceImageDataUrl
                      ) {
                        fileInputRef.current?.click();
                      }
                      setActiveHelperDrawer(null);
                    }}
                    className="p-2.5 rounded-xl bg-[#090B11] hover:bg-indigo-500/15 border border-white/[0.07] hover:border-indigo-400/40 text-left transition"
                  >
                    <div className="text-xs font-medium text-white">{lp.label}</div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      {lp.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* HJELPE-SKUFF 3: Steg-for-steg Oppskriftsbygger */}
          {activeHelperDrawer === 'builder' && (
            <div className="studio-surface rounded-2xl p-4 space-y-3 border border-indigo-400/35 animate-fadeIn">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Puzzle className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-semibold text-white">
                    Steg-for-steg Prompt-Bygger (klikk på klossene for å bygge setningen)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setStudioForm((prev) => ({ ...prev, prompt: '' }))
                    }
                    className="text-[11px] text-zinc-400 hover:text-white"
                  >
                    Tøm tekst
                  </button>
                  <button
                    onClick={() => setActiveHelperDrawer(null)}
                    className="p-1 text-zinc-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {STEP_BY_STEP_BUILDER.map((cat) => (
                  <div key={cat.id} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[11px] font-semibold text-indigo-200">
                        {cat.stepTitle}
                      </span>
                      <span className="text-[10px] text-zinc-500 hidden sm:inline">
                        {cat.helpText}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {cat.options.map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => appendChipToPrompt(opt.text)}
                          className="text-[11px] px-2.5 py-1 rounded-lg bg-[#090B11] hover:bg-indigo-500/20 text-zinc-300 hover:text-white border border-white/[0.07] hover:border-indigo-400/40 transition flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3 text-indigo-400" />
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Verktøylinje for Prompt-hjelp & Hurtig-idéer */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setActiveHelperDrawer((cur) =>
                    cur === 'enhance3' ? null : 'enhance3'
                  )
                }
                className={`text-xs px-3 py-1.5 rounded-xl font-medium flex items-center gap-1.5 border transition ${
                  activeHelperDrawer === 'enhance3'
                    ? 'bg-indigo-500/30 border-indigo-400 text-white'
                    : 'bg-indigo-500/15 hover:bg-indigo-500/25 border-indigo-400/35 text-indigo-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                <span>Forbedre prompt (3 forslag)</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveHelperDrawer((cur) =>
                    cur === 'linkedin' ? null : 'linkedin'
                  )
                }
                className={`text-xs px-3 py-1.5 rounded-xl font-medium flex items-center gap-1.5 border transition ${
                  activeHelperDrawer === 'linkedin'
                    ? 'bg-indigo-500/30 border-indigo-400 text-white'
                    : 'bg-[#10131D] hover:bg-white/[0.06] border-white/[0.09] text-zinc-200'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
                <span>LinkedIn & Portrett-hjelper</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveHelperDrawer((cur) =>
                    cur === 'builder' ? null : 'builder'
                  )
                }
                className={`text-xs px-3 py-1.5 rounded-xl font-medium flex items-center gap-1.5 border transition ${
                  activeHelperDrawer === 'builder'
                    ? 'bg-indigo-500/30 border-indigo-400 text-white'
                    : 'bg-[#10131D] hover:bg-white/[0.06] border-white/[0.09] text-zinc-200'
                }`}
              >
                <Puzzle className="w-3.5 h-3.5 text-amber-400" />
                <span>Bygg med mal</span>
              </button>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto max-w-full">
              {QUICK_PROMPT_IDEAS.slice(0, 3).map((idea) => (
                <button
                  key={idea.label}
                  onClick={() =>
                    setStudioForm((prev) => ({
                      ...prev,
                      prompt: idea.prompt,
                      genre: idea.genre,
                    }))
                  }
                  className="text-[11px] whitespace-nowrap px-2.5 py-1 rounded-full bg-[#10131D] hover:bg-indigo-500/15 text-zinc-400 hover:text-indigo-200 border border-white/[0.07] transition"
                >
                  {idea.label}
                </button>
              ))}
            </div>
          </div>

          {/* Selve Prompt-Boksen med innebygd Sanntids Prompt-Coach */}
          <div className="studio-surface rounded-2xl p-3.5 focus-within:ring-1 focus-within:ring-indigo-400/50 transition space-y-2.5">
            {/* Topp-rad i promptboksen: Prompt-styrke & dimensjonssjekk */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-zinc-300">
                  Prompt-styrke:
                </span>
                <div className="w-20 h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      coach.score >= 75
                        ? 'bg-emerald-400'
                        : coach.score >= 45
                          ? 'bg-indigo-400'
                          : 'bg-amber-400'
                    }`}
                    style={{ width: `${Math.max(8, coach.score)}%` }}
                  />
                </div>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    coach.score >= 75
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : coach.score >= 45
                        ? 'bg-indigo-500/15 text-indigo-300'
                        : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {coach.levelLabel}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {coach.dimensions.map((dim) => (
                  <span
                    key={dim.id}
                    title={dim.hint}
                    className={`text-[10px] px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                      dim.present
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                        : 'bg-white/[0.02] border-white/[0.06] text-zinc-500'
                    }`}
                  >
                    <span>{dim.present ? '✓' : '○'}</span>
                    <span>{dim.label}</span>
                  </span>
                ))}
              </div>
            </div>

            <textarea
              ref={promptInputRef}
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
              placeholder={
                studioForm.referenceImageDataUrl
                  ? 'Beskriv med vanlige ord hva du vil endre på bildet (f.eks. «kan du fjerne en større del av rynkene, uten slips, lyst nordisk kontor»)...'
                  : 'Beskriv motivet på vanlig norsk (f.eks. «Ung dame i beige ullkåpe foran Operaen i Oslo i blåtime, uten tekst»)...'
              }
              className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 resize-none focus:outline-none leading-relaxed"
            />

            {/* Sanntids bekreftelse på hvordan AI forstår beskjeden (fanger negasjoner, gradering og retusj) */}
            {studioForm.prompt.trim().length > 3 && (() => {
              const liveParsed = parseSemanticStudioIntent(studioForm.prompt);
              return (
                <div className="rounded-xl bg-indigo-500/[0.07] border border-indigo-400/20 px-3 py-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-semibold text-indigo-300 mr-1">
                    AI-forståelse:
                  </span>
                  {liveParsed.detectedActionsNo.map((act) => (
                    <span
                      key={act}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-200"
                    >
                      ✓ {act}
                    </span>
                  ))}
                  {liveParsed.extractedNegativesEn.length > 0 && (
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/30 text-amber-200">
                      Blokkert: {liveParsed.extractedNegativesEn.join(', ')}
                    </span>
                  )}
                </div>
              );
            })()}

            {/* Konkret norsk råd + 1-klikks byggeklosser for det som mangler! */}
            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{coach.coachAdvice}</span>
              </p>

              {coach.quickChips.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-mono uppercase text-zinc-500 mr-0.5">
                    Legg til med 1 klikk:
                  </span>
                  {coach.quickChips.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => appendChipToPrompt(chip.appendText)}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/25 text-indigo-200 border border-indigo-400/25 hover:border-indigo-400/50 transition"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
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
                  <span>Magisk Regi {studioForm.magicPrompt ? 'PÅ' : 'AV'}</span>
                </button>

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
                    <span>
                      {studioForm.referenceImageDataUrl
                        ? 'Rediger bilde (Kontext)'
                        : 'Generer bilde'}
                    </span>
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
