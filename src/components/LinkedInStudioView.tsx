import React, { useEffect, useMemo, useRef, useState } from 'react';
import { parseSemanticStudioIntent } from '@agents/studio-graph/intentParser';
import { StudioGenerationRequest } from '@agents/types';
import {
  AlertCircle,
  Briefcase,
  Camera,
  Check,
  Columns2,
  Download,
  Eye,
  ImagePlus,
  KeyRound,
  Layers,
  LayoutGrid,
  Loader2,
  Maximize2,
  RotateCcw,
  Sparkles,
  Upload,
  UserCheck,
  Wand2,
  X,
} from 'lucide-react';
import { applyPortraitSkinRetouch } from '../services/portraitRetouch';
import { ProviderApiKeys, StudioImageItem } from '../types/studio';
import { ApiKeySetupGuide } from './ApiKeySetupGuide';

type WorkspaceLayoutMode = 'both' | 'side_by_side' | 'linkedin_card';

interface LinkedInStudioViewProps {
  selectedItem: StudioImageItem;
  apiKeys: ProviderApiKeys;
  onSaveApiKeys: (next: ProviderApiKeys) => void;
  onGeneratePortrait: (
    req: StudioGenerationRequest
  ) => Promise<StudioImageItem | null>;
  isGenerating: boolean;
  progressMessage?: string;
  generationError?: string | null;
  onClearError?: () => void;
  lastEngineNotice?: string | null;
}

interface IndustryPack {
  id: string;
  label: string;
  subtitle: string;
  clothesEditNo: string;
  bgEditNo: string;
  newPromptNo: string;
}

const INDUSTRY_PACKS: IndustryPack[] = [
  {
    id: 'custom_only',
    label: 'Kun mine egne instrukser (Behold klær)',
    subtitle:
      'Beholder klær og stil som på bildet med mindre du ber om endring i tekstfeltet',
    clothesEditNo: '',
    bgEditNo: '',
    newPromptNo:
      'Profesjonelt skandinavisk LinkedIn-portrett med flatterende naturlig portrettbelysning og ekte uttrykk',
  },
  {
    id: 'tech_ai',
    label: 'Tech, AI & Produktleder',
    subtitle: 'Marineblå merino/blazer, lyst nordisk kontor med glass og eik',
    clothesEditNo:
      'Bytt antrekk til en moderne marineblå blazer over en ren mørk t-skjorte eller lys skjorte',
    bgEditNo:
      'sett bakgrunnen til et lyst skandinavisk teknologikontor med varmt eiketre og glass svakt ute av fokus i mykt naturlig dagslys',
    newPromptNo:
      'Profesjonelt LinkedIn-portrett av en vennlig skandinavisk teknologileder i marineblå blazer, lyst nordisk kontor med eikedetaljer ute av fokus, mykt vinduslys fra siden, naturlig hudtekstur og trygt blikk',
  },
  {
    id: 'executive_law',
    label: 'Toppleder, Finans & Jus',
    subtitle: 'Skreddersydd mørk dressjakke & hvit skjorte, rolig studiobakgrunn',
    clothesEditNo:
      'Bytt klær til en eksklusiv skreddersydd koksgrå dressjakke og hvit skjorte',
    bgEditNo:
      'plasser personen foran en rolig varmgrå studiobakgrunn med klassisk balansert portrettbelysning',
    newPromptNo:
      'Klassisk executive LinkedIn-portrett i skreddersydd koksgrå dressjakke og hvit skjorte foran en rolig varmgrå studiobakgrunn, mykt tre-punkts Profoto-lys, ekte hudtekstur og rolig autoritet',
  },
  {
    id: 'consultant',
    label: 'Rådgiver & Konsulent',
    subtitle: 'Imøtekommende og tillitsvekkende i lyst skandinavisk miljø',
    clothesEditNo:
      'Bytt antrekk til en lys marineblå eller sandfarget ullblazer og åpen hvit skjorte',
    bgEditNo:
      'lyst innbydende nordisk kontormiljø ute av fokus i bakgrunnen med flatterende naturlig vinduslys',
    newPromptNo:
      'Tillitsvekkende halvnært LinkedIn-portrett av en skandinavisk rådgiver i pen ullblazer og hvit skjorte uten slips, mykt naturlig dagslys i lyst moderne kontormiljø med kremet uskarphet',
  },
  {
    id: 'creative_design',
    label: 'Kreativ, Design & Arkitektur',
    subtitle: 'Stilren sort/oliven strukturgenser, redaksjonelt lys og karakter',
    clothesEditNo:
      'Bytt antrekk til en minimalistisk sort finstrikket merinogenser under en strukturjakke',
    bgEditNo:
      'sett bakgrunnen til et lyst nordisk arkitektstudio med betong og varmt treverk ute av fokus, redaksjonelt sidelys',
    newPromptNo:
      'Redaksjonelt portrett av en skandinavisk designer i sort merinogenser i et lyst arkitektstudio, mykt naturlig sidelys med fin dybde og autentisk hudtekstur',
  },
  {
    id: 'outdoor_bjorvika',
    label: 'Gründer Utendørs (Bjørvika-stil)',
    subtitle: 'Friskt utendørs dagslys med moderne arkitektur i uskarp bakgrunn',
    clothesEditNo:
      'Bytt antrekk til en pen mørk frakk over en strikket genser',
    bgEditNo:
      'plasser personen utendørs i moderne nordisk bymiljø ved vannkanten med kremet 85mm uskarphet i bakgrunnen og mykt dagslys',
    newPromptNo:
      'Naturlig utendørs LinkedIn-portrett i pen mørk frakk i moderne nordisk byarkitektur ved sjøen, kremet 85mm bakgrunnsuskarphet og mykt flatterende dagslys',
  },
  {
    id: 'health_academia',
    label: 'Forskning, Helse & Akademia',
    subtitle: 'Lyst, rent og vennlig uttrykk med mykt naturlig lys',
    clothesEditNo:
      'Bytt klær til en ren lys blå skjorte og mørk cardigan eller blazer',
    bgEditNo:
      'sett bakgrunnen til et lyst, rolig akademisk eller moderne fagmiljø svakt ute av fokus i naturlig dagslys',
    newPromptNo:
      'Vennlig og troverdig portrett i lys blå skjorte og mørk blazer i et lyst skandinavisk kunnskapsmiljø med bøker og treverk mykt ute av fokus, naturlig dagslys',
  },
];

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

export const LinkedInStudioView: React.FC<LinkedInStudioViewProps> = ({
  selectedItem,
  apiKeys,
  onSaveApiKeys,
  onGeneratePortrait,
  isGenerating,
  progressMessage,
  generationError,
  onClearError,
  lastEngineNotice,
}) => {
  const [layoutMode, setLayoutMode] = useState<WorkspaceLayoutMode>('both');
  const [keyGuideOpen, setKeyGuideOpen] = useState(false);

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

  const [selectedPackId, setSelectedPackId] = useState<string>('custom_only');
  const [activeMicroIds, setActiveMicroIds] = useState<Record<string, boolean>>({});
  const [extraNote, setExtraNote] = useState('');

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

  const generatedHeadshot =
    activeHistoryIdx >= 0 && activeHistoryIdx < headshotHistory.length
      ? headshotHistory[activeHistoryIdx]
      : null;

  const activePack =
    INDUSTRY_PACKS.find((p) => p.id === selectedPackId) ?? INDUSTRY_PACKS[0];

  const hasPaidKey = Boolean(
    apiKeys.falKey.trim() ||
      apiKeys.togetherKey.trim() ||
      apiKeys.openaiKey.trim() ||
      apiKeys.geminiKey.trim()
  );
  const hasAnyUserKey = Boolean(hasPaidKey || apiKeys.hfToken.trim());

  // ORIGINALBILDET til venstre i Side-ved-Side-arbeidsbenken – endres ALDRI underveis!
  const originalReferenceUrl = uploadedSelfie || selectedItem.imageUrl;

  // Eksempelbilder (showcase) er ikke brukerens eget foto – be om opplasting i stedet
  const needsUpload = !uploadedSelfie && Boolean(selectedItem.isShowcasePreset);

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

  const handleUploadSelfie = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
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

  const liveIntentPreview = useMemo(() => {
    const microText = MICRO_RETOUCHES.filter((m) => activeMicroIds[m.id])
      .map((m) => m.fragment)
      .join(', ');
    return parseSemanticStudioIntent(microText, extraNote);
  }, [activeMicroIds, extraNote]);

  const buildFinalHeadshotPrompt = (overridePriorityNote?: string): string => {
    const noteText =
      overridePriorityNote !== undefined ? overridePriorityNote : extraNote;
    const microText = MICRO_RETOUCHES.filter((m) => activeMicroIds[m.id])
      .map((m) => m.fragment)
      .join(', ');
    const intent = parseSemanticStudioIntent(microText, noteText);
    const rd = intent.retouchDirectives;
    const microParts = MICRO_RETOUCHES.filter((m) => activeMicroIds[m.id]).map(
      (m) => m.fragment
    );

    if (!uploadedSelfie) {
      return [noteText.trim(), activePack.newPromptNo, ...microParts]
        .filter(Boolean)
        .join(', ');
    }

    const parts: string[] = [];
    if (noteText.trim()) {
      parts.push(noteText.trim());
    }
    parts.push(...microParts);

    if (!rd.keepOriginalClothes && !rd.customClothesNo && activePack.clothesEditNo) {
      parts.push(activePack.clothesEditNo);
    }
    if (
      !rd.keepOriginalBackground &&
      !rd.customBackgroundNo &&
      activePack.bgEditNo
    ) {
      parts.push(activePack.bgEditNo);
    }

    return parts.filter(Boolean).join(', ') || 'gjør bildet optimalt for linkedin';
  };

  const runHeadshotGeneration = async (customPriorityNote?: string) => {
    onClearError?.();
    const effectiveNote =
      customPriorityNote !== undefined ? customPriorityNote : extraNote;
    const finalPrompt = buildFinalHeadshotPrompt(effectiveNote);

    const sourceDataUrl = uploadedSelfie
      ? editSourceMode === 'current' && workingPortraitUrl.startsWith('data:')
        ? workingPortraitUrl
        : uploadedSelfie
      : null;

    const created = await onGeneratePortrait({
      prompt: finalPrompt,
      userPriorityInstruction: effectiveNote.trim() || undefined,
      genre: 'portrait',
      qualityTier: hasPaidKey ? 'studio_hd' : 'free',
      aspectRatio: '4:5',
      lens: '85mm-f1.4',
      lighting: 'nordic-overcast',
      specialistModel: sourceDataUrl ? 'flux_kontext_edit' : 'flux_photoreal',
      magicPrompt: true,
      creativity: 3.5,
      batchCount: 1,
      hasReferenceImage: Boolean(sourceDataUrl),
      referenceImageDataUrl: sourceDataUrl,
    });

    if (created) {
      setHeadshotHistory((prev) => {
        const next = [...prev, created];
        setActiveHistoryIdx(next.length - 1);
        return next;
      });
      resetLiveSliders();
    }
  };

  const handleOneClickOptimalLinkedIn = async () => {
    const magicPrompt = 'gjør bildet optimalt for linkedin';
    setExtraNote(magicPrompt);
    setSelectedPackId('custom_only');
    await runHeadshotGeneration(magicPrompt);
  };

  const handleGenerateBanner = async (presetPrompt: string) => {
    setGeneratingBanner(true);
    onClearError?.();
    try {
      const created = await onGeneratePortrait({
        prompt: presetPrompt,
        genre: 'architecture',
        qualityTier: hasPaidKey ? 'draft' : 'free',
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
    const a = document.createElement('a');
    a.href = workingPortraitUrl;
    a.download = `linkedin-portrett-full-${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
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
      const a = document.createElement('a');
      a.href = c.toDataURL('image/png');
      a.download = `linkedin-profilbilde-800x800.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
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
      const a = document.createElement('a');
      a.href = c.toDataURL('image/png');
      a.download = `linkedin-toppbanner-1584x396.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };
    img.src = srcUrl;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-5 space-y-5">
      {/* TOPPBAR: Visningsvelger (Side-ved-Side Original vs Arbeidsbilde) + Nøkkel-Guide */}
      <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-zinc-300 mr-1.5">
            Arbeidsmodus:
          </span>
          {(
            [
              {
                id: 'both',
                label: 'Side-ved-Side + Profilkort',
                icon: LayoutGrid,
              },
              {
                id: 'side_by_side',
                label: 'Kun Stor Side-ved-Side (Original ↔ Nytt)',
                icon: Columns2,
              },
              {
                id: 'linkedin_card',
                label: 'Kun LinkedIn-Profilkort',
                icon: UserCheck,
              },
            ] as Array<{
              id: WorkspaceLayoutMode;
              label: string;
              icon: React.FC<{ className?: string }>;
            }>
          ).map((m) => {
            const Icon = m.icon;
            const active = layoutMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setLayoutMode(m.id)}
                aria-pressed={layoutMode === m.id}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition ${
                  active
                    ? 'bg-indigo-600 border-indigo-400 text-white shadow'
                    : 'bg-[#080A11] border-white/[0.08] text-zinc-300 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setKeyGuideOpen(true)}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
            hasAnyUserKey
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25'
              : 'bg-amber-500/15 border-amber-400/40 text-amber-200 hover:bg-amber-500/25'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>
            {hasPaidKey
              ? '✓ Pro-nøkkel aktiv (Nøkkel-guide)'
              : hasAnyUserKey
                ? '✓ HF-Token aktiv (Nøkkel-guide)'
                : 'Slik lager og legger du inn nøkler →'}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[410px_minmax(0,1fr)] gap-6 items-start">
        {/* VENSTRE KOLONNE: Opplasting, 1-klikks Optimalisering, Instrukser & Stil */}
        <div className="space-y-4">
          {/* 1. Kildebilde + 1-klikks «Gjør bildet optimalt for LinkedIn» */}
          <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-indigo-400" />
                1. Ditt Originalbilde (Alltid synlig til venstre)
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                Låser identitet
              </span>
            </div>

            <input
              ref={fileRef}
              type="file"
              aria-label="Last opp portrettfoto"
              accept="image/*"
              onChange={handleUploadSelfie}
              className="hidden"
            />

            {uploadedSelfie ? (
              <div className="space-y-2.5">
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-400/35">
                  <img
                    src={uploadedSelfie}
                    alt="Din opplastede selfie"
                    className="w-14 h-14 rounded-xl object-cover border border-white/15 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-semibold text-white">
                      Originalfoto er låst som referanse!
                    </p>
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="text-indigo-300 hover:text-white underline"
                      >
                        Bytt foto
                      </button>
                      <span className="text-zinc-600">·</span>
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

                {/* 1-klikks hurtigknapp inspirert av «gjør bildet optimalt for linkedin» */}
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handleOneClickOptimalLinkedIn}
                  className="w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>✨ 1-Klikk: «Gjør bildet optimalt for LinkedIn»</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full p-4 rounded-xl border border-dashed border-indigo-400/45 bg-indigo-500/10 hover:bg-indigo-500/15 text-left flex items-center gap-3 transition"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center shrink-0">
                  <Upload className="w-5 h-5 text-indigo-300" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-white block">
                    Last opp bilde av deg selv for å starte
                  </span>
                  <span className="text-[11px] text-zinc-400 block mt-0.5">
                    Originalen vises hele tiden side-ved-side mens du jobber med portrettet!
                  </span>
                </div>
              </button>
            )}
          </div>

          {/* 2. Dine Instrukser & Hurtigvalg (1. PRIORITET!) */}
          <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Wand2 className="w-4 h-4 text-indigo-400" />
                2. Din beskjed til bildet (1. prioritet)
              </span>
              {headshotHistory.length > 0 && uploadedSelfie && (
                <button
                  type="button"
                  onClick={() =>
                    setEditSourceMode((m) =>
                      m === 'original' ? 'current' : 'original'
                    )
                  }
                  className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-400/30 text-indigo-200"
                  title="Velg om neste AI-generering skal starte fra Originalen eller bygge videre på aktivt utkast"
                >
                  Kilde: {editSourceMode === 'current' ? 'Aktivt utkast' : 'Original'}
                </button>
              )}
            </div>

            <textarea
              rows={2}
              aria-label="Din instruks til portrettet"
              value={extraNote}
              onChange={(e) => setExtraNote(e.target.value)}
              placeholder="Skriv på vanlig norsk – f.eks. «gjør bildet optimalt for linkedin», «kan du fjerne en større del av rynkene», «uten slips»..."
              className="w-full bg-[#090B11] border border-white/[0.08] focus:border-indigo-400/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 resize-none"
            />

            <div className="flex flex-wrap gap-1.5">
              {MICRO_RETOUCHES.map((m) => {
                const active = Boolean(activeMicroIds[m.id]);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleMicro(m.id)}
                    aria-pressed={active}
                    className={`text-[11px] px-2.5 py-1 rounded-lg border transition flex items-center gap-1 ${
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
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-indigo-200">
                    Slik tolker AI beskjeden din:
                  </span>
                  {(liveIntentPreview.retouchDirectives.keepOriginalClothes ||
                    liveIntentPreview.retouchDirectives.customClothesNo) && (
                    <span className="text-[10px] text-emerald-300 font-mono">
                      Beholder/bruker dine klær
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {liveIntentPreview.detectedActionsNo.map((act) => (
                    <span
                      key={act}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-200"
                    >
                      ✓ {act}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => runHeadshotGeneration()}
              disabled={isGenerating}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{progressMessage || 'Oppgraderer portrettet ditt...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {uploadedSelfie
                      ? headshotHistory.length > 0
                        ? `Lag nytt utkast (#${headshotHistory.length + 1}) med denne beskjeden`
                        : 'Utfør på mitt bilde'
                      : 'Generer LinkedIn-portrett'}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* 3. Valgfri Bransje- & Klespakke */}
          <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-2.5">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-indigo-400" />
              3. Bransjestil & Antrekk (valgfritt)
            </span>
            <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
              {INDUSTRY_PACKS.map((p) => {
                const active = p.id === selectedPackId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPackId(p.id)}
                    aria-pressed={selectedPackId === p.id}
                    className={`w-full p-2.5 rounded-xl text-left border transition ${
                      active
                        ? 'bg-indigo-500/20 border-indigo-400 text-white'
                        : 'bg-[#090B11] border-white/[0.06] text-zinc-300 hover:border-white/15'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{p.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-indigo-300" />}
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                      {p.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* HØYRE KOLONNE: Side-ved-Side Arbeidsbenk (Original ↔ Arbeidsbilde) + Sanntids Retusj + LinkedIn-kort */}
        <div className="space-y-4">
          {/* Feilmelding */}
          {generationError && (
            <div className="rounded-xl bg-rose-950/85 border border-rose-500/45 px-4 py-3 flex items-start justify-between gap-3 text-xs text-rose-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white block">
                    Kunne ikke fullføre genereringen:
                  </span>
                  <span>{generationError}</span>
                </div>
              </div>
              {onClearError && (
                <button
                  type="button"
                  aria-label="Lukk feilmelding"
                  onClick={onClearError}
                  className="text-rose-300 hover:text-white p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Statuskort etter generering */}
          {generatedHeadshot && !isGenerating && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-2.5 text-xs text-emerald-200 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-medium">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    Utkast #{activeHistoryIdx + 1} er klar! (
                    {lastEngineNotice || generatedHeadshot.providerUsed})
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  {!hasPaidKey && (
                    <button
                      type="button"
                      onClick={() => setKeyGuideOpen(true)}
                      className="px-2.5 py-1 rounded-lg bg-indigo-500/25 hover:bg-indigo-500/35 text-indigo-100 text-[11px] font-semibold flex items-center gap-1"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span>Få Pro-kvalitet (~42 øre)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setFullPreviewOpen(true)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-white text-[11px] font-semibold flex items-center gap-1"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Fullskjerm</span>
                  </button>
                </div>
              </div>
              {generatedHeadshot.graphTrace?.parsedIntent && (
                <div className="text-[11px] text-emerald-100/90 bg-black/20 rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong>Utført instruks:</strong>{' '}
                    {
                      generatedHeadshot.graphTrace.parsedIntent
                        .understoodSummaryNo
                    }
                  </span>
                  <span className="text-[10px] font-mono text-emerald-300/80">
                    {generatedHeadshot.graphTrace.parsedIntent.interpreterEngine}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* === SIDE-VED-SIDE ARBEIDSBENK: ORIGINAL (ALLTID SYNLIG) ↔ AKTIVT BILDE === */}
          {needsUpload && (
            <div className="rounded-2xl bg-[#0D101A] border border-dashed border-indigo-400/40 p-8 sm:p-12 flex flex-col items-center text-center gap-4 min-h-[320px] justify-center">
              <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 flex items-center justify-center">
                <Upload className="w-7 h-7 text-indigo-300" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 max-w-sm">
                <h2 className="text-base font-semibold text-white">
                  Last opp et bilde av deg selv for å starte
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Velg et portrettfoto, så vises originalen side om side med arbeidsbildet mens du forbedrer det.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                Last opp foto
              </button>
            </div>
          )}

          {!needsUpload && (layoutMode === 'both' || layoutMode === 'side_by_side') && (
            <div className="rounded-2xl bg-[#0D101A] border border-white/[0.09] p-4 space-y-4 shadow-2xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* VENSTRE KORT: ORIGINAL (Låst referanse – endres ALDRI) */}
                <div className="rounded-xl bg-[#080A11] border border-white/[0.08] overflow-hidden flex flex-col">
                  <div className="px-3.5 py-2.5 border-b border-white/[0.07] flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-zinc-400" />
                      Original (Urørt referanse)
                    </span>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="text-[11px] text-indigo-300 hover:text-white"
                    >
                      {uploadedSelfie ? 'Bytt original' : 'Last opp foto'}
                    </button>
                  </div>
                  <div
                    className={`relative w-full bg-[#06080E] flex items-center justify-center p-2 ${
                      layoutMode === 'side_by_side'
                        ? 'h-[470px]'
                        : 'h-[350px]'
                    }`}
                  >
                    <img
                      src={originalReferenceUrl}
                      alt="Originalbilde"
                      className="max-h-full max-w-full object-contain rounded-lg"
                    />
                  </div>
                </div>

                {/* HØYRE KORT: DITT ARBEIDSBILDE (Oppdateres live med AI & retusjspaker!) */}
                <div className="rounded-xl bg-[#080A11] border border-indigo-400/35 overflow-hidden flex flex-col">
                  <div className="px-3.5 py-2.5 border-b border-white/[0.07] flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white flex items-center gap-1.5 truncate">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      {generatedHeadshot
                        ? `Arbeidsbilde · Utkast #${activeHistoryIdx + 1}`
                        : hasLiveSliderAdjustment
                          ? 'Arbeidsbilde (Sanntids retusj)'
                          : 'Arbeidsbilde (Klar for endring)'}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setFullPreviewOpen(true)}
                        aria-label="Forstørr sammenligning"
                        className="p-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 hover:text-white"
                        title="Forstørr sammenligning"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadFullPortrait}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold flex items-center gap-1"
                        title="Last ned portrettet i full oppløsning"
                      >
                        <Download className="w-3 h-3" />
                        <span>Last ned</span>
                      </button>
                    </div>
                  </div>

                  <div
                    className={`relative w-full bg-[#06080E] flex items-center justify-center p-2 ${
                      layoutMode === 'side_by_side'
                        ? 'h-[470px]'
                        : 'h-[350px]'
                    }`}
                  >
                    {isGenerating && (
                      <div className="absolute inset-0 z-20 bg-[#070910]/80 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center">
                        <Loader2 className="w-7 h-7 text-indigo-400 animate-spin mb-2.5" />
                        <p className="text-xs font-semibold text-white">
                          {progressMessage || 'Jobber med portrettet ditt...'}
                        </p>
                        <p className="text-[11px] text-zinc-400 mt-1">
                          Originalbildet til venstre forblir helt urørt så du enkelt kan sammenligne!
                        </p>
                      </div>
                    )}
                    <img
                      src={workingPortraitUrl}
                      alt="Aktivt arbeidsbilde"
                      className="max-h-full max-w-full object-contain rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* Versjons-velger hvis brukeren har generert ett eller flere utkast */}
              {headshotHistory.length > 0 && (
                <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-zinc-400 flex items-center gap-1 mr-1">
                      <Layers className="w-3.5 h-3.5 text-indigo-400" />
                      Dine utkast:
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveHistoryIdx(-1)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] border transition ${
                        activeHistoryIdx === -1
                          ? 'bg-zinc-700 border-zinc-400 text-white'
                          : 'bg-[#080A11] border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      Kun Original + Spaker
                    </button>
                    {headshotHistory.map((h, idx) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => setActiveHistoryIdx(idx)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] border transition ${
                          activeHistoryIdx === idx
                            ? 'bg-indigo-600 border-indigo-400 text-white font-semibold'
                            : 'bg-[#080A11] border-white/10 text-zinc-300 hover:text-white'
                        }`}
                      >
                        Utkast #{idx + 1}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] text-zinc-500">
                    Klikk mellom utkastene dine – originalen til venstre blir alltid stående!
                  </span>
                </div>
              )}

              {/* 4 Sanntids Studio-Retusjspaker rett under Side-ved-Side-bildene */}
              <div className="p-3.5 rounded-xl bg-indigo-500/[0.06] border border-indigo-400/20 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Wand2 className="w-3.5 h-3.5 text-indigo-300" />
                    Sanntids Finjustering av Hud & Blikk (ser effekten direkte mot originalen!)
                  </span>
                  <div className="flex items-center gap-2 text-[11px]">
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
                      Naturlig LinkedIn-glød
                    </button>
                    <span className="text-zinc-600">·</span>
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
                      Sterk rynkedemping
                    </button>
                    {hasLiveSliderAdjustment && (
                      <>
                        <span className="text-zinc-600">·</span>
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
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div>
                    <div className="flex justify-between mb-1 text-[11px] text-zinc-300">
                      <span>Rynkedemping</span>
                      <span className="font-mono text-indigo-200">
                        {skinRetouchPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Rynkedemping"
                      min={0}
                      max={100}
                      step={2}
                      value={skinRetouchPct}
                      onChange={(e) => setSkinRetouchPct(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 text-[11px] text-zinc-300">
                      <span>Lysne under øyne</span>
                      <span className="font-mono text-indigo-200">
                        {underEyePct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Lysne under øyne"
                      min={0}
                      max={100}
                      step={2}
                      value={underEyePct}
                      onChange={(e) => setUnderEyePct(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 text-[11px] text-zinc-300">
                      <span>Hudglød / Rødhet</span>
                      <span className="font-mono text-indigo-200">
                        {skinGlowWarmth > 0
                          ? `+${skinGlowWarmth}`
                          : skinGlowWarmth}
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Hudglød / Rødhet"
                      min={-35}
                      max={45}
                      step={2}
                      value={skinGlowWarmth}
                      onChange={(e) => setSkinGlowWarmth(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 text-[11px] text-zinc-300">
                      <span>Øyeskarphet</span>
                      <span className="font-mono text-indigo-200">
                        {eyeClarityPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Øyeskarphet"
                      min={0}
                      max={100}
                      step={2}
                      value={eyeClarityPct}
                      onChange={(e) => setEyeClarityPct(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* === LINKEDIN PROFILKORT & SIRKEL-UTSNITT === */}
          {!needsUpload && (layoutMode === 'both' || layoutMode === 'linkedin_card') && (
            <>
              <div className="relative rounded-2xl overflow-hidden bg-[#0E111A] border border-white/[0.09] shadow-2xl">
                {isGenerating && layoutMode === 'linkedin_card' && (
                  <div className="absolute inset-0 z-30 bg-[#070910]/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                    <Loader2 className="w-7 h-7 text-indigo-400 animate-spin mb-2" />
                    <p className="text-sm font-semibold text-white">
                      {progressMessage || 'Oppgraderer portrettet ditt...'}
                    </p>
                  </div>
                )}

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
                    <span className="px-2 py-0.5 rounded bg-black/60 backdrop-blur text-[10px] font-mono text-zinc-300">
                      LinkedIn-simulering · 800×800 sirkel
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
                        <span>Hold for Original</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowEyeGuide((v) => !v)}
                        aria-pressed={showEyeGuide}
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
                        <span>Last ned Sirkel-utsnitt (800×800)</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <input
                      type="text"
                      aria-label="Navn i profilforhåndsvisning"
                      value={previewName}
                      onChange={(e) => setPreviewName(e.target.value)}
                      className="bg-transparent text-lg font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 focus:border-b border-indigo-400 w-full max-w-md"
                    />
                    <input
                      type="text"
                      aria-label="Overskrift i profilforhåndsvisning"
                      value={previewHeadline}
                      onChange={(e) => setPreviewHeadline(e.target.value)}
                      className="bg-transparent text-xs text-zinc-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 focus:border-b border-indigo-400 w-full"
                    />
                    <p className="text-[11px] text-zinc-500">
                      Norge · 500+ forbindelser · Klikk på navn/tittel over for å teste mot din egen profiltekst
                    </p>
                  </div>
                </div>
              </div>

              {/* Sirkel-utsnitt & Zoom-kontroller */}
              <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-indigo-400" />
                    Finjuster utsnitt i LinkedIn-sirkelen
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1.08);
                      setPanX(0);
                      setPanY(0);
                    }}
                    className="text-[11px] text-zinc-400 hover:text-white"
                  >
                    Nullstill utsnitt
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="flex justify-between mb-1 text-[11px] text-zinc-400">
                      <span>Zoom (Nærhet)</span>
                      <span className="font-mono text-zinc-200">
                        {zoom.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Zoom (Nærhet)"
                      min={1}
                      max={2.2}
                      step={0.02}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 text-[11px] text-zinc-400">
                      <span>Sideveis (X)</span>
                      <span className="font-mono text-zinc-200">{panX}%</span>
                    </div>
                    <input
                      type="range"
                      aria-label="Sideveis (X)"
                      min={-35}
                      max={35}
                      step={1}
                      value={panX}
                      onChange={(e) => setPanX(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 text-[11px] text-zinc-400">
                      <span>Høyde (Y)</span>
                      <span className="font-mono text-zinc-200">{panY}%</span>
                    </div>
                    <input
                      type="range"
                      aria-label="Høyde (Y)"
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

              {/* Matchende LinkedIn-toppbanner (1584 x 396) */}
              <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <ImagePlus className="w-4 h-4 text-indigo-400" />
                      Lag matchende LinkedIn-toppbanner (1584×396 px)
                    </span>
                    <p className="text-[11px] text-zinc-400">
                      Komponert med rolig venstreside slik at profilsirkelen din aldri krasjer med motivet.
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
                      <span>Last ned 1584×396</span>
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
                      <span className="text-[11px] text-indigo-300 mt-1 block">
                        Klikk for å generere banner →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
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
                Side-ved-Side Inspeksjon i Full Størrelse (Original vs. Ditt Portrett)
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
                  ORIGINAL (Urørt referanse)
                </span>
                <img
                  src={originalReferenceUrl}
                  alt="Originalbilde før endring"
                  className="max-h-[68vh] mx-auto rounded-xl object-contain border border-white/10"
                />
              </div>
              <div className="space-y-1.5 text-center">
                <span className="text-xs font-mono text-emerald-300">
                  AKTIVT PORTRETT
                </span>
                <img
                  src={workingPortraitUrl}
                  alt="Bilde etter endring"
                  className="max-h-[68vh] mx-auto rounded-xl object-contain border border-indigo-400/35"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Komplett Nøkkel-Guide & Hurtiginnlegging som modal (mister ikke opplastet bilde!) */}
      {keyGuideOpen && (
        <ApiKeySetupGuide
          apiKeys={apiKeys}
          onSaveApiKeys={onSaveApiKeys}
          onCloseModal={() => setKeyGuideOpen(false)}
        />
      )}
    </div>
  );
};
