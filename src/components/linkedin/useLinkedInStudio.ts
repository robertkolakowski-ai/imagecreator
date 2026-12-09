import React, { useMemo, useRef, useState } from 'react';
import { parseSemanticStudioIntent } from '@agents/studio-graph/intentParser';
import { StudioGenerationRequest } from '@agents/types';
import { ProviderApiKeys, StudioImageItem } from '../../types/studio';
import { BANNER_PRESETS, INDUSTRY_PACKS, MICRO_RETOUCHES, WorkspaceLayoutMode } from './constants';
import { compressFileToDataUrl } from './imageUtils';
import { useRetouchSliders } from './useRetouchSliders';

interface Params {
  selectedItem: StudioImageItem;
  apiKeys: ProviderApiKeys;
  onGeneratePortrait: (req: StudioGenerationRequest) => Promise<StudioImageItem | null>;
  onClearError?: () => void;
}

/** All tilstand og handlinger for LinkedIn Studio (opplasting, utkast, retusj, utsnitt, banner). */
export function useLinkedInStudio({
  selectedItem,
  apiKeys,
  onGeneratePortrait,
  onClearError,
}: Params) {
  const [layoutMode, setLayoutMode] = useState<WorkspaceLayoutMode>('both');
  const [keyGuideOpen, setKeyGuideOpen] = useState(false);

  const [uploadedSelfie, setUploadedSelfie] = useState<string | null>(null);
  const [headshotHistory, setHeadshotHistory] = useState<StudioImageItem[]>([]);
  const [activeHistoryIdx, setActiveHistoryIdx] = useState<number>(-1);
  const [editSourceMode, setEditSourceMode] = useState<'original' | 'current'>('original');

  const [generatedBanner, setGeneratedBanner] = useState<StudioImageItem | null>(null);
  const [holdingBefore, setHoldingBefore] = useState(false);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);

  const [selectedPackId, setSelectedPackId] = useState<string>('custom_only');
  const [activeMicroIds, setActiveMicroIds] = useState<Record<string, boolean>>({});
  const [extraNote, setExtraNote] = useState('');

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

  const activePack = INDUSTRY_PACKS.find((p) => p.id === selectedPackId) ?? INDUSTRY_PACKS[0];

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

  // Grunnlag for det aktive arbeidsbildet (før sanntids finjusteringsspaker)
  const rawActiveAvatarUrl = generatedHeadshot ? generatedHeadshot.imageUrl : originalReferenceUrl;

  const retouch = useRetouchSliders(rawActiveAvatarUrl);

  const workingPortraitUrl = retouch.retouchedUrl || rawActiveAvatarUrl;
  const displayAvatarUrl = holdingBefore ? originalReferenceUrl : workingPortraitUrl;
  const effectiveBannerImage = generatedBanner?.imageUrl || null;

  const toggleMicro = (id: string) => {
    setActiveMicroIds((prev) => {
      const nextVal = !prev[id];
      if (!generatedHeadshot) {
        if (id === 'smooth_wrinkles') retouch.setSkinRetouchPct(nextVal ? 72 : 0);
        if (id === 'brighten_undereye') retouch.setUnderEyePct(nextVal ? 68 : 0);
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
    retouch.reset();
    setZoom(1.06);
    setPanX(0);
    setPanY(0);
  };

  const removeSelfie = () => {
    setUploadedSelfie(null);
    setHeadshotHistory([]);
    setActiveHistoryIdx(-1);
    retouch.reset();
  };

  const liveIntentPreview = useMemo(() => {
    const microText = MICRO_RETOUCHES.filter((m) => activeMicroIds[m.id])
      .map((m) => m.fragment)
      .join(', ');
    return parseSemanticStudioIntent(microText, extraNote);
  }, [activeMicroIds, extraNote]);

  const buildFinalHeadshotPrompt = (overridePriorityNote?: string): string => {
    const noteText = overridePriorityNote !== undefined ? overridePriorityNote : extraNote;
    const microText = MICRO_RETOUCHES.filter((m) => activeMicroIds[m.id])
      .map((m) => m.fragment)
      .join(', ');
    const intent = parseSemanticStudioIntent(microText, noteText);
    const rd = intent.retouchDirectives;
    const microParts = MICRO_RETOUCHES.filter((m) => activeMicroIds[m.id]).map((m) => m.fragment);

    if (!uploadedSelfie) {
      return [noteText.trim(), activePack.newPromptNo, ...microParts].filter(Boolean).join(', ');
    }

    const parts: string[] = [];
    if (noteText.trim()) {
      parts.push(noteText.trim());
    }
    parts.push(...microParts);

    if (!rd.keepOriginalClothes && !rd.customClothesNo && activePack.clothesEditNo) {
      parts.push(activePack.clothesEditNo);
    }
    if (!rd.keepOriginalBackground && !rd.customBackgroundNo && activePack.bgEditNo) {
      parts.push(activePack.bgEditNo);
    }

    return parts.filter(Boolean).join(', ') || 'gjør bildet optimalt for linkedin';
  };

  const runHeadshotGeneration = async (customPriorityNote?: string) => {
    onClearError?.();
    const effectiveNote = customPriorityNote !== undefined ? customPriorityNote : extraNote;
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
      retouch.reset();
    }
  };

  const handleOneClickOptimalLinkedIn = async () => {
    const magicPrompt = 'gjør bildet optimalt for linkedin';
    setExtraNote(magicPrompt);
    setSelectedPackId('custom_only');
    await runHeadshotGeneration(magicPrompt);
  };

  const handleGenerateBanner = async (preset: (typeof BANNER_PRESETS)[number]) => {
    setGeneratingBanner(true);
    onClearError?.();
    try {
      const created = await onGeneratePortrait({
        prompt: preset.promptNo,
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

  const resetCrop = () => {
    setZoom(1.08);
    setPanX(0);
    setPanY(0);
  };

  return {
    layoutMode,
    setLayoutMode,
    keyGuideOpen,
    setKeyGuideOpen,
    uploadedSelfie,
    removeSelfie,
    handleUploadSelfie,
    headshotHistory,
    activeHistoryIdx,
    setActiveHistoryIdx,
    editSourceMode,
    setEditSourceMode,
    holdingBefore,
    setHoldingBefore,
    fullPreviewOpen,
    setFullPreviewOpen,
    selectedPackId,
    setSelectedPackId,
    activeMicroIds,
    toggleMicro,
    extraNote,
    setExtraNote,
    zoom,
    setZoom,
    panX,
    setPanX,
    panY,
    setPanY,
    resetCrop,
    showEyeGuide,
    setShowEyeGuide,
    previewName,
    setPreviewName,
    previewHeadline,
    setPreviewHeadline,
    generatingBanner,
    fileRef,
    generatedHeadshot,
    hasPaidKey,
    hasAnyUserKey,
    originalReferenceUrl,
    needsUpload,
    retouch,
    workingPortraitUrl,
    displayAvatarUrl,
    effectiveBannerImage,
    liveIntentPreview,
    runHeadshotGeneration,
    handleOneClickOptimalLinkedIn,
    handleGenerateBanner,
  };
}

export type LinkedInStudioState = ReturnType<typeof useLinkedInStudio>;
