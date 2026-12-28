import React, { useEffect, useMemo, useRef, useState } from 'react';
import { parseSemanticStudioIntent } from '@agents/studio-graph/intentParser';
import { StudioGenerationRequest } from '@agents/types';
import {
  AlertCircle,
  Camera,
  Columns2,
  Download,
  Eye,
  ImagePlus,
  Layers,
  Loader2,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import {
  AUTO_BACKGROUND,
  BACKGROUND_CHOICES,
  buildPortraitPrompt,
  CLOTHES_CHOICES,
  CUSTOM_CLOTHES,
  KEEP_CLOTHES,
  noteOverrides,
  PortraitChoice,
} from '../services/portraitChoices';
import { useDraft } from '../services/drafts';
import { saveMedia } from '../services/saveImage';
import { applyPortraitSkinRetouch } from '../services/portraitRetouch';
import { ProviderApiKeys, StudioImageItem } from '../types/studio';
import { ImageChooser } from './ImageChooser';
import { CancelButton, ErrorNotice } from './JobStatus';
import { createPriceLabel, withPrice } from './ImageModelPicker';
import type { ImageModelChoice } from './ImageModelStep';
import { StepHeading } from './ModelDropdown';
import { MoreOptions } from './MoreOptions';

interface LinkedInStudioViewProps {
  userId: string | null;
  items: StudioImageItem[];
  selectedItem: StudioImageItem;
  apiKeys: ProviderApiKeys;
  modelChoiceFor: (hasOwnPhoto: boolean) => ImageModelChoice;
  renderModelStep: (hasOwnPhoto: boolean) => React.ReactNode;
  onOpenKeyGuide: () => void;
  onGeneratePortrait: (
    req: StudioGenerationRequest,
    isPortrait?: boolean
  ) => Promise<StudioImageItem | null>;
  isGenerating: boolean;
  progressMessage?: string;
  onCancel: () => void;
  generationError?: string | null;
  onClearError?: () => void;
  lastEngineNotice?: string | null;
}

const MICRO_RETOUCHES = [
  {
    id: 'smooth_wrinkles',
    label: 'Demp rynker & linjer',
    fragment:
      'med betydelig dempede rynker, jevnere panne og uthvilt naturlig hudtekstur',
  },
  {
    id: 'brighten_undereye',
    label: 'Lysne poser under øynene',
    fragment: 'med friske uthvilte øyne uten mørke ringer eller poser under øynene',
  },
  {
    id: 'no_glare',
    label: 'Fjern gjenskinn i briller',
    fragment: 'uten forstyrrende lysreflekser i eventuelle brilleglass',
  },
  {
    id: 'warm_smile',
    label: 'Litt varmere smil',
    fragment: 'med et vennlig, imøtekommende og naturlig smil',
  },
  {
    id: 'neat_hair',
    label: 'Rydd opp flisete hårstrå',
    fragment: 'med velstelt og naturlig hår uten løse flisete hårstrå',
  },
  {
    id: 'eye_catchlight',
    label: 'Klarere blikk & øyeglans',
    fragment: 'med krystallklar fokus på øynene og naturlig lysglimt i blikket',
  },
  {
    id: 'open_collar',
    label: 'Åpen skjortekrage (uten slips)',
    fragment: 'med avslappet åpen skjortekrage uten slips',
  },
];

const BANNER_PRESETS = [
  {
    id: 'nordic-topo',
    label: 'Nordisk Mørk Tech & Topografi',
    promptNo:
      'Minimalistisk eksklusivt LinkedIn-toppbanner i dyp skiferblå og antrasitt med subtile bølgende nordiske topografilinjer i dempet kobber og indigo til høyre, helt rolig og ryddig flate på venstre side',
  },
  {
    id: 'oslo-arch',
    label: 'Skandinavisk Arkitektur i Blåtime',
    promptNo:
      'Stilrent bredformat LinkedIn-banner av moderne skandinavisk marmor- og glassarkitektur ved fjorden i dyp blåtime med myk optisk uskarphet og rolig mørk venstreside',
  },
  {
    id: 'warm-oak',
    label: 'Varmt Eiketre & Nordisk Lys',
    promptNo:
      'Minimalistisk arkitektonisk bakgrunnsbilde av vertikale nordiske eikespiler med mykt varmt sidelys, rolig og profesjonell estetikk uten tekst',
  },
];

async function compressFileToDataUrl(file: File, maxDim = 1088): Promise<string> {
  const raw = await new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result || ''));
    r.onerror = rej;
    r.readAsDataURL(file);
  });
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, maxDim / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(64, Math.round((img.width * s) / 16) * 16);
      c.height = Math.max(64, Math.round((img.height * s) / 16) * 16);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', 0.92));
    };
    img.onerror = () => resolve(raw);
    img.src = raw;
  });
}

/** Så mange valg vises før «Vis alle». */
const SHORT_LIST = 4;

const ChoiceRow: React.FC<{
  legend: React.ReactNode;
  choices: PortraitChoice[];
  value: string;
  onChange: (id: string) => void;
  overriddenNote: string | null;
}> = ({ legend, choices, value, onChange, overriddenNote }) => {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll
    ? choices
    : choices.filter((c, i) => i < SHORT_LIST || c.id === value);
  return (
  <fieldset className="space-y-2">
    <legend className="text-base font-semibold text-white">{legend}</legend>
    <div className="flex flex-wrap gap-1.5">
      {visible.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={c.id === value}
          onClick={() => onChange(c.id)}
          className={`text-sm px-3 py-1.5 rounded-lg border transition ${
            c.id === value
              ? 'bg-indigo-600 border-indigo-400 text-white font-semibold'
              : 'bg-[#090B11] border-white/[0.08] text-zinc-300 hover:text-white'
          }`}
        >
          {c.label}
        </button>
      ))}
      {!showAll && choices.length > visible.length && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="px-3 py-1.5 text-sm text-indigo-300 underline underline-offset-4 hover:text-white"
        >
          Vis alle
        </button>
      )}
    </div>
    {overriddenNote && <p className="text-xs text-amber-200">{overriddenNote}</p>}
  </fieldset>
  );
};

export const LinkedInStudioView: React.FC<LinkedInStudioViewProps> = ({
  userId,
  items,
  selectedItem,
  apiKeys,
  modelChoiceFor,
  renderModelStep,
  onOpenKeyGuide,
  onGeneratePortrait,
  isGenerating,
  progressMessage,
  onCancel,
  generationError,
  onClearError,
  lastEngineNotice,
}) => {
  /** Hele LinkedIn-forbedringen: lys, hud og blikk i tillegg til valgene. */
  const [optimize, setOptimize] = useState(true);

  const [uploadedSelfie, setUploadedSelfie] = useState<string | null>(null);
  const [headshotHistory, setHeadshotHistory] = useState<StudioImageItem[]>([]);
  const [activeHistoryIdx, setActiveHistoryIdx] = useState<number>(-1);
  const [editSourceMode, setEditSourceMode] = useState<'original' | 'current'>(
    'original'
  );

  const [generatedBanner, setGeneratedBanner] =
    useState<StudioImageItem | null>(null);
  const [holdingBefore, setHoldingBefore] = useState(false);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);

  const [clothesId, setClothesId] = useState(KEEP_CLOTHES);
  const [customClothes, setCustomClothes] = useState('');
  const [backgroundId, setBackgroundId] = useState(AUTO_BACKGROUND);
  const [activeMicroIds, setActiveMicroIds] = useState<Record<string, boolean>>({
    eye_catchlight: true,
  });
  const [extraNote, setExtraNote] = useState('');
  useDraft('profilbilde', userId, { uploadedSelfie, clothesId, customClothes, backgroundId, activeMicroIds, extraNote }, (saved) => {
    setUploadedSelfie(saved.uploadedSelfie ?? null);
    if (CLOTHES_CHOICES.some((c) => c.id === saved.clothesId)) setClothesId(saved.clothesId!);
    if (BACKGROUND_CHOICES.some((b) => b.id === saved.backgroundId)) setBackgroundId(saved.backgroundId!);
    setCustomClothes(saved.customClothes ?? '');
    setActiveMicroIds(saved.activeMicroIds ?? {});
    setExtraNote(saved.extraNote ?? '');
  });

  // Sanntids portrett-retusj (4 uavhengige studio-spaker!)
  const [skinRetouchPct, setSkinRetouchPct] = useState(0);
  const [underEyePct, setUnderEyePct] = useState(0);
  const [skinGlowWarmth, setSkinGlowWarmth] = useState(0);
  const [eyeClarityPct, setEyeClarityPct] = useState(0);
  const [retouchedAvatarUrl, setRetouchedAvatarUrl] = useState<string | null>(
    null
  );

  // Profilkort-forhåndsvisning & utsnitt (Zoom + X/Y pan)
  const [zoom, setZoom] = useState(1.08);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [showEyeGuide, setShowEyeGuide] = useState(true);
  const [previewName, setPreviewName] = useState('Navn Etternavn');
  const [previewHeadline, setPreviewHeadline] = useState(
    'Leder · Rådgiver · Teknologi & Forretningsutvikling'
  );
  const [generatingBanner, setGeneratingBanner] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const [picking, setPicking] = useState(false);

  const generatedHeadshot =
    activeHistoryIdx >= 0 && activeHistoryIdx < headshotHistory.length
      ? headshotHistory[activeHistoryIdx]
      : null;

  const hasPaidKey = Boolean(apiKeys.falKey.trim() || apiKeys.togetherKey.trim());
  const hasAnyUserKey = Boolean(hasPaidKey || apiKeys.hfToken.trim());

  // ORIGINALBILDET til venstre i Side-ved-Side-arbeidsbenken – endres ALDRI underveis!
  const originalReferenceUrl = uploadedSelfie || selectedItem.imageUrl;

  // Grunnlag for det aktive arbeidsbildet til høyre (før sanntids finjusteringsspaker)
  const rawActiveAvatarUrl = generatedHeadshot
    ? generatedHeadshot.imageUrl
    : originalReferenceUrl;

  const hasLiveSliderAdjustment =
    skinRetouchPct > 2 ||
    underEyePct > 2 ||
    Math.abs(skinGlowWarmth) > 2 ||
    eyeClarityPct > 2;

  useEffect(() => {
    let cancelled = false;
    if (!hasLiveSliderAdjustment) {
      setRetouchedAvatarUrl(null);
      return;
    }
    const timer = setTimeout(() => {
      applyPortraitSkinRetouch(rawActiveAvatarUrl, {
        wrinkleSmoothPct: skinRetouchPct,
        underEyeBrightenPct: underEyePct,
        skinGlowWarmth,
        eyeClarityPct,
      })
        .then((resUrl) => {
          if (!cancelled) setRetouchedAvatarUrl(resUrl);
        })
        .catch(() => {
          if (!cancelled) setRetouchedAvatarUrl(null);
        });
    }, 55);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    rawActiveAvatarUrl,
    hasLiveSliderAdjustment,
    skinRetouchPct,
    underEyePct,
    skinGlowWarmth,
    eyeClarityPct,
  ]);

  const workingPortraitUrl = retouchedAvatarUrl || rawActiveAvatarUrl;
  const displayAvatarUrl = holdingBefore
    ? originalReferenceUrl
    : workingPortraitUrl;

  const effectiveBannerImage = generatedBanner?.imageUrl || null;

  const resetLiveSliders = () => {
    setSkinRetouchPct(0);
    setUnderEyePct(0);
    setSkinGlowWarmth(0);
    setEyeClarityPct(0);
  };

  const toggleMicro = (id: string) => {
    setActiveMicroIds((prev) => {
      const nextVal = !prev[id];
      if (!generatedHeadshot) {
        if (id === 'smooth_wrinkles') setSkinRetouchPct(nextVal ? 72 : 0);
        if (id === 'brighten_undereye') setUnderEyePct(nextVal ? 68 : 0);
      }
      return { ...prev, [id]: nextVal };
    });
  };

  const usePhoto = async (f: File) => {
    onClearError?.();
    const compressed = await compressFileToDataUrl(f);
    setUploadedSelfie(compressed);
    setHeadshotHistory([]);
    setActiveHistoryIdx(-1);
    setEditSourceMode('original');
    resetLiveSliders();
    setZoom(1.06);
    setPanX(0);
    setPanY(0);
  };

  const handleUploadSelfie = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) void usePhoto(f);
  };

  const handlePickItem = async (item: StudioImageItem) => {
    const blob = await (await fetch(item.imageUrl)).blob();
    await usePhoto(new File([blob], 'bilde', { type: blob.type }));
    setPicking(false);
  };

  const liveIntentPreview = useMemo(() => {
    const microText = MICRO_RETOUCHES.filter((m) => activeMicroIds[m.id])
      .map((m) => m.fragment)
      .join(', ');
    return parseSemanticStudioIntent(microText, extraNote);
  }, [activeMicroIds, extraNote]);

  const overrides = useMemo(() => noteOverrides(extraNote), [extraNote]);

  const model = modelChoiceFor(Boolean(uploadedSelfie));
  const bannerTier = model.qualityTier === 'free' ? 'free' : 'draft';

  const retryRef = useRef<(() => Promise<void>) | null>(null);
  const runHeadshotGeneration = async () => {
    if (model.blocked) return;
    retryRef.current = runHeadshotGeneration;
    onClearError?.();
    if (window.matchMedia('(max-width: 1023px)').matches) resultRef.current?.scrollIntoView({ block: 'start' });
    const { prompt, priorityNote } = buildPortraitPrompt({
      hasPhoto: Boolean(uploadedSelfie),
      note: extraNote,
      retouchFragments: MICRO_RETOUCHES.filter((m) => activeMicroIds[m.id]).map(
        (m) => m.fragment
      ),
      clothesId,
      customClothes,
      backgroundId,
      optimize,
    });

    const sourceDataUrl = uploadedSelfie
      ? editSourceMode === 'current' && workingPortraitUrl.startsWith('data:')
        ? workingPortraitUrl
        : uploadedSelfie
      : null;

    const created = await onGeneratePortrait({
      prompt,
      userPriorityInstruction: priorityNote || undefined,
      genre: 'portrait',
      qualityTier: model.qualityTier,
      imageModel: model.imageModel,
      imageModelVariant: model.imageModelVariant,
      aspectRatio: '4:5',
      lens: '85mm-f1.4',
      lighting: 'nordic-overcast',
      specialistModel:
        model.imageModel !== 'auto' ? 'auto' : sourceDataUrl ? 'flux_kontext_edit' : 'flux_photoreal',
      magicPrompt: true,
      creativity: 3.5,
      batchCount: 1,
      hasReferenceImage: Boolean(sourceDataUrl),
      referenceImageDataUrl: sourceDataUrl,
    }, true);

    if (created) {
      setHeadshotHistory((prev) => {
        const next = [...prev, created];
        setActiveHistoryIdx(next.length - 1);
        return next;
      });
      resetLiveSliders();
    }
  };

  const handleGenerateBanner = async (presetPrompt: string) => {
    retryRef.current = () => handleGenerateBanner(presetPrompt);
    setGeneratingBanner(true);
    onClearError?.();
    try {
      const created = await onGeneratePortrait({
        prompt: presetPrompt,
        genre: 'architecture',
        qualityTier: bannerTier,
        aspectRatio: '21:9',
        lens: '24mm-wide',
        lighting: 'blue-hour',
        specialistModel: 'flux_photoreal',
        magicPrompt: true,
        creativity: 4.5,
        batchCount: 1,
        hasReferenceImage: false,
        referenceImageDataUrl: null,
      });
      if (created) {
        setGeneratedBanner(created);
      }
    } finally {
      setGeneratingBanner(false);
    }
  };

  const handleDownloadFullPortrait = () => {
    void saveMedia(workingPortraitUrl, `linkedin-portrett-full-${Date.now()}.jpg`);
  };

  const handleExportSquareAvatar = () => {
    const img = new Image();
    if (
      !workingPortraitUrl.startsWith('data:') &&
      !workingPortraitUrl.startsWith('/')
    ) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      const size = 800;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#11141F';
      ctx.fillRect(0, 0, size, size);

      const coverScale = Math.max(
        size / img.naturalWidth,
        size / img.naturalHeight
      );
      const drawW = img.naturalWidth * coverScale * zoom;
      const drawH = img.naturalHeight * coverScale * zoom;
      const dx = (size - drawW) / 2 + (panX / 100) * size;
      const dy = (size - drawH) / 2 + (panY / 100) * size;

      ctx.drawImage(img, dx, dy, drawW, drawH);
      void saveMedia(c.toDataURL('image/png'), 'linkedin-profilbilde-800x800.png');
    };
    img.src = workingPortraitUrl;
  };

  const handleExportExactBanner = (srcUrl: string) => {
    const img = new Image();
    if (!srcUrl.startsWith('data:') && !srcUrl.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      const targetW = 1584;
      const targetH = 396;
      const c = document.createElement('canvas');
      c.width = targetW;
      c.height = targetH;
      const ctx = c.getContext('2d')!;
      const s = Math.max(
        targetW / img.naturalWidth,
        targetH / img.naturalHeight
      );
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      ctx.drawImage(img, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
      void saveMedia(c.toDataURL('image/png'), 'linkedin-toppbanner-1584x396.png');
    };
    img.src = srcUrl;
  };

  const hasResult = Boolean(uploadedSelfie || generatedHeadshot);
  const waiting = (
    <div className="absolute inset-0 z-20 bg-[#070910]/80 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center">
      <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mb-3" />
      <p className="text-sm font-semibold text-white">{progressMessage || 'Lager profilbildet…'}</p>
      <CancelButton onClick={onCancel} />
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-5">
      <div className="grid grid-cols-1 lg:grid-cols-[400px_minmax(0,1fr)] gap-6 items-start">
        <div className="space-y-6">
          <input ref={fileRef} type="file" accept="image/*" onChange={handleUploadSelfie} className="hidden" />
          <section className="space-y-3">
          <h2 className="text-base font-semibold text-white">
            <StepHeading step={1}>Bilde av deg</StepHeading>
          </h2>
          {uploadedSelfie ? (
            <div className="flex items-center gap-4">
              <img src={uploadedSelfie} alt="Bildet ditt" className="w-20 h-20 rounded-2xl object-cover shrink-0" />
              <div>
                <div className="flex gap-4 text-sm">
                  <button type="button" onClick={() => fileRef.current?.click()} className="text-indigo-300 hover:text-white">
                    Bytt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadedSelfie(null);
                      setHeadshotHistory([]);
                      setActiveHistoryIdx(-1);
                      resetLiveSliders();
                    }}
                    className="text-zinc-400 hover:text-white"
                  >
                    Fjern
                  </button>
                </div>
              </div>
            </div>
          ) : picking ? (
            <div className="space-y-3">
              <ImageChooser items={items} onSelect={(item) => void handlePickItem(item)} onUpload={usePhoto} />
              <button type="button" onClick={() => setPicking(false)} className="text-sm text-indigo-300 underline underline-offset-4 hover:text-white">
                Avbryt
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full p-4 rounded-2xl border border-dashed border-indigo-400/50 bg-indigo-500/10 hover:bg-indigo-500/15 text-left flex items-center gap-4"
              >
                <Upload aria-hidden className="w-6 h-6 text-indigo-300 shrink-0" />
                <span>
                  <span className="text-base font-semibold text-white block">Last opp et bilde av deg</span>
                  <span className="text-sm text-zinc-400 block">Helst tatt i dagslys. Uten bilde lages en person som ikke finnes.</span>
                </span>
              </button>
              <button type="button" onClick={() => setPicking(true)} className="text-sm text-indigo-300 underline underline-offset-4 hover:text-white">
                Velg et bilde du har i appen
              </button>
            </div>
          )}
          </section>

          <div className="space-y-3">
            <ChoiceRow
              legend={<StepHeading step={2}>Klær</StepHeading>}
              choices={uploadedSelfie ? CLOTHES_CHOICES : CLOTHES_CHOICES.map((c) => (c.id === KEEP_CLOTHES ? { ...c, label: 'Automatisk' } : c))}
              value={clothesId}
              onChange={setClothesId}
              overriddenNote={overrides.clothes ? 'Beskjeden din nevner klær, så den brukes i stedet.' : null}
            />
            {clothesId === CUSTOM_CLOTHES && (
              <input
                type="text"
                value={customClothes}
                onChange={(e) => setCustomClothes(e.target.value)}
                aria-label="Beskriv klærne"
                placeholder="For eksempel: grønn strikkegenser"
                className="w-full bg-[#10131D] border border-white/10 focus:border-indigo-400 focus:outline-none rounded-xl px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-400"
              />
            )}
          </div>
          <ChoiceRow
            legend={<StepHeading step={3}>Bakgrunn</StepHeading>}
            choices={uploadedSelfie ? BACKGROUND_CHOICES : BACKGROUND_CHOICES.filter((b) => b.id !== 'keep')}
            value={backgroundId}
            onChange={setBackgroundId}
            overriddenNote={overrides.background ? 'Beskjeden din nevner bakgrunnen, så den brukes i stedet.' : null}
          />

          <label className="block space-y-2">
            <span className="block text-base font-semibold text-white">
              <StepHeading step={4}>Noe mer? <span className="font-normal text-zinc-400">Valgfritt</span></StepHeading>
            </span>
            <textarea
              rows={2}
              value={extraNote}
              onChange={(e) => setExtraNote(e.target.value)}
              placeholder="For eksempel: litt varmere smil, uten slips"
              className="w-full bg-[#10131D] border border-white/10 focus:border-indigo-400 focus:outline-none rounded-xl px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-400 resize-none"
            />
          </label>

          <MoreOptions title="Flere valg" hint="Hud, øyne, hår og briller">
            <div className="flex flex-wrap gap-1.5">
              {MICRO_RETOUCHES.map((m) => {
                const active = Boolean(activeMicroIds[m.id]);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleMicro(m.id)}
                    className={`text-2xs px-2.5 py-1 rounded-lg border transition flex items-center gap-1 ${
                      active
                        ? 'bg-indigo-500/25 border-indigo-400 text-white'
                        : 'bg-[#090B11] border-white/[0.07] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span>{active ? '✓' : '+'}</span>
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Sanntids bekreftelse som viser NØYAKTIG hvordan appen forstår beskjeden din! */}
            {(extraNote.trim().length > 0 ||
              Object.values(activeMicroIds).some(Boolean)) && (
              <div className="rounded-xl bg-indigo-500/[0.08] border border-indigo-400/25 px-3 py-2 space-y-1.5">
                <span className="block text-2xs font-semibold text-indigo-200">
                  Slik forstås beskjeden din:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {liveIntentPreview.detectedActionsNo.map((act) => (
                    <span
                      key={act}
                      className="text-2xs px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-200"
                    >
                      ✓ {act}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {uploadedSelfie && (
              <label className="flex items-center gap-3 text-sm text-zinc-200">
                <input type="checkbox" checked={optimize} onChange={(e) => setOptimize(e.target.checked)} className="h-5 w-5 accent-indigo-500" />
                Forbedre også lys, hud og blikk
              </label>
            )}
            {headshotHistory.length > 0 && uploadedSelfie && (
              <label className="flex items-center gap-3 text-sm text-zinc-200">
                <input
                  type="checkbox"
                  checked={editSourceMode === 'current'}
                  onChange={(e) => setEditSourceMode(e.target.checked ? 'current' : 'original')}
                  className="h-5 w-5 accent-indigo-500"
                />
                Bygg videre på utkastet i stedet for originalen
              </label>
            )}
            <button type="button" onClick={onOpenKeyGuide} className="text-sm text-indigo-300 underline underline-offset-4 hover:text-white">
              {hasPaidKey ? 'Betalt nøkkel er i bruk' : hasAnyUserKey ? 'Gratis nøkkel er i bruk. Få bedre kvalitet' : 'Få bedre kvalitet med egen nøkkel'}
            </button>
          </MoreOptions>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-white">
              <StepHeading step={5}>Velg modell</StepHeading>
            </h2>
            {renderModelStep(Boolean(uploadedSelfie))}
          </section>

          <button
            type="button"
            onClick={() => void runHeadshotGeneration()}
            disabled={isGenerating || model.blocked}
            className="w-full min-h-12 rounded-xl bg-indigo-600 px-4 py-3 text-base font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {isGenerating ? 'Lager profilbildet…' : withPrice(headshotHistory.length > 0 ? 'Lag et nytt utkast' : 'Lag profilbilde', model.priceText)}
          </button>
        </div>

        <div ref={resultRef} className="scroll-mt-20 space-y-4">
          {generationError && (
            <ErrorNotice
              title="Bildet ble ikke laget"
              message={generationError}
              onRetry={() => void retryRef.current?.()}
              onClose={onClearError}
            />
          )}
          {!hasResult ? (
            <div className="relative flex min-h-48 lg:min-h-[420px] items-center justify-center overflow-hidden rounded-2xl bg-[#10131D] p-6 text-center text-sm text-zinc-400">
              {isGenerating ? waiting : 'Profilbildet vises her.'}
            </div>
          ) : (
            <>
              <div className={`grid gap-4 ${generatedHeadshot || hasLiveSliderAdjustment ? 'md:grid-cols-2' : ''}`}>
                {(generatedHeadshot || hasLiveSliderAdjustment) && (
                  <figure className="hidden md:block space-y-2">
                    <div className="flex h-[440px] items-center justify-center rounded-2xl bg-[#10131D] p-2">
                      <img src={originalReferenceUrl} alt="Originalen" className="max-h-full max-w-full rounded-xl object-contain" />
                    </div>
                    <figcaption className="text-sm text-zinc-400">Original</figcaption>
                  </figure>
                )}
                <figure className="space-y-2">
                  <div className="relative flex h-[400px] md:h-[440px] items-center justify-center overflow-hidden rounded-2xl bg-[#10131D] p-2">
                    {isGenerating && waiting}
                    <img src={displayAvatarUrl} alt="Profilbildet" className="max-h-full max-w-full rounded-xl object-contain" />
                  </div>
                  <figcaption className="text-sm text-zinc-400">
                    {generatedHeadshot
                      ? `Utkast ${activeHistoryIdx + 1}. ${lastEngineNotice || generatedHeadshot.providerUsed}`
                      : 'Ikke endret med AI ennå'}
                    {generatedHeadshot?.graphTrace?.parsedIntent && (
                      <span className="block">{generatedHeadshot.graphTrace.parsedIntent.understoodSummaryNo}</span>
                    )}
                  </figcaption>
                </figure>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadFullPortrait}
                  className="min-h-12 flex-1 rounded-xl bg-indigo-600 px-5 text-base font-semibold text-white hover:bg-indigo-500"
                >
                  Lagre bildet
                </button>
                <button
                  type="button"
                  onClick={() => setFullPreviewOpen(true)}
                  className="min-h-12 flex-1 rounded-xl bg-white/10 px-5 text-base font-medium text-white hover:bg-white/15"
                >
                  Sammenlign
                </button>
              </div>
              {/* Versjons-velger hvis brukeren har generert ett eller flere utkast */}
              {headshotHistory.length > 0 && (
                <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-2xs text-zinc-400 flex items-center gap-1 mr-1">
                      <Layers className="w-3.5 h-3.5 text-indigo-400" />
                      Dine utkast:
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveHistoryIdx(-1)}
                      className={`px-2.5 py-1 rounded-lg text-2xs border transition ${
                        activeHistoryIdx === -1
                          ? 'bg-zinc-700 border-zinc-400 text-white'
                          : 'bg-[#080A11] border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      Original
                    </button>
                    {headshotHistory.map((h, idx) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => setActiveHistoryIdx(idx)}
                        className={`px-2.5 py-1 rounded-lg text-2xs border transition ${
                          activeHistoryIdx === idx
                            ? 'bg-indigo-600 border-indigo-400 text-white font-semibold'
                            : 'bg-[#080A11] border-white/10 text-zinc-300 hover:text-white'
                        }`}
                      >
                        Utkast {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <MoreOptions title="Juster hud og blikk" hint="Virker med en gang">
                  <div className="flex items-center gap-2 text-2xs">
                    <button
                      type="button"
                      onClick={() => {
                        setSkinRetouchPct(58);
                        setUnderEyePct(50);
                        setSkinGlowWarmth(18);
                        setEyeClarityPct(50);
                      }}
                      className="text-emerald-300 hover:underline"
                    >
                      Naturlig
                    </button>
                    <span className="text-zinc-400">·</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSkinRetouchPct(85);
                        setUnderEyePct(75);
                        setSkinGlowWarmth(16);
                        setEyeClarityPct(60);
                      }}
                      className="text-indigo-300 hover:underline"
                    >
                      Mye glattere
                    </button>
                    {hasLiveSliderAdjustment && (
                      <>
                        <span className="text-zinc-400">·</span>
                        <button
                          type="button"
                          onClick={resetLiveSliders}
                          className="text-zinc-400 hover:text-white flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Nullstill</span>
                        </button>
                      </>
                    )}
                  </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div>
                    <div className="flex justify-between mb-1 text-2xs text-zinc-300">
                      <span>Rynkedemping</span>
                      <span className="font-mono text-indigo-200">
                        {skinRetouchPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={2}
                      value={skinRetouchPct}
                      onChange={(e) => setSkinRetouchPct(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 text-2xs text-zinc-300">
                      <span>Lysne under øyne</span>
                      <span className="font-mono text-indigo-200">
                        {underEyePct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={2}
                      value={underEyePct}
                      onChange={(e) => setUnderEyePct(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 text-2xs text-zinc-300">
                      <span>Hudglød / Rødhet</span>
                      <span className="font-mono text-indigo-200">
                        {skinGlowWarmth > 0
                          ? `+${skinGlowWarmth}`
                          : skinGlowWarmth}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-35}
                      max={45}
                      step={2}
                      value={skinGlowWarmth}
                      onChange={(e) => setSkinGlowWarmth(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 text-2xs text-zinc-300">
                      <span>Øyeskarphet</span>
                      <span className="font-mono text-indigo-200">
                        {eyeClarityPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={2}
                      value={eyeClarityPct}
                      onChange={(e) => setEyeClarityPct(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </MoreOptions>

              <MoreOptions title="Utsnitt til LinkedIn" hint="Rundt profilbilde">
              <div className="relative rounded-2xl overflow-hidden bg-[#0E111A] border border-white/[0.09] shadow-2xl">
                {/* Toppbanner (4:1 forhold, 1584x396) */}
                <div className="relative aspect-[4/1] w-full bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#312E81] overflow-hidden">
                  {effectiveBannerImage && (
                    <img
                      src={effectiveBannerImage}
                      alt="LinkedIn Toppbanner"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-black/60 backdrop-blur text-2xs font-mono text-zinc-300">
                      Slik ser det ut på LinkedIn
                    </span>
                  </div>
                </div>

                {/* Profilhode + Sirkelavatar */}
                <div className="px-6 pb-6">
                  <div className="relative flex flex-wrap items-end justify-between gap-4 -mt-14 sm:-mt-16 mb-3">
                    <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full border-4 border-[#0E111A] bg-[#141826] overflow-hidden shadow-xl">
                      <img
                        src={displayAvatarUrl}
                        alt="LinkedIn Profilbilde"
                        style={{
                          transform: `translate(${panX}%, ${panY}%) scale(${zoom})`,
                          transformOrigin: 'center center',
                        }}
                        className="w-full h-full object-cover select-none pointer-events-none"
                      />
                      {showEyeGuide && (
                        <div
                          style={{ top: '38%' }}
                          className="absolute inset-x-0 border-t border-dashed border-emerald-400/75 pointer-events-none"
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onMouseDown={() => setHoldingBefore(true)}
                        onMouseUp={() => setHoldingBefore(false)}
                        onMouseLeave={() => setHoldingBefore(false)}
                        onTouchStart={() => setHoldingBefore(true)}
                        onTouchEnd={() => setHoldingBefore(false)}
                        className="px-3 py-1.5 rounded-lg bg-[#161A28] hover:bg-white/10 border border-white/10 text-xs text-zinc-200 flex items-center gap-1.5 select-none"
                      >
                        <Columns2 className="w-3.5 h-3.5 text-amber-300" />
                        <span>Hold for original</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowEyeGuide((v) => !v)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs border flex items-center gap-1.5 ${
                          showEyeGuide
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                            : 'bg-[#161A28] border-white/10 text-zinc-400'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Øyelinje</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleExportSquareAvatar}
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Lagre utsnittet</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <input
                      type="text"
                      value={previewName}
                      onChange={(e) => setPreviewName(e.target.value)}
                      className="bg-transparent text-lg font-bold text-white focus:outline-none focus:border-b border-indigo-400 w-full max-w-md"
                    />
                    <input
                      type="text"
                      value={previewHeadline}
                      onChange={(e) => setPreviewHeadline(e.target.value)}
                      className="bg-transparent text-xs text-zinc-300 focus:outline-none focus:border-b border-indigo-400 w-full"
                    />
                    <p className="text-2xs text-zinc-400">
                      Norge · 500+ forbindelser · Trykk på navnet eller tittelen for å skrive din egen
                    </p>
                  </div>
                </div>
              </div>
              {/* Sirkel-utsnitt & Zoom-kontroller */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-indigo-400" />
                    Plasser ansiktet i sirkelen
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1.08);
                      setPanX(0);
                      setPanY(0);
                    }}
                    className="text-2xs text-zinc-400 hover:text-white"
                  >
                    Nullstill utsnitt
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="flex justify-between mb-1 text-2xs text-zinc-400">
                      <span>Zoom</span>
                      <span className="font-mono text-zinc-200">
                        {zoom.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={2.2}
                      step={0.02}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 text-2xs text-zinc-400">
                      <span>Sideveis</span>
                      <span className="font-mono text-zinc-200">{panX}%</span>
                    </div>
                    <input
                      type="range"
                      min={-35}
                      max={35}
                      step={1}
                      value={panX}
                      onChange={(e) => setPanX(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 text-2xs text-zinc-400">
                      <span>Høyde</span>
                      <span className="font-mono text-zinc-200">{panY}%</span>
                    </div>
                    <input
                      type="range"
                      min={-35}
                      max={35}
                      step={1}
                      value={panY}
                      onChange={(e) => setPanY(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
              </MoreOptions>
            </>
          )}

          <MoreOptions title="Toppbanner til LinkedIn" hint="Bakgrunnen bak profilbildet">
            {effectiveBannerImage && <img src={effectiveBannerImage} alt="Toppbanneret" className="aspect-[4/1] w-full rounded-xl object-cover" />}
              {/* Matchende LinkedIn-toppbanner (1584 x 396) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <ImagePlus className="w-4 h-4 text-indigo-400" />
                      Velg et motiv
                    </span>
                    <p className="text-2xs text-zinc-400">
                      Venstre side holdes rolig, så profilbildet får plass.
                    </p>
                  </div>
                  {effectiveBannerImage && (
                    <button
                      type="button"
                      onClick={() =>
                        handleExportExactBanner(effectiveBannerImage)
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-medium flex items-center gap-1.5 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Lagre banneret</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {BANNER_PRESETS.map((bp) => (
                    <button
                      key={bp.id}
                      type="button"
                      disabled={isGenerating || generatingBanner}
                      onClick={() => handleGenerateBanner(bp.promptNo)}
                      className="p-2.5 rounded-xl bg-[#090B11] hover:bg-indigo-500/15 border border-white/[0.07] hover:border-indigo-400/40 text-left transition disabled:opacity-50"
                    >
                      <span className="text-xs font-medium text-white block">
                        {bp.label}
                      </span>
                      <span className="text-2xs text-indigo-300 mt-1 block">
                        Lag banner, {createPriceLabel(bannerTier).toLowerCase()}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
          </MoreOptions>
        </div>
      </div>

      {/* Stor fullskjerms Før / Etter inspeksjon */}
      {fullPreviewOpen && (
        <div
          onClick={() => setFullPreviewOpen(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md p-4 sm:p-8 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-5xl w-full bg-[#0D101A] border border-white/15 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">
                Før og etter
              </span>
              <button
                type="button"
                onClick={() => setFullPreviewOpen(false)}
                className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white flex items-center gap-1"
              >
                <X className="w-4 h-4" />
                <span>Lukk</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 text-center">
                <span className="text-xs font-mono text-zinc-400">
                  Original
                </span>
                <img
                  src={originalReferenceUrl}
                  alt="Original"
                  className="max-h-[68vh] mx-auto rounded-xl object-contain border border-white/10"
                />
              </div>
              <div className="space-y-1.5 text-center">
                <span className="text-xs font-mono text-emerald-300">
                  Profilbildet
                </span>
                <img
                  src={workingPortraitUrl}
                  alt="Etter"
                  className="max-h-[68vh] mx-auto rounded-xl object-contain border border-indigo-400/35"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
