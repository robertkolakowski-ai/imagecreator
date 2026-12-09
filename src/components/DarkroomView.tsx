import React, { useEffect, useState } from 'react';
import {
  DarkroomAdjustments,
  LUT_PRESETS,
  ProviderApiKeys,
  StudioImageItem,
} from '../types/studio';
import { CutoutPanel } from './darkroom/CutoutPanel';
import { CLEAN_DARKROOM, DarkroomToolTab, ExportFormat } from './darkroom/constants';
import { DarkroomCanvas } from './darkroom/DarkroomCanvas';
import { DarkroomInfoBar } from './darkroom/DarkroomInfoBar';
import { DarkroomNotices } from './darkroom/DarkroomNotices';
import { DarkroomToolbar } from './darkroom/DarkroomToolbar';
import { ExportPanel } from './darkroom/ExportPanel';
import { InpaintPanel } from './darkroom/InpaintPanel';
import { buildLiveCssFilter } from './darkroom/liveFilter';
import { LutGrid } from './darkroom/LutGrid';
import { OverlayTextField } from './darkroom/OverlayTextField';
import { ToneSliders } from './darkroom/ToneSliders';
import { useBrushMask } from './darkroom/useBrushMask';
import { useDarkroomActions } from './darkroom/useDarkroomActions';

export type { DarkroomToolTab };

interface DarkroomViewProps {
  item: StudioImageItem;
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

export const DarkroomView: React.FC<DarkroomViewProps> = ({
  item,
  apiKeys,
  initialTool = 'grade',
  onSaveEditedCopy,
  onRecordCostNok,
}) => {
  const [toolTab, setToolTab] = useState<DarkroomToolTab>(initialTool);
  const [adj, setAdj] = useState<DarkroomAdjustments>(item.darkroom || { ...CLEAN_DARKROOM });
  const [exportFormat, setExportFormat] = useState<ExportFormat>('image/png');
  const [holdingOriginal, setHoldingOriginal] = useState(false);

  const mask = useBrushMask();
  const actions = useDarkroomActions({
    item,
    apiKeys,
    adj,
    setAdj,
    exportFormat,
    mask,
    onSaveEditedCopy,
    onRecordCostNok,
  });

  useEffect(() => {
    setToolTab(initialTool);
  }, [initialTool]);

  const activeLut = LUT_PRESETS.find((l) => l.id === adj.lutId) ?? LUT_PRESETS[0];
  const liveCssFilter =
    holdingOriginal || toolTab !== 'grade' ? 'none' : buildLiveCssFilter(adj, activeLut);

  const estOutW = Math.min(3840, item.width * adj.upscaleFactor);
  const estOutH = Math.min(3840, item.height * adj.upscaleFactor);

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_395px] min-h-[calc(100vh-3.5rem)]">
      {/* Venstre/Senter: Mørkerom, Pensel-Lerret eller Utklipps-Forhåndsvisning.
          På mobil «forsvinner» kolonnen (contents) slik at selve bildet kan klistres øverst mens kontrollene scroller under. */}
      <div className="contents lg:flex lg:flex-col lg:justify-between lg:items-center studio-dot-grid lg:p-8">
        <div className="max-lg:px-4 max-lg:pt-4 lg:contents">
          <DarkroomToolbar
            toolTab={toolTab}
            onToolTabChange={setToolTab}
            onHoldOriginal={setHoldingOriginal}
            onReset={() => setAdj({ ...CLEAN_DARKROOM })}
          />
          <DarkroomNotices
            item={item}
            savedNotice={actions.savedNotice}
            toolError={actions.toolError}
          />
        </div>

        <div className="w-full flex justify-center max-lg:sticky max-lg:top-14 max-lg:z-30 max-lg:px-4 max-lg:py-2 max-lg:bg-[#07080C]/95 max-lg:backdrop-blur max-lg:border-b max-lg:border-white/[0.07]">
          <DarkroomCanvas
            item={item}
            toolTab={toolTab}
            adj={adj}
            activeLut={activeLut}
            liveCssFilter={liveCssFilter}
            holdingOriginal={holdingOriginal}
            mask={mask}
            cutoutPreviewUrl={actions.cutoutPreviewUrl}
            backdropId={actions.backdropId}
            inpaintRunning={actions.inpaintRunning}
            inpaintStatus={actions.inpaintStatus}
            cutoutRunning={actions.cutoutRunning}
          />
        </div>

        <div className="max-lg:px-4 max-lg:pt-3 lg:contents">
          <DarkroomInfoBar
            item={item}
            toolTab={toolTab}
            adj={adj}
            cutoutProvider={actions.cutoutProvider}
            estOutW={estOutW}
            estOutH={estOutH}
          />
        </div>
      </div>

      {/* HØYRE SIDEFELT – skifter etter aktivt verktøy */}
      <aside className="border-t lg:border-t-0 lg:border-l border-white/[0.07] bg-[#0B0D14] p-4 lg:p-5 space-y-5 lg:overflow-y-auto lg:max-h-[calc(100vh-3.5rem)]">
        {toolTab === 'inpaint' && <InpaintPanel mask={mask} actions={actions} />}
        {toolTab === 'cutout' && <CutoutPanel item={item} actions={actions} />}
        {toolTab === 'grade' && (
          <>
            <LutGrid
              adj={adj}
              setAdj={setAdj}
              autoCalibrating={actions.autoCalibrating}
              onAutoCalibrate={actions.handleAutoCalibrateGrade}
            />
            <ToneSliders adj={adj} setAdj={setAdj} />
            <OverlayTextField adj={adj} setAdj={setAdj} />
            <ExportPanel
              adj={adj}
              setAdj={setAdj}
              exportFormat={exportFormat}
              setExportFormat={setExportFormat}
              isExporting={actions.isExporting}
              estOutW={estOutW}
              estOutH={estOutH}
              onExportDownload={actions.handleExportDownload}
              onSaveCopy={actions.handleSaveCopyToStudio}
            />
          </>
        )}
      </aside>
    </div>
  );
};
