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
  Loader2,
  Maximize2,
  Sparkles,
  Upload,
  UserCheck,
  Wand2,
  X,
} from 'lucide-react';
import { applyPortraitSkinRetouch } from '../services/portraitRetouch';
import { ProviderApiKeys, StudioImageItem } from '../types/studio';

interface LinkedInStudioViewProps {
  selectedItem: StudioImageItem;
  apiKeys: ProviderApiKeys;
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
    label: 'Kun mine egne instrukser',
    subtitle: 'Beholder klær og bakgrunn med mindre du ber om å endre dem i tekstfeltet',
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
      resolve(c.toDataURL('image/jpeg', 0.9));
    };
    img.onerror = () => resolve(raw);
    img.src = raw;
  });
}

export const LinkedInStudioView: React.FC<LinkedInStudioViewProps> = ({
  selectedItem,
  apiKeys,
  onGeneratePortrait,
  isGenerating,
  progressMessage,
  generationError,
  onClearError,
  lastEngineNotice,
}) => {
  const [uploadedSelfie, setUploadedSelfie] = useState<string | null>(null);
  const [generatedHeadshot, setGeneratedHeadshot] =
    useState<StudioImageItem | null>(null);
  const [generatedBanner, setGeneratedBanner] =
    useState<StudioImageItem | null>(null);
  const [holdingBefore, setHoldingBefore] = useState(false);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);

  const [selectedPackId, setSelectedPackId] = useState<string>(
    INDUSTRY_PACKS[1].id
  );
  const [activeMicroIds, setActiveMicroIds] = useState<Record<string, boolean>>({
    eye_catchlight: true,
  });
  const [extraNote, setExtraNote] = useState('');

  // Profilkort-forhåndsvisning & utsnitt (Zoom + X/Y pan) + Sanntids Hudretusj
  const [zoom, setZoom] = useState(1.08);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [skinRetouchPct, setSkinRetouchPct] = useState(0);
  const [retouchedAvatarUrl, setRetouchedAvatarUrl] = useState<string | null>(
    null
  );
  const [showEyeGuide, setShowEyeGuide] = useState(true);
  const [previewName, setPreviewName] = useState('Navn Etternavn');
  const [previewHeadline, setPreviewHeadline] = useState(
    'Leder · Rådgiver · Teknologi & Forretningsutvikling'
  );
  const [generatingBanner, setGeneratingBanner] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);

  const activePack =
    INDUSTRY_PACKS.find((p) => p.id === selectedPackId) ?? INDUSTRY_PACKS[0];

  const hasPaidKey = Boolean(
    apiKeys.falKey.trim() ||
      apiKeys.togetherKey.trim() ||
      apiKeys.openaiKey.trim() ||
      apiKeys.geminiKey.trim()
  );

  // Grunnlag for portrettet (før sanntids hudretusj-slider)
  const rawActiveAvatarUrl = generatedHeadshot
    ? generatedHeadshot.imageUrl
    : uploadedSelfie
      ? uploadedSelfie
      : selectedItem.imageUrl;

  // Kjør ekte kantbevarende YCbCr hud- og rynkeretusj i nettleseren når slider > 0 %
  useEffect(() => {
    let cancelled = false;
    if (skinRetouchPct <= 2) {
      setRetouchedAvatarUrl(null);
      return;
    }
    const timer = setTimeout(() => {
      applyPortraitSkinRetouch(rawActiveAvatarUrl, skinRetouchPct)
        .then((resUrl) => {
          if (!cancelled) setRetouchedAvatarUrl(resUrl);
        })
        .catch(() => {
          if (!cancelled) setRetouchedAvatarUrl(null);
        });
    }, 60);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [rawActiveAvatarUrl, skinRetouchPct]);

  // VIKTIG: Hvis bruker har lastet opp eget foto, skal SIRKELEN ALLTID vise brukerens eget foto
  // eller det ferdig genererte LinkedIn-portrettet av brukeren – aldri en fremmed demoperson!
  const displayAvatarUrl =
    holdingBefore && uploadedSelfie
      ? uploadedSelfie
      : retouchedAvatarUrl || rawActiveAvatarUrl;

  const effectiveBannerImage = generatedBanner?.imageUrl || null;

  const toggleMicro = (id: string) => {
    setActiveMicroIds((prev) => {
      const nextVal = !prev[id];
      if (id === 'smooth_wrinkles' && nextVal && skinRetouchPct < 65) {
        setSkinRetouchPct(72);
      } else if (id === 'smooth_wrinkles' && !nextVal) {
        setSkinRetouchPct(0);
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
    setGeneratedHeadshot(null);
    setZoom(1.06);
    setPanX(0);
    setPanY(0);
  };

  // Sanntids semantisk tolkning av brukerens fritekst + hurtigvalg!
  const liveIntentPreview = useMemo(() => {
    const microText = MICRO_RETOUCHES.filter((m) => activeMicroIds[m.id])
      .map((m) => m.fragment)
      .join(', ');
    return parseSemanticStudioIntent(microText, extraNote);
  }, [activeMicroIds, extraNote]);

  const buildFinalHeadshotPrompt = (): string => {
    const rd = liveIntentPreview.retouchDirectives;
    const microParts = MICRO_RETOUCHES.filter((m) => activeMicroIds[m.id]).map(
      (m) => m.fragment
    );

    if (!uploadedSelfie) {
      return [extraNote.trim(), activePack.newPromptNo, ...microParts]
        .filter(Boolean)
        .join(', ');
    }

    // Ved redigering av eget foto:
    // 1. Brukerens egen beskjed står ALLTID FØRST (høyest vekt hos AI-modellen)
    // 2. Hvis brukeren selv styrer klær eller ber om å beholde klær, dropper vi pakkens klesinstruks!
    // 3. Hvis brukeren selv styrer bakgrunn eller ber om å beholde bakgrunn, dropper vi pakkens bakgrunnsinstruks!
    const parts: string[] = [];
    if (extraNote.trim()) {
      parts.push(extraNote.trim());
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

    return parts.filter(Boolean).join(', ');
  };

  const handleGenerateHeadshot = async () => {
    onClearError?.();
    const finalPrompt = buildFinalHeadshotPrompt();
    const created = await onGeneratePortrait({
      prompt: finalPrompt,
      userPriorityInstruction: extraNote.trim() || undefined,
      genre: 'portrait',
      qualityTier: hasPaidKey ? 'studio_hd' : 'free',
      aspectRatio: '4:5',
      lens: '85mm-f1.4',
      lighting: 'nordic-overcast',
      specialistModel: uploadedSelfie ? 'flux_kontext_edit' : 'flux_photoreal',
      magicPrompt: true,
      creativity: 3.5,
      batchCount: 1,
      hasReferenceImage: Boolean(uploadedSelfie),
      referenceImageDataUrl: uploadedSelfie,
    });
    if (created) {
      setGeneratedHeadshot(created);
      // Retusj fra beskjeden er nå bakt direkte inn i bildet fra motoren – nullstill ekstra-spaken til 0% så den ikke dobles!
      setSkinRetouchPct(0);
    }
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

  const handleExportSquareAvatar = () => {
    const img = new Image();
    if (!displayAvatarUrl.startsWith('data:') && !displayAvatarUrl.startsWith('/')) {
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

      const coverScale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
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
    img.src = displayAvatarUrl;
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
      const s = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight);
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
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-[420px_minmax(0,1fr)] gap-6">
      {/* VENSTRE: Opplasting, Bransjestil & Mikro-justeringer */}
      <div className="space-y-5">
        <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-indigo-400" />
              1. Ditt Kildebilde (Ansiktsbevarende AI)
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
              Beholder ansiktet
            </span>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleUploadSelfie}
            className="hidden"
          />

          {uploadedSelfie ? (
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-400/35">
              <img
                src={uploadedSelfie}
                alt="Din opplastede selfie"
                className="w-16 h-16 rounded-xl object-cover border border-white/15 shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-semibold text-white">
                  Eget foto er aktivt!
                </p>
                <p className="text-[11px] text-indigo-200/85 leading-snug">
                  Ansiktet ditt beholdes mens lys, bakgrunn og stil tilpasses valgt bransje.
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="text-[11px] text-indigo-300 hover:text-white underline"
                  >
                    Bytt foto
                  </button>
                  <span className="text-zinc-600">·</span>
                  <button
                    onClick={() => {
                      setUploadedSelfie(null);
                      setGeneratedHeadshot(null);
                    }}
                    className="text-[11px] text-zinc-400 hover:text-white"
                  >
                    Fjern (lag fiktivt portrett)
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              onClick={() => fileRef.current?.click()}
              className="w-full p-4 rounded-xl border border-dashed border-indigo-400/45 bg-indigo-500/10 hover:bg-indigo-500/15 text-left flex items-center gap-3 transition"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5 text-indigo-300" />
              </div>
              <div>
                <span className="text-xs font-semibold text-white block">
                  Last opp selfie / portrettfoto av deg selv
                </span>
                <span className="text-[11px] text-zinc-400 block mt-0.5">
                  Tips: Vanlig dagslys ved et vindu uten solbriller gir aller best resultat!
                </span>
              </div>
            </button>
          )}
        </div>

        {/* 2. Bransjepakke */}
        <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
          <span className="text-xs font-semibold text-white flex items-center gap-1.5">
            <Briefcase className="w-4 h-4 text-indigo-400" />
            2. Velg Bransje & Uttrykk
          </span>

          <div className="grid grid-cols-1 gap-2">
            {INDUSTRY_PACKS.map((pack) => {
              const active = pack.id === selectedPackId;
              return (
                <button
                  key={pack.id}
                  onClick={() => setSelectedPackId(pack.id)}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    active
                      ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                      : 'bg-[#090B11] border-white/[0.06] text-zinc-300 hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">{pack.label}</span>
                    {active && <Check className="w-3.5 h-3.5 text-indigo-300" />}
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    {pack.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Mikro-justeringer */}
        <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
          <span className="text-xs font-semibold text-white flex items-center gap-1.5">
            <Wand2 className="w-4 h-4 text-indigo-400" />
            3. Finjusteringer (valgfritt)
          </span>

          <div className="flex flex-wrap gap-1.5">
            {MICRO_RETOUCHES.map((m) => {
              const active = Boolean(activeMicroIds[m.id]);
              return (
                <button
                  key={m.id}
                  onClick={() => toggleMicro(m.id)}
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

          <textarea
            rows={2}
            value={extraNote}
            onChange={(e) => setExtraNote(e.target.value)}
            placeholder="Skriv akkurat hva du ønsker på vanlig norsk – f.eks. «kan du fjerne en større del av rynkene», «behold klærne mine», «uten slips» eller «lysne under øynene»..."
            className="w-full bg-[#090B11] border border-white/[0.08] focus:border-indigo-400/60 focus:outline-none rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 resize-none"
          />

          {/* Sanntids bekreftelse som viser NØYAKTIG hvordan appen forstår beskjeden din! */}
          {(extraNote.trim().length > 0 ||
            Object.values(activeMicroIds).some(Boolean)) && (
            <div className="rounded-xl bg-indigo-500/[0.08] border border-indigo-400/25 px-3 py-2 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-indigo-200">
                  Slik tolker AI beskjeden din (1. prioritet):
                </span>
                {(liveIntentPreview.retouchDirectives.keepOriginalClothes ||
                  liveIntentPreview.retouchDirectives.customClothesNo) && (
                  <span className="text-[10px] text-emerald-300 font-mono">
                    Overstyrer stilpakkens klær
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {liveIntentPreview.detectedActionsNo.map((act) => (
                  <span
                    key={act}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-200"
                  >
                    ✓ {act}
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={handleGenerateHeadshot}
            disabled={isGenerating}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{progressMessage || 'Skaper LinkedIn-portrett...'}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>
                  {uploadedSelfie
                    ? generatedHeadshot
                      ? 'Generer ny LinkedIn-variant av mitt foto'
                      : 'Lag LinkedIn-portrett av mitt foto'
                    : 'Generer LinkedIn-portrett'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* HØYRE: Statusmeldinger + Live LinkedIn-Profilsimulator + Sirkel-utsnitt + Toppbanner */}
      <div className="space-y-4">
        {/* Tydelig feilmelding hvis noe gikk galt */}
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
                onClick={onClearError}
                className="text-rose-300 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Tydelig statusindikator for om sirkelen viser ubehandlet råfoto eller ferdig AI-portrett */}
        {uploadedSelfie && !generatedHeadshot && !isGenerating && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-4 py-2.5 text-xs text-amber-200 flex items-center justify-between gap-3">
            <span>
              <strong>Forhåndsvisning av ditt opplastede råfoto:</strong> Velg bransjestil til venstre og trykk den lilla knappen <strong>«Lag LinkedIn-portrett av mitt foto»</strong> for å oppgradere lys, bakgrunn og antrekk!
            </span>
          </div>
        )}

        {generatedHeadshot && !isGenerating && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-2.5 text-xs text-emerald-200 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-medium">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Nytt LinkedIn-portrett er ferdig! (
                  {lastEngineNotice || generatedHeadshot.providerUsed})
                </span>
              </span>
              <button
                onClick={() => setFullPreviewOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-white text-[11px] font-semibold flex items-center gap-1"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Se Før / Etter i full størrelse</span>
              </button>
            </div>
            {generatedHeadshot.graphTrace?.parsedIntent && (
              <div className="text-[11px] text-emerald-100/90 bg-black/20 rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>Utført instruks:</strong>{' '}
                  {generatedHeadshot.graphTrace.parsedIntent.understoodSummaryNo}
                </span>
                <span className="text-[10px] font-mono text-emerald-300/80">
                  {generatedHeadshot.graphTrace.parsedIntent.interpreterEngine}
                </span>
              </div>
            )}
            {(generatedHeadshot.providerUsed.includes('BiRefNet') ||
              (lastEngineNotice && lastEngineNotice.includes('BiRefNet'))) && (
              <p className="text-[11px] text-emerald-100/80 leading-relaxed">
                Tips: Gratis GPU-kø for ansiktsredigering var opptatt, så vi brukte <strong>BiRefNet + automatisk hudretusj</strong> (bevarer ditt ekte foto 100 %). Dra gjerne ekstra i <strong>«Sanntids Hud-retusj & Rynkedemping»</strong> under kortet – eller legg inn <code className="text-white">HF_TOKEN</code> (gratis) / <code className="text-white">FAL_KEY</code> (~42 øre) under Økonomi for full AI-endring av smil og antrekk.
              </p>
            )}
          </div>
        )}

        {/* Ekte LinkedIn-kort forhåndsvisning */}
        <div className="relative rounded-2xl overflow-hidden bg-[#0E111A] border border-white/[0.09] shadow-2xl">
          {/* Live fremdriftsoverlay rett oppå LinkedIn-kortet mens AI jobber */}
          {isGenerating && (
            <div className="absolute inset-0 z-30 bg-[#070910]/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center mb-3">
                <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
              </div>
              <p className="text-sm font-semibold text-white">
                {progressMessage || 'Oppgraderer portrettet ditt...'}
              </p>
              <p className="text-xs text-zinc-400 mt-1 max-w-md">
                Beholder ansiktet ditt og tilpasser portrettlys og studiobakgrunn (tar vanligvis 6–20 sekunder).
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
            <div className="absolute top-2.5 right-3 flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded bg-black/60 backdrop-blur text-[10px] font-mono text-zinc-200 border border-white/10">
                LinkedIn Live-sjekk (1584×396 + Sirkel)
              </span>
            </div>
          </div>

          {/* Profilhode med overlappende sirkel */}
          <div className="px-6 pb-6 relative">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-14 sm:-mt-16 mb-3">
              {/* Den runde LinkedIn-rammen */}
              <div
                onClick={() => setFullPreviewOpen(true)}
                title="Klikk for å se hele portrettet i stor visning"
                className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full border-4 border-[#0E111A] bg-[#141824] overflow-hidden shadow-xl shrink-0 cursor-pointer group"
              >
                <img
                  src={displayAvatarUrl}
                  alt="Profilbilde i sirkel"
                  style={{
                    transform: `translate(${panX}%, ${panY}%) scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className="w-full h-full object-cover"
                />

                {/* Valgfri øyehøyde-guide */}
                {showEyeGuide && (
                  <div className="absolute inset-0 pointer-events-none">
                    <div
                      className="absolute left-0 right-0 border-t border-dashed border-emerald-400/75"
                      style={{ top: '38%' }}
                    />
                    <span
                      className="absolute right-2 text-[8px] font-mono bg-black/70 text-emerald-300 px-1 rounded"
                      style={{ top: '28%' }}
                    >
                      Øyelinje
                    </span>
                  </div>
                )}

                {holdingBefore && (
                  <span className="absolute bottom-2 inset-x-0 mx-auto w-fit px-2 py-0.5 rounded bg-black/80 text-[9px] font-mono text-amber-300">
                    FØR
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {uploadedSelfie && generatedHeadshot && (
                  <button
                    onMouseDown={() => setHoldingBefore(true)}
                    onMouseUp={() => setHoldingBefore(false)}
                    onMouseLeave={() => setHoldingBefore(false)}
                    onTouchStart={() => setHoldingBefore(true)}
                    onTouchEnd={() => setHoldingBefore(false)}
                    className="px-3 py-1.5 rounded-lg text-xs border bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-zinc-200 flex items-center gap-1.5 select-none"
                  >
                    <Columns2 className="w-3.5 h-3.5 text-indigo-300" />
                    <span>Hold for Før-foto</span>
                  </button>
                )}

                <button
                  onClick={() => setShowEyeGuide((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg text-xs border flex items-center gap-1.5 transition ${
                    showEyeGuide
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                      : 'bg-white/[0.05] border-white/10 text-zinc-300'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Øyehøyde-guide</span>
                </button>

                <button
                  onClick={handleExportSquareAvatar}
                  className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Last ned Profilbilde (800×800)</span>
                </button>
              </div>
            </div>

            {/* Redigerbar LinkedIn-tekst for realistisk forhåndsvisning */}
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
              <p className="text-[11px] text-zinc-500">
                Norge · 500+ forbindelser · Klikk på navn/tittel over for å teste mot din egen profiltekst
              </p>
            </div>
          </div>
        </div>

        {/* Sirkel-utsnitt, Zoom & Sanntids Rynkedemping */}
        <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-4">
          {/* Sanntids Hud- & Rynkeretusj (virker umiddelbart på ethvert portrett!) */}
          <div className="p-3 rounded-xl bg-indigo-500/[0.08] border border-indigo-400/25 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5 text-indigo-300" />
                Sanntids Hud-retusj & Rynkedemping (bevarer øyne & skarphet 100 %)
              </span>
              <span className="font-mono text-indigo-200 font-semibold">
                {skinRetouchPct === 0 ? 'Av (0%)' : `${skinRetouchPct}%`}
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
            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span>0% = Helt uendret hud</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSkinRetouchPct(55)}
                  className="text-indigo-300 hover:underline"
                >
                  Naturlig (55%)
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setSkinRetouchPct(82)}
                  className="text-indigo-300 hover:underline"
                >
                  Sterk rynkedemping (82%)
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-indigo-400" />
              Finjuster utsnitt i LinkedIn-sirkelen
            </span>
            <button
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
          <p className="text-[11px] text-zinc-400">
            Proff-regel for LinkedIn: Øynene bør ligge rett på den stiplede grønne linjen (~38 % fra toppen), og hodet bør fylle ca. 60 % av sirkelen.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <div className="flex justify-between mb-1 text-[11px] text-zinc-400">
                <span>Zoom (Nærhet)</span>
                <span className="font-mono text-zinc-200">{zoom.toFixed(2)}x</span>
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
              <div className="flex justify-between mb-1 text-[11px] text-zinc-400">
                <span>Sideveis (X)</span>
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
              <div className="flex justify-between mb-1 text-[11px] text-zinc-400">
                <span>Høyde (Y)</span>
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
                onClick={() => handleExportExactBanner(effectiveBannerImage)}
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
                disabled={isGenerating || generatingBanner}
                onClick={() => handleGenerateBanner(bp.promptNo)}
                className="p-2.5 rounded-xl bg-[#090B11] hover:bg-indigo-500/15 border border-white/[0.07] hover:border-indigo-400/40 text-left transition disabled:opacity-50"
              >
                <span className="text-xs font-medium text-white block">
                  {bp.label}
                </span>
                <span className="text-[10px] text-indigo-300 mt-1 block">
                  Klikk for å generere banner →
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stor portrettvisning (Før vs Etter side-ved-side) */}
      {fullPreviewOpen && (
        <div
          onClick={() => setFullPreviewOpen(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md p-4 sm:p-8 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full bg-[#0D101A] border border-white/15 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">
                Portrett-inspeksjon i full størrelse
              </span>
              <button
                onClick={() => setFullPreviewOpen(false)}
                className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white flex items-center gap-1"
              >
                <X className="w-4 h-4" />
                <span>Lukk</span>
              </button>
            </div>

            <div
              className={`grid gap-4 ${
                uploadedSelfie && generatedHeadshot
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1'
              }`}
            >
              {uploadedSelfie && generatedHeadshot && (
                <div className="space-y-1.5 text-center">
                  <span className="text-xs font-mono text-zinc-400">
                    FØR: Opplastet foto
                  </span>
                  <img
                    src={uploadedSelfie}
                    alt="Før"
                    className="max-h-[62vh] mx-auto rounded-xl object-contain border border-white/10"
                  />
                </div>
              )}
              <div className="space-y-1.5 text-center">
                <span className="text-xs font-mono text-emerald-300">
                  {generatedHeadshot
                    ? 'ETTER: Ferdig LinkedIn-portrett'
                    : 'Aktivt bilde'}
                </span>
                <img
                  src={displayAvatarUrl}
                  alt="Etter"
                  className="max-h-[62vh] mx-auto rounded-xl object-contain border border-indigo-400/35"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
