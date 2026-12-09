import React from 'react';
import { SlidersHorizontal, Wand2, X } from 'lucide-react';
import { PhotoCritiqueReport } from '../../services/photoCritic';
import { DarkroomAdjustments, StudioImageItem } from '../../types/studio';

interface CritiqueReportPanelProps {
  report: PhotoCritiqueReport;
  selectedItem: StudioImageItem;
  isGenerating: boolean;
  onClose: () => void;
  onApplyKontext: () => void;
  onOpenInDarkroom: (item: StudioImageItem) => void;
  onOpenDarkroomWithTool?: (
    item: StudioImageItem,
    tool: 'grade' | 'inpaint' | 'cutout',
    presetAdjustments?: DarkroomAdjustments
  ) => void;
}

/** AI Foto-Regissør / bildekritikk-rapport (vises kun på forespørsel). */
export const CritiqueReportPanel: React.FC<CritiqueReportPanelProps> = ({
  report: critiqueReport,
  selectedItem,
  isGenerating,
  onClose,
  onApplyKontext,
  onOpenInDarkroom,
  onOpenDarkroomWithTool,
}) => (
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
              aria-label="Lukk kritikk" onClick={() => onClose()}
              className="text-zinc-400 hover:text-white [@media(pointer:coarse)]:min-h-[44px]"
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
                onClose();
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 [@media(pointer:coarse)]:min-h-[44px]"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>
                1-Klikks Lys- & Fargefiks i Mørkerom
              </span>
            </button>

            <button
              type="button"
              onClick={onApplyKontext}
              disabled={isGenerating}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 [@media(pointer:coarse)]:min-h-[44px]"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>1-Klikks FLUX Kontext-forbedring</span>
            </button>
          </div>
        </div>
);
