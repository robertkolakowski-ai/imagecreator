export type TourChapterId = 'studio' | 'linkedin' | 'darkroom' | 'video' | 'agents';

export interface CalloutStep {
  num: number;
  title: string;
  desc: string;
}

export interface TourChapter {
  id: TourChapterId;
  badge: string;
  title: string;
  subtitle: string;
  costNote: string;
  ctaLabel: string;
  action: () => void;
  steps: CalloutStep[];
}

