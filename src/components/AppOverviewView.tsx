import React, { useMemo, useState } from 'react';
import { DarkroomToolTab } from './DarkroomView';
import { MainTabId } from '../types/studio';
import { ArchitectureSection } from './overview/ArchitectureSection';
import { HeroSection } from './overview/HeroSection';
import { buildTourChapters } from './overview/tourChapters';
import { TourSection } from './overview/TourSection';
import type { TourChapterId } from './overview/types';
import { ZoomModal } from './overview/ZoomModal';

interface AppOverviewViewProps {
  onNavigateTab: (tab: MainTabId) => void;
  onOpenDarkroomTool: (tool: DarkroomToolTab) => void;
}

export const AppOverviewView: React.FC<AppOverviewViewProps> = ({
  onNavigateTab,
  onOpenDarkroomTool,
}) => {
  const [activePinByChapter, setActivePinByChapter] = useState<Record<TourChapterId, number>>({
    studio: 1,
    linkedin: 1,
    darkroom: 1,
    video: 1,
    agents: 1,
  });
  const [zoomedChapter, setZoomedChapter] = useState<TourChapterId | null>(null);

  const setPin = (chapter: TourChapterId, num: number) => {
    setActivePinByChapter((prev) => ({ ...prev, [chapter]: num }));
  };

  const chapters = useMemo(
    () => buildTourChapters(onNavigateTab, onOpenDarkroomTool),
    [onNavigateTab, onOpenDarkroomTool]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-12">
      <HeroSection onNavigateTab={onNavigateTab} onOpenDarkroomTool={onOpenDarkroomTool} />
      <TourSection
        chapters={chapters}
        activePinByChapter={activePinByChapter}
        setPin={setPin}
        onZoom={setZoomedChapter}
      />
      <ArchitectureSection onNavigateTab={onNavigateTab} />

      {zoomedChapter && (
        <ZoomModal
          chapterId={zoomedChapter}
          activePin={activePinByChapter[zoomedChapter]}
          setPin={(n) => setPin(zoomedChapter, n)}
          onClose={() => setZoomedChapter(null)}
        />
      )}
    </div>
  );
};
