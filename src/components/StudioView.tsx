import { restoreStudioForm } from '../services/restoreStudioForm';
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
  GitCompare,
  Heart,
  ImagePlus,
  Lightbulb,
  Package,
  Loader2,
  Lock,
  Maximize2,
  MoreHorizontal,
  Plus,
  RefreshCw,
  ScanEye,
  Share2,
  SlidersHorizontal,
  Sparkles,
  SunMedium,
  Unlock,
  Wand2,
  X,
} from 'lucide-react';
import { QUICK_PROMPT_IDEAS } from '../data/presets';
import {
  runStudioImageSynthesis,
  runStudioUpscale,
  SynthesisProgressEvent,
} from '../services/imageEngine';
import { exportDeliveryPackage } from '../services/export';
import {
  analyzeImageWithDirector,
  PhotoCritiqueReport,
} from '../services/photoCritic';
import {
  analyzePromptQuality,
  buildThreePromptSuggestions,
  STEP_BY_STEP_BUILDER,
} from '../services/promptCoach';
import {
  DarkroomAdjustments,
  LUT_PRESETS,
  MainTabId,
  ProviderApiKeys,
  StudioImageItem,
  StudioRecipe,
  StyleDna,
} from '../types/studio';
import { AgentTraceView } from './AgentTraceView';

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
  recipes?: StudioRecipe[];
  onSaveRecipe?: (name: string) => void;
  onApplyRecipe?: (recipe: StudioRecipe) => void;
  onDeleteRecipe?: (id: string) => void;
  styleDna?: StyleDna | null;
  onToggleStyleDna?: (referenceImageDataUrl: string | null) => void;
  onUpscaleResult?: (dataUrl: string, providerUsed: string) => void;
  onShareItem?: (item: StudioImageItem) => void;
}

const SPECIALIST_MODEL_OPTIONS: Array<{
  id: SpecialistModelId;
  label: string;
}> = [
  { id: 'auto', label: 'AI Auto-Ruter (Anbefalt)' },
  { id: 'flux_photoreal', label: 'FLUX Pro / Schnell · Foto & Portrett' },
  { id: 'flux_kontext_edit', label: 'FLUX.1 Kontext · Bilderedigering' },
  { id: 'ideogram_text', label: 'Ideogram V3 · Tekst, Plakat & Skilt' },
  { id: 'recraft_vector', label: 'Recraft V3 · Logo & Vektordesign' },
  { id: 'gpt_image', label: 'OpenAI GPT Image / DALL·E 3' },
  { id: 'imagen3', label: 'Google Imagen 3' },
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
  recipes = [],
  onSaveRecipe,
  onApplyRecipe,
  onDeleteRecipe,
  styleDna = null,
  onToggleStyleDna,
  onUpscaleResult,
  onShareItem,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showPromptInspector, setShowPromptInspector] = useState(false);
  const [coachOpen, setCoachOpen] = useState(false);
  const [coachTab, setCoachTab] = useState<'ideas' | 'enhance' | 'builder'>(
    'ideas'
  );
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [recipeOpen, setRecipeOpen] = useState(false);
  const [recipeName, setRecipeName] = useState('');
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareResults, setCompareResults] = useState<
    Array<{ label: string; url?: string; error?: string; running: boolean }>
  >([]);
  const [upscaleBusy, setUpscaleBusy] = useState(false);
  const [upscaleNote, setUpscaleNote] = useState<string | null>(null);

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
    setMoreMenuOpen(false);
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

  const currentAspect = ASPECT_RATIOS[studioForm.aspectRatio];
  const currentGenre = GENRES[studioForm.genre];
  const currentLens = LENSES[studioForm.lens];
  const currentLighting = LIGHTING_PRESETS[studioForm.lighting];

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
    setMoreMenuOpen(false);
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
    setTimeout(() => promptInputRef.current?.focus(), 60);
  };

  const handleLoadRecipe = (item: StudioImageItem) => {
    onSelectItem(item);
    setStudioForm((prev) => restoreStudioForm(prev, item));
    setTimeout(() => promptInputRef.current?.focus(), 60);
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

  const handleUpscale = async () => {
    if (upscaleBusy || !onUpscaleResult) return;
    setMoreMenuOpen(false);
    setUpscaleBusy(true);
    setUpscaleNote('Starter AI-oppskalering...');
    try {
      const { imageUrl, providerUsed } = await runStudioUpscale(
        selectedItem.imageUrl,
        4,
        apiKeys,
        setUpscaleNote
      );
      onUpscaleResult(imageUrl, providerUsed);
    } finally {
      setUpscaleBusy(false);
      setUpscaleNote(null);
    }
  };

  const COMPARE_PRESETS: Array<{
    id: string;
    label: string;
    specialistModel: SpecialistModelId;
    qualityTier: QualityTierId;
  }> = [
    { id: 'flux', label: 'FLUX Pro 1.1', specialistModel: 'auto', qualityTier: 'studio_hd' },
    { id: 'ideogram', label: 'Ideogram V3', specialistModel: 'ideogram_text', qualityTier: 'studio_hd' },
    { id: 'gpt', label: 'OpenAI GPT-Image', specialistModel: 'gpt_image', qualityTier: 'studio_hd' },
  ];

  const handleRunCompare = async () => {
    setMoreMenuOpen(false);
    setCompareOpen(true);
    setCompareResults(COMPARE_PRESETS.map((p) => ({ label: p.label, running: true })));
    await Promise.all(
      COMPARE_PRESETS.map(async (p, idx) => {
        try {
          const out = await runStudioImageSynthesis(
            {
              prompt: studioForm.prompt,
              negativePrompt: studioForm.negativePrompt,
              genre: studioForm.genre,
              qualityTier: p.qualityTier,
              aspectRatio: studioForm.aspectRatio,
              lens: studioForm.lens,
              lighting: studioForm.lighting,
              specialistModel: p.specialistModel,
              magicPrompt: studioForm.magicPrompt,
              seed: null,
              creativity: studioForm.creativity,
              batchCount: 1,
              referenceImageDataUrl: studioForm.referenceImageDataUrl,
              hasReferenceImage: Boolean(studioForm.referenceImageDataUrl),
            },
            apiKeys
          );
          setCompareResults((prev) =>
            prev.map((r, i) =>
              i === idx ? { ...r, url: out.imageUrl, running: false } : r
            )
          );
        } catch (err) {
          setCompareResults((prev) =>
            prev.map((r, i) =>
              i === idx
                ? {
                    ...r,
                    running: false,
                    error:
                      err instanceof Error ? err.message : 'Generering feilet',
                  }
                : r
            )
          );
        }
      })
    );
  };

  const handleUseCompareResult = (url: string, presetId: string) => {
    const preset = COMPARE_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setStudioForm((prev) => ({
        ...prev,
        specialistModel: preset.specialistModel,
        qualityTier: preset.qualityTier,
      }));
    }
    setCompareOpen(false);
  };

  const activeLut =
    LUT_PRESETS.find(
      (l) =>
        l.id ===
        (selectedItem.darkroom?.lutId || selectedItem.graphTrace.recommendedLut)
    ) ?? LUT_PRESETS[1];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)_205px] xl:grid-cols-[324px_minmax(0,1fr)_224px] min-h-[calc(100vh-3.5rem)]">
      {/* VENSTRE PANEL: 100 % DEDIKERT TIL SELVE BILDET (Ingen pris-, API- eller systemstøy!) */}
      <aside className="border-b lg:border-b-0 lg:border-r border-white/[0.07] bg-[#0A0C13] p-4 space-y-5 overflow-y-auto lg:max-h-[calc(100vh-3.5rem)]">
        {/* 1. Kildebilde (Valgfritt) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              1. Kildebilde
            </span>
            <span className="text-[10px] text-zinc-500">Valgfritt</span>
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
                    Bilde-redigering aktiv
                  </p>
                  <p className="text-[10px] text-indigo-200/80 leading-snug">
                    Beholder motivet og endrer det du beskriver i tekstboksen.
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
                  title="Fjern kildebilde"
                  className="p-1.5 rounded-lg bg-black/30 text-zinc-300 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('linkedin')}
                className="w-full py-1.5 px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[11px] text-zinc-200 flex items-center justify-center gap-1.5 transition"
              >
                <Briefcase className="w-3 h-3 text-indigo-300" />
                <span>Skal du lage profilbilde? Åpne LinkedIn Studio →</span>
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
                  Last opp bilde du vil endre
                </span>
                <span className="text-[10px] text-zinc-500 block">
                  Eller la stå tom for å skape helt nytt bilde
                </span>
              </div>
            </button>
          )}

          {/* Style-DNA: Lås en identitet (ansikt/produkt/stil) på tvers av bilder */}
          {studioForm.referenceImageDataUrl && onToggleStyleDna && (
            <div className="pt-1">
              {styleDna?.locked ? (
                <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-emerald-300">
                      Style-DNA aktiv
                    </span>
                    <span className="text-[10px] text-emerald-200/70">
                      Identitet gjenbrukes i hver generering
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleStyleDna(null)}
                    className="text-[11px] text-emerald-200 hover:text-white"
                  >
                    Lås opp
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onToggleStyleDna(studioForm.referenceImageDataUrl)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[11px] text-zinc-200 flex items-center justify-center gap-1.5 transition"
                >
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                  Lås som Style-DNA (konsistent identitet)
                </button>
              )}
            </div>
          )}
        </section>

        {/* 2. Stil & Sjanger */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              2. Stil & Sjanger
            </span>
            <span className="text-[11px] text-zinc-500 truncate max-w-[140px]">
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
                  type="button"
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
        </section>

        {/* 3. Bildeformat */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              3. Bildeformat
            </span>
            <span className="text-[11px] font-mono text-zinc-500">
              {currentAspect.width}×{currentAspect.height}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(Object.keys(ASPECT_RATIOS) as AspectRatioId[]).map((arId) => {
              const ar = ASPECT_RATIOS[arId];
              const active = studioForm.aspectRatio === arId;
              return (
                <button
                  key={arId}
                  type="button"
                  onClick={() =>
                    setStudioForm((prev) => ({ ...prev, aspectRatio: arId }))
                  }
                  className={`py-2 px-2 rounded-lg border text-center transition ${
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

        {/* 4. Kamera & Lyssetting */}
        <section className="space-y-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block">
            4. Kamera & Lyssetting
          </span>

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
            <p className="text-[10px] text-zinc-500 mt-1 leading-snug">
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
              {(Object.keys(LIGHTING_PRESETS) as LightingPresetId[]).map(
                (ltId) => {
                  const lt = LIGHTING_PRESETS[ltId];
                  return (
                    <option key={ltId} value={ltId} className="bg-[#10131D]">
                      {lt.label}
                    </option>
                  );
                }
              )}
            </select>
            <p className="text-[10px] text-zinc-500 mt-1 leading-snug">
              {currentLighting.description}
            </p>
          </div>
        </section>

        {/* Sammenleggbare Avanserte Bildevalg */}
        <section className="pt-2 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full flex items-center justify-between py-1 text-xs font-medium text-zinc-400 hover:text-zinc-200"
          >
            <span>Avanserte bildevalg</span>
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {showAdvanced && (
            <div className="mt-3 space-y-3.5">
              <div>
                <label className="flex items-center gap-1.5 text-[11px] text-zinc-400 mb-1">
                  <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Spesialist-modell</span>
                </label>
                <select
                  value={studioForm.specialistModel}
                  onChange={(e) =>
                    setStudioForm((prev) => ({
                      ...prev,
                      specialistModel: e.target.value as SpecialistModelId,
                    }))
                  }
                  className="w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-400"
                >
                  {SPECIALIST_MODEL_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-[#10131D]">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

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
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-400">Antall varianter</span>
                <div className="flex items-center gap-1 bg-[#10131D] rounded-lg p-0.5 border border-white/[0.07]">
                  {[1, 2].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() =>
                        setStudioForm((prev) => ({ ...prev, batchCount: count }))
                      }
                      className={`px-2.5 py-0.5 rounded text-[11px] font-mono transition ${
                        studioForm.batchCount === count
                          ? 'bg-indigo-500/30 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {count}x
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-zinc-400">Seed (Lås komposisjon)</span>
                  <button
                    type="button"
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

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  Ekstra negativt filter (unngå i bildet)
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

      {/* SENTER-SCENE: Rolig, rent lerret + fokusert tekstboks */}
      <main className="flex flex-col justify-between studio-dot-grid relative min-h-[640px] p-4 lg:p-6">
        {/* Kun vist dersom bruker åpner AI-oppskrift fra menyen */}
        {showPromptInspector && (
          <div className="max-w-4xl w-full mx-auto mb-3 studio-surface rounded-2xl p-4 space-y-3 animate-fadeIn">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-semibold text-zinc-200">
                  AI-oppskrift sendt til modellen:
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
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
                <button
                  type="button"
                  onClick={() => setShowPromptInspector(false)}
                  className="p-1 text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-[#090B11] rounded-xl p-3 border border-white/[0.06]">
                <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-1">
                  Din norske beskrivelse
                </span>
                <p className="text-zinc-200 leading-relaxed">
                  {selectedItem.promptNo}
                </p>
              </div>
              <div className="bg-[#090B11] rounded-xl p-3 border border-indigo-500/20">
                <span className="text-[10px] font-mono uppercase text-indigo-300 block mb-1">
                  Engelsk Master Prompt ({selectedItem.modelLabel})
                </span>
                <p className="text-zinc-300 font-mono text-[11px] leading-relaxed">
                  {selectedItem.masterPrompt}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Midt: Selve Hovedbildet / Lerretet */}
        <div className="my-2 flex-1 flex flex-col items-center justify-center">
          <div className="relative group max-w-4xl w-full flex flex-col items-center">
            <div
              className={`relative rounded-2xl overflow-hidden border border-white/10 shadow-[0_28px_70px_-15px_rgba(0,0,0,0.85)] bg-[#0B0D14] transition-all duration-300 ${
                zoomed
                  ? 'max-h-none cursor-zoom-out'
                  : 'max-h-[54vh] cursor-zoom-in'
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
                  zoomed ? 'max-h-[80vh]' : 'max-h-[54vh]'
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
                        zoomed ? 'max-h-[80vh]' : 'max-h-[54vh]'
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
                    FØR
                  </span>
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-indigo-950/85 text-[10px] font-mono text-indigo-200 border border-indigo-400/30">
                    ETTER
                  </span>
                </>
              )}

              {isGenerating && (
                <div className="absolute inset-0 bg-[#07080C]/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center mb-3">
                    <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                  </div>
                  <p className="text-sm font-medium text-white">
                    {progressEvent?.message || 'Skaper bildet ditt...'}
                  </p>
                  <p className="text-xs font-mono text-indigo-300 mt-1">
                    Steg {(progressEvent?.stepIndex ?? 0) + 1} av 6
                  </p>
                </div>
              )}
            </div>

            {/* REN OG ROLIG VERKTØYLINJE UNDER BILDET: Kun de 4 viktigste + «Flere verktøy» */}
            <div className="mt-3 w-full flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-zinc-500">
                <span className="px-2 py-0.5 rounded bg-white/[0.04] text-zinc-300">
                  {GENRES[selectedItem.genre].shortLabel}
                </span>
                <span>
                  {selectedItem.width}×{selectedItem.height}
                </span>
                <span>·</span>
                <span>Seed #{selectedItem.seed}</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 relative">
                <button type="button" onClick={() => handleLoadRecipe(selectedItem)} className="px-3 py-1.5 rounded-lg text-xs bg-cyan-900/50 hover:bg-cyan-800 text-cyan-100 border border-cyan-400/20">Bruk brief på nytt</button>
                <span className="text-[10px] text-zinc-400">Ny generering kan endre rom og møbler. Leverandør velges i økonomi.</span>
                <button
                  type="button"
                  onClick={handleEditCurrentImageWithKontext}
                  title="Bruk dette bildet som kilde og beskriv hva du vil endre"
                  className="px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 bg-[#10131D] hover:bg-white/[0.08] text-zinc-200 border border-white/[0.08] transition"
                >
                  <Wand2 className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Rediger bildet</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenInDarkroom(selectedItem)}
                  className="px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 bg-[#10131D] hover:bg-white/[0.08] text-zinc-200 border border-white/[0.08] transition"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-violet-400" />
                  <span>Mørkerom & Pensel</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="p-1.5 rounded-lg bg-[#10131D] border border-white/[0.08] text-zinc-300 hover:text-white transition"
                  title="Fullskjermsvisning"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handleDownloadQuick}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Last ned</span>
                </button>

                {/* Ryddig «Flere verktøy»-meny for spesialfunksjoner */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMoreMenuOpen((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs border flex items-center gap-1 transition ${
                      moreMenuOpen
                        ? 'bg-indigo-500/25 border-indigo-400 text-white'
                        : 'bg-[#10131D] border-white/[0.08] text-zinc-300 hover:text-white'
                    }`}
                    title="Flere bildeverktøy"
                  >
                    <MoreHorizontal className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Mer</span>
                  </button>

                  {moreMenuOpen && (
                    <div className="absolute right-0 bottom-full mb-2 w-60 rounded-xl bg-[#0F121D] border border-white/15 shadow-2xl p-1.5 z-30 space-y-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setSplitCompareMode((v) => !v);
                          setMoreMenuOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left"
                      >
                        <Columns2 className="w-3.5 h-3.5 text-indigo-400" />
                        <span>
                          {splitCompareMode
                            ? 'Skjul Før / Etter-splitt'
                            : 'Før / Etter sammenligning'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleRunPhotoCritique}
                        className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left"
                      >
                        <ScanEye className="w-3.5 h-3.5 text-emerald-400" />
                        <span>AI Foto-Regissør (Bildekritikk)</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleUpgradeSameSeed}
                        className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5 text-amber-400" />
                        <span>Oppskaler til Studio HD / 4K</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onNavigateTab('video');
                        }}
                        className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left"
                      >
                        <Film className="w-3.5 h-3.5 text-sky-400" />
                        <span>Lag 5s Video av bildet</span>
                      </button>

                      <button
                        type="button"
                        disabled={upscaleBusy}
                        onClick={handleUpscale}
                        className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                        <span>{upscaleBusy ? 'Oppskalerer…' : 'Oppskaler 4K (AI / ESRGAN)'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          void exportDeliveryPackage(selectedItem);
                        }}
                        className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left"
                      >
                        <Package className="w-3.5 h-3.5 text-amber-400" />
                        <span>Eksportpakke (PNG/JSON)</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleRunCompare}
                        className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left"
                      >
                        <GitCompare className="w-3.5 h-3.5 text-sky-400" />
                        <span>Sammenlign modeller (A/B)</span>
                      </button>

                      {onShareItem && (
                        <button
                          type="button"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            onShareItem(selectedItem);
                          }}
                          className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left border-t border-white/[0.06]"
                        >
                          <Share2 className="w-3.5 h-3.5 text-indigo-400" />
                          <span>Del (delbar lenke)</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onToggleFavorite(selectedItem.id);
                          setMoreMenuOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 text-rose-400 ${
                            selectedItem.isFavorite ? 'fill-current' : ''
                          }`}
                        />
                        <span>
                          {selectedItem.isFavorite
                            ? 'Fjern fra favoritter'
                            : 'Lagre som favoritt'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowPromptInspector((v) => !v);
                          setMoreMenuOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left border-t border-white/[0.06]"
                      >
                        <Eye className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Vis AI-oppskrift (Engelsk prompt)</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* LEVENDE & STYRBAR AGENT-GRAF (alltid synlig under bildet) */}
            <AgentTraceView
              trace={selectedItem.graphTrace}
              isGenerating={isGenerating}
              activeNodeId={progressEvent?.nodeId}
              studioForm={studioForm}
              onPatchForm={(patch) => setStudioForm((prev) => ({ ...prev, ...patch }))}
              onRerun={() => triggerGenerate()}
            />
            {upscaleBusy && upscaleNote && (
              <div className="studio-surface rounded-xl px-3 py-2 flex items-center gap-2 text-[11px] text-indigo-200">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {upscaleNote}
              </div>
            )}

            {/* AI Foto-Regissør / Bildekritikk-rapport (vises kun på forespørsel) */}
            {critiqueReport && (
              <div className="mt-3 w-full rounded-2xl bg-[#0D111C] border border-emerald-400/35 p-4 space-y-3 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-mono text-xs font-bold">
                      {critiqueReport.overallScore}/10
                    </span>
                    <span className="text-xs font-semibold text-white">
                      AI Foto-Regissør
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCritiqueReport(null)}
                    className="text-zinc-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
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
                    type="button"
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
                      1-Klikks Lys- & Fargefiks i Mørkerom
                    </span>
                  </button>

                  <button
                    type="button"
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

        {/* BUNN: REN, ROLIG TEKSTBOKS (Idéhjelp & Prompt-Coach åpnes kun ved klikk!) */}
        <div className="max-w-4xl w-full mx-auto space-y-2.5">
          {generationError && (
            <div className="rounded-xl bg-rose-950/80 border border-rose-500/40 px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs text-rose-200">
              <div>
                <span className="font-semibold text-rose-100 block">
                  Generering feilet:
                </span>
                <span className="text-[11px] leading-relaxed">
                  {generationError}
                </span>
              </div>
              {onClearError && (
                <button
                  type="button"
                  onClick={onClearError}
                  className="p-1 text-rose-300 hover:text-white shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {lastEngineNotice && !generationError && (
            <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/25 px-3 py-1.5 flex items-center justify-between text-[11px] text-emerald-200">
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                {lastEngineNotice}
              </span>
              <span className="font-mono text-emerald-400/80">
                Seed #{selectedItem.seed}
              </span>
            </div>
          )}

          {/* VALGFRI IDÉHJELP & PROMPT-COACH SKUFF (Skjult som standard for et rent grensesnitt!) */}
          {coachOpen && (
            <div className="studio-surface rounded-2xl p-4 space-y-3 border border-indigo-400/30 animate-fadeIn">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'ideas', label: 'Hurtig-idéer' },
                      { id: 'enhance', label: '3 forbedrede forslag' },
                      { id: 'builder', label: 'Byggeklosser' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setCoachTab(t.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                        coachTab === t.id
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white/[0.04] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setCoachOpen(false)}
                  className="p-1 text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {coachTab === 'ideas' && (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-zinc-400">
                    {coach.coachAdvice}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_PROMPT_IDEAS.map((idea) => (
                      <button
                        key={idea.label}
                        type="button"
                        onClick={() => {
                          setStudioForm((prev) => ({
                            ...prev,
                            prompt: idea.prompt,
                            genre: idea.genre,
                          }));
                          setCoachOpen(false);
                        }}
                        className="text-xs px-3 py-1.5 rounded-xl bg-[#090B11] hover:bg-indigo-500/20 text-zinc-200 border border-white/[0.08] transition"
                      >
                        {idea.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {coachTab === 'enhance' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {threeSuggestions.map((sug) => (
                    <button
                      key={sug.id}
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
                        setCoachOpen(false);
                      }}
                      className="rounded-xl bg-[#090B11] border border-white/[0.08] hover:border-indigo-400/50 p-3 text-left space-y-1.5 transition"
                    >
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 inline-block">
                        {sug.styleBadge}
                      </span>
                      <p className="text-xs font-semibold text-white">
                        {sug.title}
                      </p>
                      <p className="text-[11px] text-zinc-300 line-clamp-3">
                        «{sug.promptNo}»
                      </p>
                    </button>
                  ))}
                </div>
              )}

              {coachTab === 'builder' && (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {STEP_BY_STEP_BUILDER.map((cat) => (
                    <div key={cat.id} className="space-y-1">
                      <span className="text-[11px] font-semibold text-indigo-200 block">
                        {cat.stepTitle}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {cat.options.map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => appendChipToPrompt(opt.text)}
                            className="text-[11px] px-2.5 py-1 rounded-lg bg-[#090B11] hover:bg-indigo-500/20 text-zinc-300 border border-white/[0.07] flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3 text-indigo-400" />
                            <span>{opt.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROFESJONELLE OPPKRIFTER (Mine oppskrifter) — skjult som standard */}
          {recipeOpen && (
            <div className="studio-surface rounded-2xl p-4 space-y-3 border border-indigo-400/30 animate-fadeIn">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <BookOpen className="w-4 h-4 text-indigo-300" />
                  Profesjonelle oppskrifter
                </div>
                <button
                  type="button"
                  onClick={() => setRecipeOpen(false)}
                  className="p-1 text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={recipeName}
                  onChange={(e) => setRecipeName(e.target.value)}
                  placeholder="Navn på oppskrift (f.eks. «Min kinoportrett-stil»)…"
                  className="flex-1 bg-[#10131D] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-400"
                />
                <button
                  type="button"
                  disabled={!recipeName.trim() || !onSaveRecipe}
                  onClick={() => {
                    if (!onSaveRecipe) return;
                    onSaveRecipe(recipeName);
                    setRecipeName('');
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition"
                >
                  Lagre nåværende
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                {recipes.length === 0 && (
                  <p className="text-[11px] text-zinc-500 col-span-full py-2">
                    Ingen lagrede oppskrifter ennå — lagre gjerne dagens innstillinger ovenfor.
                  </p>
                )}
                {recipes.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl bg-[#090B11] border border-white/[0.08] p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-white leading-tight">
                        {r.name}
                      </span>
                      {r.isBuiltIn && (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 shrink-0">
                          PRO
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1 text-[10px] font-mono text-zinc-400">
                      <span className="px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-300">
                        {QUALITY_TIERS[r.qualityTier].badge}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-300">
                        {GENRES[r.genre].shortLabel}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-300">
                        {ASPECT_RATIOS[r.aspectRatio].label}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-300">
                        {LENSES[r.lens].focalBadge}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 line-clamp-2 leading-snug">
                      {r.prompt}
                    </p>
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onApplyRecipe?.(r)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition"
                      >
                        Bruk i studio
                      </button>
                      {!r.isBuiltIn && onDeleteRecipe && (
                        <button
                          type="button"
                          onClick={() => onDeleteRecipe(r.id)}
                          title="Slett oppskrift"
                          className="px-2 py-1.5 rounded-lg text-xs bg-white/[0.05] hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button type="button" onClick={() => onNavigateTab('interior')} className="w-full rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.04] p-4 text-left text-sm font-semibold text-cyan-200 hover:bg-cyan-400/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400">Interiørguide · åpne Interiør-siden →</button>
          {/* SELVE SKRIVEFELTET – Rent, luftig og oversiktlig */}
          <div className="studio-surface rounded-2xl p-3.5 focus-within:ring-1 focus-within:ring-indigo-400/50 transition space-y-2.5">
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
                  ? 'Beskriv hva du vil endre på bildet på vanlig norsk (f.eks. «kan du fjerne en større del av rynkene, uten slips»)...'
                  : 'Beskriv bildet du vil skape på vanlig norsk (f.eks. «Ung dame i beige ullkåpe foran Operaen i Oslo i blåtime»)...'
              }
              className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 resize-none focus:outline-none leading-relaxed"
            />

            {/* Sanntids bekreftelse når bruker skriver */}
            {studioForm.prompt.trim().length > 3 &&
              (() => {
                const liveParsed = parseSemanticStudioIntent(studioForm.prompt);
                return (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[10px] font-medium text-zinc-500">
                      Forstått:
                    </span>
                    {liveParsed.detectedActionsNo.map((act) => (
                      <span
                        key={act}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300"
                      >
                        ✓ {act}
                      </span>
                    ))}
                    {liveParsed.extractedNegativesEn.length > 0 && (
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-200">
                        Utelater: {liveParsed.extractedNegativesEn.join(', ')}
                      </span>
                    )}
                  </div>
                );
              })()}

            {/* Bunnrad i tekstboksen: Valgfri Idéhjelp til venstre · Kvalitet & Generer til høyre */}
            <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Last opp bilde for redigering"
                  className="px-2.5 py-1.5 rounded-lg text-xs bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-zinc-300 flex items-center gap-1.5 transition"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="hidden sm:inline">Bilde</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCoachOpen((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs border flex items-center gap-1.5 transition ${
                    coachOpen
                      ? 'bg-indigo-500/25 border-indigo-400 text-white'
                      : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.07] text-zinc-300'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                  <span>Idéhjelp & Forslag</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRecipeOpen((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs border flex items-center gap-1.5 transition ${
                    recipeOpen
                      ? 'bg-indigo-500/25 border-indigo-400 text-white'
                      : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.07] text-zinc-300'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Oppskrifter</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {/* Diskret kvalitetsvelger rett ved Generer-knappen */}
                <select
                  value={studioForm.qualityTier}
                  onChange={(e) =>
                    setStudioForm((prev) => ({
                      ...prev,
                      qualityTier: e.target.value as QualityTierId,
                    }))
                  }
                  aria-label="Velg bildekvalitet"
                  className="bg-[#10131D] border border-white/[0.09] rounded-xl px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-indigo-400"
                >
                  {(Object.keys(QUALITY_TIERS) as QualityTierId[]).map(
                    (tierId) => {
                      const t = QUALITY_TIERS[tierId];
                      return (
                        <option
                          key={tierId}
                          value={tierId}
                          className="bg-[#10131D]"
                        >
                          {t.label} ({t.badge})
                        </option>
                      );
                    }
                  )}
                </select>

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
                          ? 'Utfør på bilde'
                          : 'Generer bilde'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* HØYRE PANEL: Ren visuell filmrull (uten øre-støy) */}
      <aside className="border-t lg:border-t-0 lg:border-l border-white/[0.07] bg-[#0A0C13] p-3.5 overflow-y-auto lg:max-h-[calc(100vh-3.5rem)]">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Nylige bilder ({items.length})
          </span>
          <button
            type="button"
            onClick={() => onNavigateTab('gallery')}
            className="text-[11px] text-indigo-400 hover:text-indigo-300"
          >
            Galleri →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-2.5">
          {items.map((item) => {
            const isSelected = item.id === selectedItem.id;
            return (
              <button
                key={item.id}
                type="button"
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
                  <span className="text-[10px] font-mono text-indigo-300 block">
                    {GENRES[item.genre].shortLabel}
                  </span>
                  <p className="text-[11px] text-zinc-300 truncate mt-0.5">
                    {item.promptNo}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* A/B MODELL-SAMMENLIGNING */}
      {compareOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-4">
          <div className="studio-surface rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitCompare className="w-5 h-5 text-sky-400" />
                <h2 className="text-base font-semibold text-white">
                  Sammenlign modeller · «{studioForm.prompt.slice(0, 48) || 'samme prompt'}»
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-zinc-400">
              Samme norske prompt kjørt gjennom flere toppmodeller side-om-side — velg vinneren til studioet.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {compareResults.map((r, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-white/[0.08] bg-[#0E1120] overflow-hidden flex flex-col"
                >
                  <div className="p-2.5 text-xs font-semibold text-zinc-200 border-b border-white/[0.06]">
                    {r.label}
                  </div>
                  <div className="aspect-square bg-[#0B0D14] flex items-center justify-center">
                    {r.running ? (
                      <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                    ) : r.url ? (
                      <img
                        src={r.url}
                        alt={r.label}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] text-rose-300 p-3 text-center">
                        {r.error || 'Ingent bilde'}
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 flex gap-2">
                    <button
                      type="button"
                      disabled={!r.url}
                      onClick={() => handleUseCompareResult(r.url!, COMPARE_PRESETS[idx].id)}
                      className="flex-1 px-2 py-1.5 rounded-lg text-[11px] bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white"
                    >
                      Bruk i studio
                    </button>
                    {r.url && (
                      <a
                        href={r.url}
                        download
                        className="px-2 py-1.5 rounded-lg text-[11px] bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Fullskjerms Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xl flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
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
