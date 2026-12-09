import { useEffect, useState } from 'react';
import {
  compositeSubjectOnBackdrop,
  removeBackgroundSmart,
  runFeatheredBrushInpaint,
  StudioBackdropId,
} from '../../services/editEngine';
import { renderDarkroomImageToDataUrl } from '../../services/imageEngine';
import { analyzeImageWithDirector } from '../../services/photoCritic';
import { DarkroomAdjustments, ProviderApiKeys, StudioImageItem } from '../../types/studio';
import { CLEAN_DARKROOM, ExportFormat } from './constants';
import type { BrushMask } from './useBrushMask';

interface Params {
  item: StudioImageItem;
  apiKeys: ProviderApiKeys;
  adj: DarkroomAdjustments;
  setAdj: React.Dispatch<React.SetStateAction<DarkroomAdjustments>>;
  exportFormat: ExportFormat;
  mask: BrushMask;
  onSaveEditedCopy: (
    baseItem: StudioImageItem,
    renderedDataUrl: string,
    width: number,
    height: number,
    adjustments: DarkroomAdjustments,
    customTitleSuffix?: string
  ) => void;
  onRecordCostNok?: (nok: number) => void;
}

/** Asynkrone verktøyhandlinger i Mørkerommet: pensel-inpaint, utklipp, auto-kalibrering og eksport. */
export function useDarkroomActions({
  item,
  apiKeys,
  adj,
  setAdj,
  exportFormat,
  mask,
  onSaveEditedCopy,
  onRecordCostNok,
}: Params) {
  const [isExporting, setIsExporting] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [autoCalibrating, setAutoCalibrating] = useState(false);
  const [toolError, setToolError] = useState<string | null>(null);

  const [inpaintPromptNo, setInpaintPromptNo] = useState('');
  const [inpaintRunning, setInpaintRunning] = useState(false);
  const [inpaintStatus, setInpaintStatus] = useState('');

  const [cutoutRawPng, setCutoutRawPng] = useState<string | null>(null);
  const [cutoutPreviewUrl, setCutoutPreviewUrl] = useState<string | null>(null);
  const [backdropId, setBackdropId] = useState<StudioBackdropId>('transparent');
  const [cutoutRunning, setCutoutRunning] = useState(false);
  const [cutoutProvider, setCutoutProvider] = useState('');

  useEffect(() => {
    setAdj(item.darkroom || { ...CLEAN_DARKROOM });
    setCutoutRawPng(null);
    setCutoutPreviewUrl(null);
    setToolError(null);
    mask.clearMaskCanvas();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tilbakestilles bare når bildet byttes (item.id); resten er stabile eller bevisst utelatt
  }, [item.id]);

  const flashNotice = (msg: string, ms: number) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), ms);
  };

  const handleRunBrushInpaint = async () => {
    if (!mask.maskCanvasRef.current || inpaintRunning) return;
    if (!inpaintPromptNo.trim()) {
      setToolError('Skriv hva du vil endre i det malte området først.');
      return;
    }
    setToolError(null);
    setInpaintRunning(true);
    try {
      const res = await runFeatheredBrushInpaint(
        item.imageUrl,
        mask.maskCanvasRef.current,
        inpaintPromptNo,
        item.genre,
        apiKeys,
        (msg) => setInpaintStatus(msg)
      );
      if (res.costNok > 0) onRecordCostNok?.(res.costNok);

      onSaveEditedCopy(
        item,
        res.compositedDataUrl,
        res.width,
        res.height,
        CLEAN_DARKROOM,
        'Pensel-Redigert'
      );
      mask.clearMaskCanvas();
      setInpaintPromptNo('');
      flashNotice('Pensel-endring lagret som nytt bilde!', 3000);
    } catch (err) {
      setToolError(err instanceof Error ? err.message : 'Pensel-redigering feilet.');
    } finally {
      setInpaintRunning(false);
      setInpaintStatus('');
    }
  };

  const handleRunCutout = async () => {
    if (cutoutRunning) return;
    setCutoutRunning(true);
    setToolError(null);
    try {
      const res = await removeBackgroundSmart(item.imageUrl, apiKeys);
      setCutoutRawPng(res.transparentPngDataUrl);
      setCutoutProvider(res.providerUsed);
      if (res.costOre > 0) onRecordCostNok?.(res.costOre / 100);
      const composited = await compositeSubjectOnBackdrop(res.transparentPngDataUrl, backdropId);
      setCutoutPreviewUrl(composited);
    } catch (err) {
      setToolError(err instanceof Error ? err.message : 'Kunne ikke fjerne bakgrunn akkurat nå.');
    } finally {
      setCutoutRunning(false);
    }
  };

  const handleSelectBackdrop = async (nextId: StudioBackdropId) => {
    setBackdropId(nextId);
    if (cutoutRawPng) {
      const comp = await compositeSubjectOnBackdrop(cutoutRawPng, nextId);
      setCutoutPreviewUrl(comp);
    }
  };

  const handleSaveCutoutToStudio = () => {
    if (!cutoutPreviewUrl) return;
    const img = new Image();
    img.onload = () => {
      onSaveEditedCopy(
        item,
        cutoutPreviewUrl,
        img.naturalWidth,
        img.naturalHeight,
        CLEAN_DARKROOM,
        backdropId === 'transparent' ? 'Utklippet PNG' : 'Ny Bakgrunn'
      );
      flashNotice('Utklippet bilde lagret i Studio!', 2600);
    };
    img.src = cutoutPreviewUrl;
  };

  const handleAutoCalibrateGrade = async () => {
    setAutoCalibrating(true);
    try {
      const report = await analyzeImageWithDirector(item, apiKeys);
      setAdj(report.recommendedDarkroom);
      flashNotice(`Auto-kalibrert: ${report.darkroomSummaryNo}`, 3200);
    } finally {
      setAutoCalibrating(false);
    }
  };

  const handleExportDownload = async () => {
    setIsExporting(true);
    try {
      const rendered = await renderDarkroomImageToDataUrl(item.imageUrl, adj, exportFormat);
      const ext =
        exportFormat === 'image/png' ? 'png' : exportFormat === 'image/webp' ? 'webp' : 'jpg';
      const link = document.createElement('a');
      link.href = rendered.dataUrl;
      link.download = `imagecreator-studio-${item.seed}-${rendered.width}x${rendered.height}.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveCopyToStudio = async () => {
    setIsExporting(true);
    try {
      const rendered = await renderDarkroomImageToDataUrl(item.imageUrl, adj, 'image/jpeg');
      onSaveEditedCopy(item, rendered.dataUrl, rendered.width, rendered.height, adj);
      flashNotice('Master-kopi lagret i Studio!', 2400);
    } finally {
      setIsExporting(false);
    }
  };

  return {
    isExporting,
    savedNotice,
    autoCalibrating,
    toolError,
    inpaintPromptNo,
    setInpaintPromptNo,
    inpaintRunning,
    inpaintStatus,
    cutoutRawPng,
    cutoutPreviewUrl,
    backdropId,
    cutoutRunning,
    cutoutProvider,
    handleRunBrushInpaint,
    handleRunCutout,
    handleSelectBackdrop,
    handleSaveCutoutToStudio,
    handleAutoCalibrateGrade,
    handleExportDownload,
    handleSaveCopyToStudio,
  };
}

export type DarkroomActions = ReturnType<typeof useDarkroomActions>;
