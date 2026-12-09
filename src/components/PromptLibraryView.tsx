import React from 'react';
import { Search } from 'lucide-react';
import { Button, EmptyState, SkeletonCard } from './ui';
import { PromptCard } from './prompts/PromptCard';
import { PromptDetailDialog } from './prompts/PromptDetailDialog';
import { PromptFilterBar } from './prompts/PromptFilterBar';
import { PromptLibraryHeader } from './prompts/PromptLibraryHeader';
import { usePromptLibrary } from './prompts/usePromptLibrary';
import type { PromptCatalogItem } from '../types/promptLibrary';

interface PromptLibraryViewProps {
  onUseInStudio: (item: PromptCatalogItem, filledPrompt: string) => void;
  onUseInVideo: (item: PromptCatalogItem, filledPrompt: string) => void;
}

export const PromptLibraryView: React.FC<PromptLibraryViewProps> = ({
  onUseInStudio,
  onUseInVideo,
}) => {
  const lib = usePromptLibrary({ onUseInStudio, onUseInVideo });
  const { results, allLoaded, resetFilters, t } = lib;

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-5">
      {/* Header */}
      <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#101423] via-[#0D101B] to-[#090B12] p-5 sm:p-6">
        <PromptLibraryHeader lib={lib} />
        <PromptFilterBar lib={lib} />
      </div>

      {/* Results */}
      {results.length === 0 && !allLoaded ? (
        <div>
          <p role="status" className="sr-only">
            {t('Laster prompter …', 'Loading prompts …')}
          </p>
          <div
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5"
            aria-hidden="true"
          >
            {Array.from({ length: 6 }, (_, i) => (
              <SkeletonCard key={i} lines={3} className="[&>div:first-child]:aspect-[4/3]" />
            ))}
          </div>
        </div>
      ) : results.length === 0 ? (
        <EmptyState
          className="rounded-2xl border border-white/[0.08] bg-[#0D101A] py-10"
          icon={<Search className="w-6 h-6" />}
          title={t('Ingen treff', 'No results')}
          description={t(
            'Prøv et annet søkeord (norsk eller engelsk), eller nullstill filtrene. Tips: «portrett», «produktfoto», «drone», «mat», «logo».',
            'Try another search term (Norwegian or English), or reset filters. Tip: "portrett", "produktfoto", "drone", "mat", "logo".'
          )}
          action={
            <Button size="sm" onClick={resetFilters}>
              {t('Nullstill alle filtre', 'Reset all filters')}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {results.map((item) => (
            <PromptCard key={item.id} item={item} lib={lib} />
          ))}
        </div>
      )}

      <PromptDetailDialog lib={lib} />
    </div>
  );
};
