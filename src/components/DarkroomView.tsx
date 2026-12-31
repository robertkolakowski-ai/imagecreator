import React, { useEffect, useRef, useState } from 'react';
import {
  Brush,
  Check,
  Download,
  Eraser,
  Eye,
  Images,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Save,
  Scissors,
  Sliders,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { EditConversation } from './EditConversation';
import { ImageChooser } from './ImageChooser';
import { CancelButton, ErrorNotice } from './JobStatus';
import { CANCELLED_PAID, errorText, mayCost } from '../services/errors';
import type { ImageModelChoice } from './ImageModelStep';
import { withPrice } from './ImageModelPicker';
import { StepHeading } from './ModelDropdown';
import { MoreOptions } from './MoreOptions';
import type { EditStep } from '../services/followUp';
import { useDraft } from '../services/drafts';
import { saveMedia } from '../services/saveImage';
import {
  compositeSubjectOnBackdrop,
  removeBackgroundSmart,
  runFeatheredBrushInpaint,
  STUDIO_BACKDROPS,
  StudioBackdropId,
} from '../services/editEngine';
import { renderDarkroomImageToDataUrl } from '../services/imageEngine';
import { analyzeImageWithDirector } from '../services/photoCritic';
import {
  DarkroomAdjustments,
  DEFAULT_DARKROOM,
  LUT_PRESETS,
  ProviderApiKeys,
  StudioImageItem,
} from '../types/studio';

export type DarkroomToolTab = 'words' | 'grade' | 'inpaint' | 'cutout';

interface DarkroomViewProps {
  userId: string | null;
  item: StudioImageItem;
  items: StudioImageItem[];
  /** Viser bildevelgeren i stedet for verktøyene. */
  picking: boolean;
  onPickingChange: (picking: boolean) => void;
  onSelectItem: (item: StudioImageItem) => void;
  onAddPhoto: (file: File) => Promise<void>;
  onEditWithWords: (item: StudioImageItem, prompt: string) => Promise<StudioImageItem | null>;
  /** Endringene som alt er gjort i dette bildet, eldste først. */
  editSteps: EditStep[];
  /** Steget «Velg modell», felles for «Beskriv» og «Mal over». */
  modelStep: React.ReactNode;
  modelChoice: ImageModelChoice;
  /** Prisen for å klippe ut motivet. */
  cutoutPrice: string;
  /** Beskjeden om bildet ble som bestilt. */
  resultCheck?: React.ReactNode;
  versionStrip?: React.ReactNode;
  isGenerating: boolean;
  progressMessage?: string;
  onCancel: () => void;
  generationError?: string | null;
  onClearError: () => void;
  onOpenInStudio: (item: StudioImageItem) => void;
  apiKeys: ProviderApiKeys;
  initialTool?: DarkroomToolTab;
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

const WORD_SUGGESTIONS = [
  'Bytt bakgrunnen til en rolig, lys bakgrunn',
  'Fjern folk i bakgrunnen',
  'Gjør lyset varmere, som om kvelden',
  'Gjør himmelen blå',
  'Gjør bildet om til en akvarell',
];

/** Gjelder endringen like over, og står derfor først når det finnes en. */
const FOLLOW_UP_SUGGESTIONS = ['Litt mindre', 'Litt mer'];

const INPAINT_SUGGESTIONS = [
  'Fjern dette objektet helt naturlig og fyll inn bakgrunnen sømløst',
  'Bytt klær i det malte området til en mørk marineblå dressjakke',
  'Fjern lysrefleks i brilleglassene',
  'Legg til stilrene solbriller',
  'Gjør bakgrunnen her mer rolig og uskarp',
];

interface Slider {
  key: 'exposure' | 'contrast' | 'saturation' | 'warmth' | 'sharpness' | 'vignette' | 'grain';
  label: string;
  min: number;
  max: number;
}

const MAIN_SLIDERS: Slider[] = [
  { key: 'exposure', label: 'Lysere eller mørkere', min: -40, max: 40 },
  { key: 'warmth', label: 'Kaldere eller varmere farger', min: -40, max: 40 },
];

const MORE_SLIDERS: Slider[] = [
  { key: 'contrast', label: 'Kontrast', min: -40, max: 50 },
  { key: 'saturation', label: 'Sterkere eller svakere farger', min: -60, max: 60 },
  { key: 'sharpness', label: 'Skarphet', min: 0, max: 100 },
  { key: 'vignette', label: 'Mørkere hjørner', min: 0, max: 80 },
  { key: 'grain', label: 'Korn, som på gammel film', min: 0, max: 70 },
];

export const DarkroomView: React.FC<DarkroomViewProps> = ({
  userId,
  item,
  items,
  picking,
  onPickingChange,
  onSelectItem,
  onAddPhoto,
  onEditWithWords,
  editSteps,
  modelStep,
  modelChoice,
  cutoutPrice,
  resultCheck,
  versionStrip,
  isGenerating,
  progressMessage,
  onCancel,
  generationError,
  onClearError,
  onOpenInStudio,
  apiKeys,
  initialTool = 'words',
  onSaveEditedCopy,
  onRecordCostNok,
}) => {
  const [toolTab, setToolTab] = useState<DarkroomToolTab>(initialTool);
  const [adj, setAdj] = useState<DarkroomAdjustments>(
    item.darkroom || {
      ...DEFAULT_DARKROOM,
      lutId: item.graphTrace.recommendedLut || 'neutral',
    }
  );
  const [wordsPrompt, setWordsPrompt] = useState('');
  const [exportFormat, setExportFormat] = useState<
    'image/png' | 'image/jpeg' | 'image/webp'
  >('image/png');
  const [holdingOriginal, setHoldingOriginal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [autoCalibrating, setAutoCalibrating] = useState(false);

  // --- PENSEL / INPAINT TILSTAND ---
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [isPainting, setIsPainting] = useState(false);
  const [brushSize, setBrushSize] = useState(44);
  const [eraserMode, setEraserMode] = useState(false);
  const [hasMaskStrokes, setHasMaskStrokes] = useState(false);
  const [inpaintPromptNo, setInpaintPromptNo] = useState('');
  const [inpaintRunning, setInpaintRunning] = useState(false);
  const [inpaintStatus, setInpaintStatus] = useState('');
  const [toolError, setToolError] = useState<{ message: string; retry?: () => void } | null>(null);
  // Lagret tekst hentes bare fram for bildet den ble skrevet for.
  const [savedTexts, setSavedTexts] = useState<{ itemId?: string; words?: string; inpaint?: string }>({});
  useDraft('endre', userId, wordsPrompt || inpaintPromptNo ? { itemId: item.id, words: wordsPrompt, inpaint: inpaintPromptNo } : savedTexts, setSavedTexts);
  useEffect(() => {
    if (savedTexts.itemId !== item.id) return;
    setWordsPrompt((now) => now || savedTexts.words || '');
    setInpaintPromptNo((now) => now || savedTexts.inpaint || '');
    setSavedTexts({});
  }, [savedTexts, item.id]);
  const inpaintAbortRef = useRef<AbortController | null>(null);

  // --- BAKGRUNNSFJERNER TILSTAND ---
  const [cutoutRawPng, setCutoutRawPng] = useState<string | null>(null);
  const [cutoutPreviewUrl, setCutoutPreviewUrl] = useState<string | null>(null);
  const [backdropId, setBackdropId] = useState<StudioBackdropId>('transparent');
  const [cutoutRunning, setCutoutRunning] = useState(false);
  const [cutoutProvider, setCutoutProvider] = useState('');

  useEffect(() => {
    setToolTab(initialTool);
  }, [initialTool]);

  useEffect(() => {
    setAdj(
      item.darkroom || {
        ...DEFAULT_DARKROOM,
        lutId: item.graphTrace.recommendedLut || 'neutral',
      }
    );
    setCutoutRawPng(null);
    setCutoutPreviewUrl(null);
    setToolError(null);
    clearMaskCanvas();
  }, [item.id]);

  // Synkroniser maske-canvas med bildets piksler
  const syncMaskCanvasSize = () => {
    const c = maskCanvasRef.current;
    const img = imgRef.current;
    if (!c || !img || !img.naturalWidth) return;
    if (c.width !== img.naturalWidth || c.height !== img.naturalHeight) {
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
    }
  };

  const clearMaskCanvas = () => {
    const c = maskCanvasRef.current;
    if (c) {
      const ctx = c.getContext('2d');
      ctx?.clearRect(0, 0, c.width, c.height);
    }
    setHasMaskStrokes(false);
  };

  const paintAtClientCoords = (clientX: number, clientY: number) => {
    const c = maskCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const scaleX = c.width / rect.width;
    const scaleY = c.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    const radius = (brushSize / 2) * scaleX;

    const ctx = c.getContext('2d');
    if (!ctx) return;

    ctx.save();
    if (eraserMode) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(139, 92, 246, 0.72)';
    }
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    setHasMaskStrokes(true);
  };

  const handleRunBrushInpaint = async () => {
    if (!maskCanvasRef.current || inpaintRunning || modelChoice.blocked) return;
    if (!inpaintPromptNo.trim()) {
      setToolError({ message: 'Skriv hva du vil endre i det malte området først.' });
      return;
    }
    setToolError(null);
    const abort = new AbortController();
    inpaintAbortRef.current = abort;
    setInpaintRunning(true);
    try {
      const res = await runFeatheredBrushInpaint(
        item.imageUrl,
        maskCanvasRef.current,
        inpaintPromptNo,
        item.genre,
        modelChoice,
        apiKeys,
        (msg) => setInpaintStatus(msg),
        abort.signal
      );
      if (res.costNok > 0) onRecordCostNok?.(res.costNok);

      onSaveEditedCopy(
        item,
        res.compositedDataUrl,
        res.width,
        res.height,
        DEFAULT_DARKROOM,
        'Endret'
      );
      clearMaskCanvas();
      setInpaintPromptNo('');
      setSavedNotice('Endringen er lagret som en ny versjon.');
      setTimeout(() => setSavedNotice(null), 3000);
    } catch (err) {
      if (!abort.signal.aborted) setToolError({ message: errorText(err), retry: () => void handleRunBrushInpaint() });
      else if (mayCost(modelChoice)) setToolError({ message: CANCELLED_PAID });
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
      const composited = await compositeSubjectOnBackdrop(
        res.transparentPngDataUrl,
        backdropId
      );
      setCutoutPreviewUrl(composited);
    } catch (err) {
      setToolError({
        message: errorText(err, 'Bakgrunnen ble ikke fjernet. Tjenesten er opptatt. Prøv igjen om litt.'),
        retry: () => void handleRunCutout(),
      });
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
        DEFAULT_DARKROOM,
        backdropId === 'transparent' ? 'Utklippet PNG' : 'Ny Bakgrunn'
      );
      setSavedNotice('Lagret i Bilder.');
      setTimeout(() => setSavedNotice(null), 2600);
    };
    img.src = cutoutPreviewUrl;
  };

  const handleAutoCalibrateGrade = async () => {
    setAutoCalibrating(true);
    try {
      const report = await analyzeImageWithDirector(item, apiKeys);
      setAdj(report.recommendedDarkroom);
      setSavedNotice(`Lys og farger er justert.`);
      setTimeout(() => setSavedNotice(null), 3200);
    } finally {
      setAutoCalibrating(false);
    }
  };

  const activeLut =
    LUT_PRESETS.find((l) => l.id === adj.lutId) ?? LUT_PRESETS[0];

  const brightness = 1 + adj.exposure / 100;
  const contrast = 1 + adj.contrast / 100 + adj.sharpness / 350;
  const saturate = Math.max(0, 1 + adj.saturation / 100);
  const sepia = adj.warmth > 0 ? adj.warmth / 180 : 0;
  const hueRotate = adj.warmth < 0 ? adj.warmth * 0.35 : 0;

  const liveCssFilter =
    holdingOriginal || toolTab !== 'grade'
      ? 'none'
      : [
          activeLut.cssFilter !== 'none' ? activeLut.cssFilter : '',
          `brightness(${brightness.toFixed(3)})`,
          `contrast(${contrast.toFixed(3)})`,
          `saturate(${saturate.toFixed(3)})`,
          sepia > 0 ? `sepia(${sepia.toFixed(3)})` : '',
          hueRotate !== 0 ? `hue-rotate(${hueRotate.toFixed(1)}deg)` : '',
        ]
          .filter(Boolean)
          .join(' ');

  const handleReset = () => {
    setAdj({ ...DEFAULT_DARKROOM });
  };

  const handleExportDownload = async () => {
    setIsExporting(true);
    try {
      const rendered = await renderDarkroomImageToDataUrl(
        item.imageUrl,
        adj,
        exportFormat
      );
      const ext =
        exportFormat === 'image/png'
          ? 'png'
          : exportFormat === 'image/webp'
            ? 'webp'
            : 'jpg';
      await saveMedia(
        rendered.dataUrl,
        `imagecreator-studio-${item.seed}-${rendered.width}x${rendered.height}.${ext}`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveCopyToStudio = async () => {
    setIsExporting(true);
    try {
      const rendered = await renderDarkroomImageToDataUrl(
        item.imageUrl,
        adj,
        'image/jpeg'
      );
      onSaveEditedCopy(
        item,
        rendered.dataUrl,
        rendered.width,
        rendered.height,
        adj
      );
      setSavedNotice('Lagret i Bilder.');
      setTimeout(() => setSavedNotice(null), 2400);
    } finally {
      setIsExporting(false);
    }
  };

  const handleEditWithWords = async () => {
    if (!wordsPrompt.trim() || isGenerating || modelChoice.blocked) return;
    // På mobilen ligger bildet over skjemaet. Der vises framdriften og svaret.
    frameRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const created = await onEditWithWords(item, wordsPrompt.trim());
    if (created) {
      setWordsPrompt('');
      setSavedNotice('Endringen er lagret som en ny versjon.');
      setTimeout(() => setSavedNotice(null), 3000);
    }
  };

  const renderSlider = ({ key, label, min, max }: Slider) => (
    <label key={key} className="block space-y-1 text-sm text-zinc-300">
      <span className="flex justify-between">
        {label}
        <span className="text-zinc-400">{adj[key] > 0 ? `+${adj[key]}` : adj[key]}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={adj[key]}
        onChange={(e) => setAdj((p) => ({ ...p, [key]: Number(e.target.value) }))}
        className="w-full studio-slider"
      />
    </label>
  );

  const estOutW = Math.min(3840, item.width * adj.upscaleFactor);
  const estOutH = Math.min(3840, item.height * adj.upscaleFactor);

  if (picking) {
    return (
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6 lg:py-10">
        <h2 className="text-2xl font-semibold tracking-tight text-white">Hvilket bilde vil du endre?</h2>
        <ImageChooser
          items={items}
          onSelect={(picked) => {
            onSelectItem(picked);
            onPickingChange(false);
          }}
          onUpload={async (file) => {
            await onAddPhoto(file);
            onPickingChange(false);
          }}
        />
      </main>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_395px] lg:min-h-[calc(100vh-var(--top-nav))]">
      {/* Venstre/Senter: Mørkerom, Pensel-Lerret eller Utklipps-Forhåndsvisning */}
      <div className="studio-dot-grid p-4 lg:p-8 flex flex-col justify-between items-center">
        {/* Verktøy-faner øverst */}
        <div className="w-full max-w-4xl flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="max-lg:w-full grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#0D101A] border border-white/10">
            {[
              { id: 'words' as DarkroomToolTab, label: 'Beskriv', icon: MessageSquareText },
              { id: 'inpaint' as DarkroomToolTab, label: 'Mal over', icon: Brush },
              { id: 'cutout' as DarkroomToolTab, label: 'Bakgrunn', icon: Scissors },
              { id: 'grade' as DarkroomToolTab, label: 'Lys og 4K', icon: Sliders },
            ].map((tb) => {
              const Icon = tb.icon;
              const active = toolTab === tb.id;
              return (
                <button
                  key={tb.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setToolTab(tb.id)}
                  className={`px-1.5 lg:px-3 py-1.5 rounded-lg text-xs font-medium flex flex-col lg:flex-row items-center justify-center gap-1 lg:gap-1.5 transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tb.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onPickingChange(true)}
            className="px-3 py-1.5 rounded-lg bg-[#10131D] border border-white/10 text-xs text-zinc-300 hover:text-white flex items-center gap-1.5"
          >
            <Images aria-hidden className="w-3.5 h-3.5 text-indigo-400" />
            <span>Bytt bilde</span>
          </button>

          {toolTab === 'grade' && (
            <div className="flex items-center gap-2">
              <button
                onMouseDown={() => setHoldingOriginal(true)}
                onMouseUp={() => setHoldingOriginal(false)}
                onMouseLeave={() => setHoldingOriginal(false)}
                onTouchStart={() => setHoldingOriginal(true)}
                onTouchEnd={() => setHoldingOriginal(false)}
                className="px-3 py-1.5 rounded-lg bg-[#10131D] border border-white/10 text-xs text-zinc-300 hover:text-white flex items-center gap-1.5 select-none"
              >
                <Eye className="w-3.5 h-3.5 text-indigo-400" />
                <span>Hold for å se originalen</span>
              </button>
              <button
                onClick={handleReset}
                className="px-3 py-1.5 rounded-lg bg-[#10131D] border border-white/10 text-xs text-zinc-400 hover:text-white flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Nullstill</span>
              </button>
            </div>
          )}
        </div>

        {savedNotice && (
          <div className="mb-3 px-4 py-2 rounded-xl bg-emerald-950/85 border border-emerald-400/40 text-xs text-emerald-200 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{savedNotice}</span>
          </div>
        )}

        {(toolError || (generationError && toolTab === 'words')) && (
          <div className="mb-3 w-full max-w-4xl">
            {toolError ? (
              <ErrorNotice message={toolError.message} onRetry={toolError.retry} onClose={() => setToolError(null)} />
            ) : (
              <ErrorNotice
                title="Bildet ble ikke endret"
                message={generationError!}
                onRetry={wordsPrompt.trim() ? () => void handleEditWithWords() : undefined}
                onClose={onClearError}
              />
            )}
          </div>
        )}

        {toolTab === 'words' && <div className="mb-3 w-full max-w-4xl empty:hidden">{resultCheck}</div>}

        {/* Hovedramme */}
        <div
          ref={frameRef}
          className="scroll-mt-20 scroll-mb-24 relative rounded-2xl overflow-hidden border border-white/10 shadow-[0_28px_70px_-15px_rgba(0,0,0,0.9)] max-w-4xl select-none"
          style={{
            background:
              toolTab === 'cutout' && cutoutPreviewUrl && backdropId === 'transparent'
                ? 'repeating-conic-gradient(#1f2433 0% 25%, #10131d 0% 50%) 50% / 20px 20px'
                : '#07080C',
          }}
        >
          <img
            ref={imgRef}
            onLoad={syncMaskCanvasSize}
            src={
              toolTab === 'cutout' && cutoutPreviewUrl
                ? cutoutPreviewUrl
                : item.imageUrl
            }
            alt={item.title}
            style={{ filter: liveCssFilter }}
            className="max-h-[64vh] w-auto object-contain block transition-all duration-75"
            draggable={false}
          />

          {/* Interaktivt Pensel-lerret oppå bildet i Inpaint-modus */}
          {toolTab === 'inpaint' && (
            <canvas
              ref={maskCanvasRef}
              onMouseDown={(e) => {
                syncMaskCanvasSize();
                setIsPainting(true);
                paintAtClientCoords(e.clientX, e.clientY);
              }}
              onMouseMove={(e) => {
                if (isPainting) paintAtClientCoords(e.clientX, e.clientY);
              }}
              onMouseUp={() => setIsPainting(false)}
              onMouseLeave={() => setIsPainting(false)}
              onTouchStart={(e) => {
                syncMaskCanvasSize();
                setIsPainting(true);
                const t = e.touches[0];
                if (t) paintAtClientCoords(t.clientX, t.clientY);
              }}
              onTouchMove={(e) => {
                if (!isPainting) return;
                const t = e.touches[0];
                if (t) paintAtClientCoords(t.clientX, t.clientY);
              }}
              onTouchEnd={() => setIsPainting(false)}
              className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
            />
          )}

          {/* Lasteskjerm ved AI Inpaint eller Bakgrunnsfjerning */}
          {(inpaintRunning || cutoutRunning || isGenerating) && (
            <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mb-3" />
              <p className="text-sm font-medium text-white">
                {isGenerating
                  ? progressMessage || 'Endrer bildet…'
                  : inpaintRunning
                  ? inpaintStatus || 'Redigerer det malte området...'
                  : 'Klipper ut motivet…'}
              </p>
              {(isGenerating || inpaintRunning) && (
                <CancelButton onClick={isGenerating ? onCancel : () => inpaintAbortRef.current?.abort()} />
              )}
            </div>
          )}

          {toolTab === 'grade' &&
            !holdingOriginal &&
            activeLut.tintOverlay !== 'transparent' && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ backgroundColor: activeLut.tintOverlay }}
              />
            )}

          {toolTab === 'grade' && !holdingOriginal && adj.vignette > 0 && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(circle, rgba(0,0,0,0) 35%, rgba(0,0,0,${(
                  adj.vignette / 115
                ).toFixed(2)}) 100%)`,
              }}
            />
          )}

          {toolTab === 'grade' && !holdingOriginal && adj.overlayText.trim() && (
            <div
              className={`absolute inset-0 p-6 pointer-events-none flex ${
                adj.overlayPosition === 'center'
                  ? 'items-center justify-center text-center'
                  : adj.overlayPosition === 'bottom-center'
                    ? 'items-end justify-center text-center'
                    : 'items-end justify-start text-left'
              }`}
            >
              <span className="text-white font-bold text-xl lg:text-2xl tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]">
                {adj.overlayText}
              </span>
            </div>
          )}
        </div>

        <div className="mt-4 w-full max-w-4xl empty:hidden">{versionStrip}</div>

        {/* Bunn-info */}
        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-zinc-400 font-mono">
          <span>Original: {item.width}×{item.height}px</span>
          <span>·</span>
          <span className="text-indigo-300">
            {toolTab === 'words'
              ? 'Originalen beholdes'
              : toolTab === 'inpaint'
              ? 'Bare det du maler over, blir endret'
              : toolTab === 'cutout'
                ? cutoutProvider || 'Motivet klippes ut, originalen beholdes'
                : `Lagres som ${estOutW}×${estOutH}px`}
          </span>
        </div>
      </div>

      {/* HØYRE SIDEFELT – skifter etter aktivt verktøy */}
      <aside className="border-t lg:border-t-0 lg:border-l border-white/[0.07] bg-[#0B0D14] p-4 lg:p-5 space-y-5 lg:overflow-y-auto lg:max-h-[calc(100vh-var(--top-nav))]">
        {toolTab === 'words' && (
          <div className="space-y-4">
            <EditConversation key={item.rootId ?? item.id} steps={editSteps} />
            <label className="block space-y-2">
              <span className="block text-base font-semibold text-white">
                <StepHeading step={1}>Hva vil du endre?</StepHeading>
              </span>
              <textarea
                rows={3}
                value={wordsPrompt}
                onChange={(e) => setWordsPrompt(e.target.value)}
                placeholder={editSteps.length > 0 ? 'For eksempel: litt mindre' : 'For eksempel: fjern bilen til venstre'}
                className="w-full bg-[#111420] border border-white/10 rounded-xl p-3 text-sm text-zinc-100 placeholder:text-zinc-400 resize-none"
              />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[...(editSteps.length > 0 ? FOLLOW_UP_SUGGESTIONS : []), ...WORD_SUGGESTIONS].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setWordsPrompt(s)}
                  className="rounded-lg bg-[#1C2030] px-3 py-1.5 text-left text-xs text-zinc-200 hover:bg-[#262B3F]"
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-white">
                <StepHeading step={2}>Velg modell</StepHeading>
              </h3>
              {modelStep}
            </div>
            <button
              type="button"
              onClick={() => void handleEditWithWords()}
              disabled={isGenerating || !wordsPrompt.trim() || modelChoice.blocked}
              className="w-full min-h-12 rounded-xl bg-indigo-600 px-4 py-3 text-base font-semibold text-white hover:bg-indigo-500 disabled:opacity-45"
            >
              {isGenerating ? 'Endrer bildet…' : withPrice('Endre bildet', modelChoice.priceText)}
            </button>
            <button
              type="button"
              onClick={() => void saveMedia(item.imageUrl, `imagecreator-${item.seed}.jpg`)}
              className="w-full min-h-11 rounded-xl bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/15"
            >
              Lagre bildet
            </button>
            <button type="button" onClick={() => onOpenInStudio(item)} className="w-full text-sm text-zinc-300 underline underline-offset-4 hover:text-white">
              Velg stil og format selv
            </button>
          </div>
        )}

        {/* === MODUS 2: PENSEL-REDIGERING (INPAINTING) === */}
        {toolTab === 'inpaint' && (
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-white">
                <StepHeading step={1}>Mal over det du vil endre</StepHeading>
              </h3>
              <p className="text-xs text-zinc-400">Resten av bildet blir som det er.</p>
            </div>

            {/* Penselstørrelse & Viskelær */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-300 font-medium">Penselstørrelse</span>
                <span className="font-mono text-zinc-400">{brushSize} px</span>
              </div>
              <input
                type="range"
                min={14}
                max={120}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-full studio-slider"
              />

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => setEraserMode((v) => !v)}
                  className={`py-2 px-3 rounded-xl text-xs border flex items-center justify-center gap-1.5 transition ${
                    eraserMode
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-[#111420] border-white/10 text-zinc-300'
                  }`}
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>{eraserMode ? 'Viskelær PÅ' : 'Viskelær'}</span>
                </button>
                <button
                  onClick={clearMaskCanvas}
                  className="py-2 px-3 rounded-xl bg-[#111420] hover:bg-white/10 border border-white/10 text-xs text-zinc-300 flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Tøm pensel</span>
                </button>
              </div>
            </div>

            {/* Hva skal endres */}
            <div className="space-y-2 pt-2 border-t border-white/[0.06]">
              <label htmlFor="inpaint-prompt" className="block text-base font-semibold text-white">
                <StepHeading step={2}>Hva skal skje der?</StepHeading>
              </label>
              <textarea
                id="inpaint-prompt"
                rows={3}
                value={inpaintPromptNo}
                onChange={(e) => setInpaintPromptNo(e.target.value)}
                placeholder="F.eks. «Fjern dette objektet naturlig» eller «Bytt skjorten til en mørk dressjakke»..."
                className="w-full bg-[#111420] border border-white/10 rounded-xl p-2.5 text-xs text-zinc-100 placeholder:text-zinc-400 resize-none"
              />

              <div className="space-y-1">
                <span className="text-2xs text-zinc-400 block">
                  Hurtigvalg:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {INPAINT_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => setInpaintPromptNo(s)}
                      className="text-2xs px-2 py-1 rounded-lg bg-[#111420] hover:bg-indigo-500/20 border border-white/[0.07] text-zinc-300 text-left"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-base font-semibold text-white">
                <StepHeading step={3}>Velg modell</StepHeading>
              </h3>
              {modelStep}
            </div>

            <button
              onClick={handleRunBrushInpaint}
              disabled={inpaintRunning || !hasMaskStrokes || modelChoice.blocked}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-45 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg"
            >
              {inpaintRunning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Endrer bildet…</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{withPrice('Endre bildet', modelChoice.priceText)}</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* === MODUS 3: 1-KLIKKS BAKGRUNNSFJERNER === */}
        {toolTab === 'cutout' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-400/30 space-y-1.5">
              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Scissors className="w-4 h-4 text-indigo-400" />
                <span>Fjern eller bytt bakgrunn</span>
              </div>
              <p className="text-2xs text-zinc-300 leading-relaxed">
                Motivet klippes ut, og du kan velge en ny bakgrunn etterpå.
              </p>
            </div>

            <button
              onClick={handleRunCutout}
              disabled={cutoutRunning}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg"
            >
              {cutoutRunning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Klipper ut motiv...</span>
                </>
              ) : (
                <>
                  <Scissors className="w-4 h-4" />
                  <span>
                    {withPrice(cutoutRawPng ? 'Klipp ut på nytt' : 'Fjern bakgrunnen', cutoutPrice)}
                  </span>
                </>
              )}
            </button>

            {cutoutRawPng && (
              <div className="space-y-3 pt-2 border-t border-white/[0.07]">
                <span className="text-xs font-semibold text-zinc-200 block">
                  Velg ny bakgrunn:
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {STUDIO_BACKDROPS.map((bg) => (
                    <button
                      key={bg.id}
                      onClick={() => handleSelectBackdrop(bg.id)}
                      className={`p-2 rounded-xl border flex items-center gap-3 text-left transition ${
                        backdropId === bg.id
                          ? 'bg-indigo-500/20 border-indigo-400 text-white'
                          : 'bg-[#111420] border-white/10 text-zinc-300'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-lg border border-white/20 shrink-0"
                        style={{ background: bg.previewCss }}
                      />
                      <span className="text-xs font-medium">{bg.label}</span>
                    </button>
                  ))}
                </div>

                <div className="space-y-2 pt-2">
                  <a
                    href={cutoutPreviewUrl || cutoutRawPng}
                    download={`utklippet-${item.seed}.png`}
                    onClick={(e) => {
                      e.preventDefault();
                      void saveMedia(e.currentTarget.href, `utklippet-${item.seed}.png`);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Lagre bildet</span>
                  </a>

                  <button
                    onClick={handleSaveCutoutToStudio}
                    className="w-full py-2 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs text-zinc-200 flex items-center justify-center gap-2"
                  >
                    <Save className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Legg i Bilder</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* === MODUS 1: FARGEGRADING & 4K EKSPORT === */}
        {toolTab === 'grade' && (
          <>
            {/* 1-Klikks AI Auto-Kalibrering */}
            <button
              onClick={handleAutoCalibrateGrade}
              disabled={autoCalibrating}
              className="w-full py-2.5 px-3.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/35 text-indigo-100 text-xs font-semibold flex items-center justify-center gap-2 transition"
            >
              {autoCalibrating ? (
                <Loader2 className="w-4 h-4 animate-spin text-indigo-300" />
              ) : (
                <Wand2 className="w-4 h-4 text-indigo-300" />
              )}
              <span>Juster automatisk</span>
            </button>

            {/* Fargestil */}
            <div>
              <h3 className="mb-2 text-sm font-semibold text-white">Fargestil</h3>
              <div className="grid grid-cols-2 gap-1.5">
                {LUT_PRESETS.map((lut) => {
                  const active = adj.lutId === lut.id;
                  return (
                    <button
                      key={lut.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setAdj((p) => ({ ...p, lutId: lut.id }))}
                      className={`p-2 rounded-xl border text-left transition-all ${
                        active
                          ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                          : 'bg-[#10131D] border-white/[0.06] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div className="text-xs font-medium">{lut.label}</div>
                      <div className="text-2xs text-zinc-400">{lut.subtitle}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-white/[0.06]">
              {MAIN_SLIDERS.map(renderSlider)}
            </div>

            <div className="space-y-2 pt-2 border-t border-white/[0.06]">
              <h3 className="text-sm font-semibold text-white">Størrelse</h3>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { factor: 1 as const, label: 'Som nå' },
                  { factor: 2 as const, label: 'Dobbelt' },
                  { factor: 4 as const, label: '4K, til utskrift' },
                ].map((opt) => (
                  <button
                    key={opt.factor}
                    type="button"
                    aria-pressed={adj.upscaleFactor === opt.factor}
                    onClick={() =>
                      setAdj((p) => ({ ...p, upscaleFactor: opt.factor }))
                    }
                    className={`py-2 px-2 rounded-lg text-xs font-medium border transition-all ${
                      adj.upscaleFactor === opt.factor
                        ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                        : 'bg-[#10131D] border-white/[0.06] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <MoreOptions title="Flere valg" hint="Skarphet, korn, tekst, filtype">
              <div className="space-y-3">{MORE_SLIDERS.map(renderSlider)}</div>

              <label className="block space-y-2 pt-2 border-t border-white/[0.06]">
                <span className="block text-sm font-semibold text-white">Tekst på bildet</span>
                <input
                  type="text"
                  value={adj.overlayText}
                  onChange={(e) => setAdj((p) => ({ ...p, overlayText: e.target.value }))}
                  placeholder="For eksempel: Gratulerer med dagen"
                  className="w-full bg-[#10131D] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-indigo-500/60"
                />
              </label>

              <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                <h3 className="text-sm font-semibold text-white">Filtype</h3>
                <p className="text-xs text-zinc-400">JPG er minst og passer til deling. PNG beholder alle detaljer.</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { mime: 'image/png' as const, label: 'PNG' },
                    { mime: 'image/jpeg' as const, label: 'JPG' },
                    { mime: 'image/webp' as const, label: 'WebP' },
                  ].map((f) => (
                    <button
                      key={f.mime}
                      type="button"
                      aria-pressed={exportFormat === f.mime}
                      onClick={() => setExportFormat(f.mime)}
                      className={`py-1.5 px-2 rounded-lg text-2xs border transition-all ${
                        exportFormat === f.mime
                          ? 'bg-white/10 border-white/30 text-white'
                          : 'bg-[#10131D] border-white/[0.06] text-zinc-400'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </MoreOptions>

            {/* Eksport-knapper */}
            <div className="space-y-2 pt-2">
              <button
                onClick={handleExportDownload}
                disabled={isExporting}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition-all"
              >
                {isExporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>
                  Lagre bildet ({estOutW}×{estOutH})
                </span>
              </button>

              <button
                onClick={handleSaveCopyToStudio}
                disabled={isExporting}
                className="w-full py-2.5 px-4 rounded-xl bg-[#121623] hover:bg-[#181D2E] border border-white/10 text-xs font-medium text-zinc-200 flex items-center justify-center gap-2 transition-all"
              >
                <Save className="w-3.5 h-3.5 text-indigo-400" />
                <span>Legg i Bilder</span>
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
};
