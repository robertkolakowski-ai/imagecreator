import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  Loader2,
  RotateCcw,
  Save,
  Sparkles,
  Type,
} from 'lucide-react';
import { renderDarkroomImageToDataUrl } from '../services/imageEngine';
import {
  DarkroomAdjustments,
  DEFAULT_DARKROOM,
  LUT_PRESETS,
  StudioImageItem,
} from '../types/studio';

interface DarkroomViewProps {
  item: StudioImageItem;
  onSaveEditedCopy: (
    baseItem: StudioImageItem,
    renderedDataUrl: string,
    width: number,
    height: number,
    adjustments: DarkroomAdjustments
  ) => void;
}

export const DarkroomView: React.FC<DarkroomViewProps> = ({
  item,
  onSaveEditedCopy,
}) => {
  const [adj, setAdj] = useState<DarkroomAdjustments>(
    item.darkroom || {
      ...DEFAULT_DARKROOM,
      lutId: item.graphTrace.recommendedLut || 'neutral',
    }
  );
  const [exportFormat, setExportFormat] = useState<
    'image/png' | 'image/jpeg' | 'image/webp'
  >('image/png');
  const [holdingOriginal, setHoldingOriginal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setAdj(
      item.darkroom || {
        ...DEFAULT_DARKROOM,
        lutId: item.graphTrace.recommendedLut || 'neutral',
      }
    );
  }, [item.id]);

  const activeLut =
    LUT_PRESETS.find((l) => l.id === adj.lutId) ?? LUT_PRESETS[0];

  const brightness = 1 + adj.exposure / 100;
  const contrast = 1 + adj.contrast / 100 + adj.sharpness / 350;
  const saturate = Math.max(0, 1 + adj.saturation / 100);
  const sepia = adj.warmth > 0 ? adj.warmth / 180 : 0;
  const hueRotate = adj.warmth < 0 ? adj.warmth * 0.35 : 0;

  const liveCssFilter = holdingOriginal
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
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2200);
    } finally {
      setIsExporting(false);
    }
  };

  const estOutW = Math.min(3840, item.width * adj.upscaleFactor);
  const estOutH = Math.min(3840, item.height * adj.upscaleFactor);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] min-h-[calc(100vh-3.5rem)]">
      {/* Venstre/Senter: Mørkerom Lerret */}
      <div className="studio-dot-grid p-4 lg:p-8 flex flex-col justify-between items-center">
        <div className="w-full max-w-4xl flex items-center justify-between gap-2 mb-4">
          <div>
            <h1 className="text-sm font-semibold text-white">
              Pro Mørkerom & 4K Master-eksport
            </h1>
            <p className="text-xs text-zinc-400">
              Ikke-destruktiv fargegradering, filmkorn, skarphet og høyoppløselig eksport
            </p>
          </div>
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
              <span>Hold for Original</span>
            </button>
            <button
              onClick={handleReset}
              className="px-3 py-1.5 rounded-lg bg-[#10131D] border border-white/10 text-xs text-zinc-400 hover:text-white flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Nullstill</span>
            </button>
          </div>
        </div>

        {/* Forhåndsvisningsramme */}
        <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-[0_28px_70px_-15px_rgba(0,0,0,0.9)] bg-[#07080C] max-w-4xl">
          <img
            src={item.imageUrl}
            alt={item.title}
            style={{ filter: liveCssFilter }}
            className="max-h-[64vh] w-auto object-contain block transition-all duration-75"
          />

          {!holdingOriginal && activeLut.tintOverlay !== 'transparent' && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ backgroundColor: activeLut.tintOverlay }}
            />
          )}

          {!holdingOriginal && adj.vignette > 0 && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(circle, rgba(0,0,0,0) 35%, rgba(0,0,0,${(
                  adj.vignette / 115
                ).toFixed(2)}) 100%)`,
              }}
            />
          )}

          {!holdingOriginal && adj.overlayText.trim() && (
            <div
              className={`absolute inset-0 p-6 pointer-events-none flex ${
                adj.overlayPosition === 'center'
                  ? 'items-center justify-center text-center'
                  : adj.overlayPosition === 'bottom-center'
                    ? 'items-end justify-center text-center'
                    : adj.overlayPosition === 'top-left'
                      ? 'items-start justify-start'
                      : 'items-end justify-start'
              }`}
            >
              <span className="text-white font-semibold text-xl md:text-2xl drop-shadow-[0_3px_12px_rgba(0,0,0,0.85)] tracking-tight">
                {adj.overlayText}
              </span>
            </div>
          )}

          {holdingOriginal && (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/80 text-[11px] font-mono text-white border border-white/15">
              ORIGINAL UBEHANDLET
            </span>
          )}
        </div>

        <div className="mt-4 text-xs font-mono text-zinc-400 flex flex-wrap items-center gap-3">
          <span>LUT: {activeLut.label}</span>
          <span>·</span>
          <span>
            Ut-oppløsning: <strong className="text-zinc-200">{estOutW} × {estOutH} px</strong>
          </span>
          <span>·</span>
          <span className="text-emerald-400">
            {adj.upscaleFactor === 1
              ? '0 øre ekstra'
              : adj.upscaleFactor === 2
                ? '2x Super-Res'
                : '4K Ultra Master'}
          </span>
        </div>
      </div>

      {/* Høyre Kontrollpanel */}
      <aside className="border-t lg:border-t-0 lg:border-l border-white/[0.07] bg-[#0A0C13] p-5 space-y-5 overflow-y-auto lg:max-h-[calc(100vh-3.5rem)]">
        {/* 1. Kino & Film LUTs */}
        <section>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block mb-2.5">
            1. Fargeprofiler (Studio LUT)
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {LUT_PRESETS.map((lut) => {
              const active = adj.lutId === lut.id;
              return (
                <button
                  key={lut.id}
                  onClick={() => setAdj((p) => ({ ...p, lutId: lut.id }))}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    active
                      ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                      : 'bg-[#10131D] border-white/[0.06] text-zinc-300 hover:border-white/15'
                  }`}
                >
                  <div className="text-xs font-medium truncate">{lut.label}</div>
                  <div className="text-[10px] text-zinc-500 truncate mt-0.5">
                    {lut.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Lys, Farge & Optisk Tekstur */}
        <section className="space-y-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block">
            2. Finjustering av Lys & Optikk
          </span>

          {[
            {
              key: 'exposure' as const,
              label: 'Eksponering (Lys)',
              min: -40,
              max: 40,
            },
            {
              key: 'contrast' as const,
              label: 'Kontrast & Dybde',
              min: -40,
              max: 40,
            },
            {
              key: 'saturation' as const,
              label: 'Fargemetning',
              min: -50,
              max: 50,
            },
            {
              key: 'warmth' as const,
              label: 'Fargetemperatur (Kald/Varm)',
              min: -40,
              max: 40,
            },
            {
              key: 'sharpness' as const,
              label: 'Mikro-skarphet',
              min: 0,
              max: 100,
            },
            {
              key: 'vignette' as const,
              label: 'Optisk Linsevignett',
              min: 0,
              max: 80,
            },
            {
              key: 'grain' as const,
              label: 'Analogt 35mm Filmkorn',
              min: 0,
              max: 70,
            },
          ].map((ctrl) => (
            <div key={ctrl.key}>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-zinc-400">{ctrl.label}</span>
                <span className="font-mono text-zinc-200">
                  {adj[ctrl.key] > 0 && ctrl.min < 0
                    ? `+${adj[ctrl.key]}`
                    : adj[ctrl.key]}
                </span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                value={adj[ctrl.key]}
                onChange={(e) =>
                  setAdj((p) => ({
                    ...p,
                    [ctrl.key]: Number(e.target.value),
                  }))
                }
                className="w-full studio-slider"
              />
            </div>
          ))}
        </section>

        {/* 3. Tekst- / Plakatlag */}
        <section className="space-y-2 pt-2 border-t border-white/[0.06]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <Type className="w-3.5 h-3.5 text-indigo-400" />
            <span>3. Tekst- / Kampanje-overlegg</span>
          </div>
          <input
            type="text"
            placeholder="Skriv overskrift eller vannmerke..."
            value={adj.overlayText}
            onChange={(e) =>
              setAdj((p) => ({ ...p, overlayText: e.target.value }))
            }
            className="w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-zinc-100"
          />
          {adj.overlayText.trim() && (
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  ['bottom-left', 'Nede V'],
                  ['bottom-center', 'Nede Midt'],
                  ['center', 'Senter'],
                  ['top-left', 'Oppe V'],
                ] as const
              ).map(([pos, lbl]) => (
                <button
                  key={pos}
                  onClick={() => setAdj((p) => ({ ...p, overlayPosition: pos }))}
                  className={`py-1 rounded text-[10px] border ${
                    adj.overlayPosition === pos
                      ? 'bg-indigo-500/25 border-indigo-400 text-white'
                      : 'bg-[#10131D] border-white/[0.06] text-zinc-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* 4. Oppskalering & Tapsfri Eksport */}
        <section className="space-y-3 pt-2 border-t border-white/[0.06]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block">
            4. Oppskaler & Eksporter
          </span>

          <div className="grid grid-cols-3 gap-1.5">
            {([1, 2, 4] as const).map((factor) => (
              <button
                key={factor}
                onClick={() => setAdj((p) => ({ ...p, upscaleFactor: factor }))}
                className={`py-2 rounded-lg border text-xs font-mono transition ${
                  adj.upscaleFactor === factor
                    ? 'bg-indigo-500/25 border-indigo-400 text-white'
                    : 'bg-[#10131D] border-white/[0.06] text-zinc-400'
                }`}
              >
                {factor === 1 ? '1x Standard' : factor === 2 ? '2x HD' : '4K Master'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['image/png', 'PNG (Tapsfri)'],
                ['image/jpeg', 'JPG (Foto)'],
                ['image/webp', 'WebP (Web)'],
              ] as const
            ).map(([fmt, label]) => (
              <button
                key={fmt}
                onClick={() => setExportFormat(fmt)}
                className={`py-1.5 rounded-lg border text-[11px] transition ${
                  exportFormat === fmt
                    ? 'bg-white/10 border-white/30 text-white'
                    : 'bg-[#10131D] border-white/[0.06] text-zinc-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <button
              disabled={isExporting}
              onClick={handleExportDownload}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>
                Last ned ({estOutW}×{estOutH}px)
              </span>
            </button>

            <button
              disabled={isExporting}
              onClick={handleSaveCopyToStudio}
              className="w-full py-2 rounded-xl bg-[#121624] hover:bg-[#191F32] border border-white/10 text-zinc-200 text-xs font-medium flex items-center justify-center gap-2 transition"
            >
              {savedNotice ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-300">Lagret i Studio-galleriet!</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Lagre som nytt bilde i Galleriet</span>
                </>
              )}
            </button>
          </div>
        </section>
      </aside>
    </div>
  );
};
