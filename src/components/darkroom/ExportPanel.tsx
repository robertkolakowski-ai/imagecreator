import React from 'react';
import { Download, Loader2, Save, Sparkles } from 'lucide-react';
import type { DarkroomAdjustments } from '../../types/studio';
import type { ExportFormat } from './constants';

interface Props {
  adj: DarkroomAdjustments;
  setAdj: React.Dispatch<React.SetStateAction<DarkroomAdjustments>>;
  exportFormat: ExportFormat;
  setExportFormat: (f: ExportFormat) => void;
  isExporting: boolean;
  estOutW: number;
  estOutH: number;
  onExportDownload: () => void;
  onSaveCopy: () => void;
}

/** Oppskalering, filformat og eksportknapper. */
export const ExportPanel: React.FC<Props> = ({
  adj, setAdj, exportFormat, setExportFormat, isExporting, estOutW, estOutH, onExportDownload, onSaveCopy,
}) => {
  return (
    <>
      <div className="space-y-3 pt-2 border-t border-white/[0.06]">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>Oppskalering & Filformat</span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {[
            { factor: 1 as const, label: '1x Original' },
            { factor: 2 as const, label: '2x Studio HD' },
            { factor: 4 as const, label: '4K Ultra Print' },
          ].map((opt) => (
            <button
              key={opt.factor}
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

        <div className="grid grid-cols-3 gap-1.5">
          {[
            { mime: 'image/png' as const, label: 'PNG (Tapsfri)' },
            { mime: 'image/jpeg' as const, label: 'JPG (94%)' },
            { mime: 'image/webp' as const, label: 'WebP (Web)' },
          ].map((f) => (
            <button
              key={f.mime}
              onClick={() => setExportFormat(f.mime)}
              aria-pressed={exportFormat === f.mime}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-mono border transition-all ${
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

      <div className="space-y-2 pt-2">
        <button
          onClick={onExportDownload}
          disabled={isExporting}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition-all"
        >
          {isExporting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          <span>
            Last ned Master ({estOutW}×{estOutH})
          </span>
        </button>

        <button
          onClick={onSaveCopy}
          disabled={isExporting}
          className="w-full py-2.5 px-4 rounded-xl bg-[#121623] hover:bg-[#181D2E] border border-white/10 text-xs font-medium text-zinc-200 flex items-center justify-center gap-2 transition-all"
        >
          <Save className="w-3.5 h-3.5 text-indigo-400" />
          <span>Lagre redigert versjon i Studio</span>
        </button>
      </div>
    </>
  );
};
