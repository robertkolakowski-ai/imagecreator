import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { SkeletonCard, SkipLink } from './components/ui';
import { StudioGenerationRequest } from '@agents/types';
import type { DarkroomToolTab } from './components/DarkroomView';
import { StudioFormState, StudioView } from './components/StudioView';
import { TopNav } from './components/TopNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { friendlyGenerationError } from './components/errorMessages';
import { restoreStudioForm } from './services/restoreStudioForm';
import { useApiKeyStorage } from './services/useApiKeyStorage';
import { KeyUnlockBanner } from './components/KeyUnlockBanner';
import type { ServerBudget } from './types/studio';
import { SHOWCASE_PRESETS } from './data/presets';
import { BUILT_IN_PRO_RECIPES } from './data/recipes';
import { runStudioImageSynthesis, SynthesisProgressEvent } from './services/imageEngine';
import {
  exportStudioLibraryJson,
  loadAllRecipes,
  loadAllStoredUserItems,
  parseImportedStudioLibraryJson,
  saveAllRecipes,
  saveAllStoredUserItems,
} from './services/storageDb';
import {
  DarkroomAdjustments,
  MainTabId,
  ProviderApiKeys,
  StudioImageItem,
  StudioRecipe,
} from './types/studio';

// Tunge visninger lastes Lazy (code-splitting) slik at første last er rask.
const AgentGraphView = lazy(() =>
  import('./components/AgentGraphView').then((m) => ({ default: m.AgentGraphView }))
);
const AppOverviewView = lazy(() =>
  import('./components/AppOverviewView').then((m) => ({ default: m.AppOverviewView }))
);
const DarkroomView = lazy(() =>
  import('./components/DarkroomView').then((m) => ({
    default: m.DarkroomView,
  }))
);
const EconomySettingsView = lazy(() =>
  import('./components/EconomySettingsView').then((m) => ({
    default: m.EconomySettingsView,
  }))
);
const GalleryView = lazy(() =>
  import('./components/GalleryView').then((m) => ({ default: m.GalleryView }))
);
const GuideAndModelsView = lazy(() =>
  import('./components/GuideAndModelsView').then((m) => ({
    default: m.GuideAndModelsView,
  }))
);
const LinkedInStudioView = lazy(() =>
  import('./components/LinkedInStudioView').then((m) => ({
    default: m.LinkedInStudioView,
  }))
);
const InteriorView = lazy(() =>
  import('./components/InteriorView').then((m) => ({ default: m.InteriorView }))
);
const PromptLibraryView = lazy(() =>
  import('./components/PromptLibraryView').then((m) => ({
    default: m.PromptLibraryView,
  }))
);
const VideoStudioView = lazy(() =>
  import('./components/VideoStudioView').then((m) => ({ default: m.VideoStudioView }))
);

const STORAGE_ITEMS_KEY = 'imagecreator_user_items_v1';
const STORAGE_SPENT_KEY = 'imagecreator_spent_nok_v1';

const DEFAULT_API_KEYS: ProviderApiKeys = {
  activeProvider: 'builtin_free',
  falKey: '',
  hfToken: '',
  togetherKey: '',
  openaiKey: '',
  geminiKey: '',
  accessPin: '',
};

interface HealthResponse {
  pinProtected?: boolean;
  pinAuthorized?: boolean;
  serverBudget?: { limitNok: number; spentNok: number };
}

const TAB_TITLES: Record<MainTabId, string> = {
  overview: 'Guide',
  studio: 'Skaperstudio',
  linkedin: 'LinkedIn Studio',
  video: 'Video',
  prompts: 'Promptbibliotek',
  interior: 'Interiør',
  guide: 'AI-modeller og tips',
  graph: 'AI-agentene',
  darkroom: 'Mørkerom og pensel',
  gallery: 'Galleri',
  economy: 'Innstillinger og nøkler',
};

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MainTabId>('studio');
  const [videoExternalPrompt, setVideoExternalPrompt] = useState<string | null>(null);
  const [darkroomTool, setDarkroomTool] = useState<DarkroomToolTab>('grade');
  const [dbHydrated, setDbHydrated] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const firstTabRender = useRef(true);

  // Sidetittel per visning, og fokus til visningens overskrift ved fanebytte (tastatur/skjermleser).
  useEffect(() => {
    document.title = `${TAB_TITLES[activeTab]} – ImageCreator`;
    if (firstTabRender.current) {
      firstTabRender.current = false;
      return;
    }
    const raf = requestAnimationFrame(() => {
      const main = mainRef.current;
      if (!main) return;
      const heading = main.querySelector<HTMLElement>('h1');
      const target = heading ?? main;
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: false });
    });
    return () => cancelAnimationFrame(raf);
  }, [activeTab]);

  const [userItems, setUserItems] = useState<StudioImageItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ITEMS_KEY);
      return raw ? (JSON.parse(raw) as StudioImageItem[]) : [];
    } catch {
      return [];
    }
  });

  const [favoriteIds, setFavoriteIds] = useState<Record<string, boolean>>({
    'preset-nordic-portrait': true,
    'preset-trollstigen-car': true,
    'preset-luxury-product': true,
  });

  const [userRecipes, setUserRecipes] = useState<StudioRecipe[]>([]);
  const [recipesHydrated, setRecipesHydrated] = useState(false);

  const keyStorage = useApiKeyStorage(DEFAULT_API_KEYS);
  const { apiKeys, setApiKeys } = keyStorage;

  const [serverPinProtected, setServerPinProtected] = useState(false);
  const [serverPinUnlocked, setServerPinUnlocked] = useState(true);
  const [serverBudget, setServerBudget] = useState<ServerBudget | null>(null);

  const [totalSpentNok, setTotalSpentNok] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(STORAGE_SPENT_KEY) || '0') || 0;
    } catch {
      return 0;
    }
  });

  // 1. Last høykapasitets-arkiv fra IndexedDB ved oppstart (og migrer eldre localStorage-bilder)
  useEffect(() => {
    let active = true;
    loadAllStoredUserItems().then((stored) => {
      if (!active) return;
      if (stored.length > 0) {
        setUserItems(stored);
      }
      setDbHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // 2. Lagre alle brukerbilder i IndexedDB hver gang listen oppdateres
  useEffect(() => {
    if (!dbHydrated) return;
    saveAllStoredUserItems(userItems).catch(() => {});
  }, [userItems, dbHydrated]);

  // 2b. Last brukerens lagrede oppskrifter fra IndexedDB ved oppstart
  useEffect(() => {
    let active = true;
    loadAllRecipes()
      .then((stored) => {
        if (active) setUserRecipes(stored);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setRecipesHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // 2c. Persister brukerens oppskrifter ved endring
  useEffect(() => {
    if (!recipesHydrated) return;
    saveAllRecipes(userRecipes).catch(() => {});
  }, [userRecipes, recipesHydrated]);

  // 3. Sjekk serverens PIN-status (/api/health) når nøkler/PIN endres
  useEffect(() => {
    fetch('/api/health', {
      headers: apiKeys.accessPin ? { 'x-studio-pin': apiKeys.accessPin } : undefined,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: HealthResponse | null) => {
        if (data) {
          setServerPinProtected(Boolean(data.pinProtected));
          setServerPinUnlocked(Boolean(data.pinAuthorized));
          const b = data.serverBudget;
          setServerBudget(
            b && Number.isFinite(b.limitNok) && Number.isFinite(b.spentNok)
              ? { limitNok: b.limitNok, spentNok: b.spentNok }
              : null
          );
        }
      })
      .catch(() => {});
  }, [apiKeys]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SPENT_KEY, String(totalSpentNok));
    } catch {
      // Ignorer
    }
  }, [totalSpentNok]);

  const allItems: StudioImageItem[] = [
    ...userItems.map((it) => ({
      ...it,
      isFavorite: favoriteIds[it.id] ?? it.isFavorite,
    })),
    ...SHOWCASE_PRESETS.map((it) => ({
      ...it,
      isFavorite: favoriteIds[it.id] ?? it.isFavorite,
    })),
  ];

  const [selectedId, setSelectedId] = useState<string>(SHOWCASE_PRESETS[0].id);
  const selectedItem = allItems.find((it) => it.id === selectedId) ?? allItems[0];

  const [studioForm, setStudioForm] = useState<StudioFormState>({
    prompt: SHOWCASE_PRESETS[0].promptNo,
    negativePrompt: '',
    genre: 'photorealism',
    qualityTier: 'free',
    aspectRatio: '16:9',
    lens: 'auto',
    lighting: 'auto',
    specialistModel: 'auto',
    magicPrompt: true,
    seedLocked: false,
    seedValue: 482910,
    creativity: 4.5,
    batchCount: 1,
    referenceImageDataUrl: null,
  });

  const [uploadPromptBanner, setUploadPromptBanner] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [progressEvent, setProgressEvent] = useState<SynthesisProgressEvent | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [generationErrorDetail, setGenerationErrorDetail] = useState<string | null>(null);
  const [lastEngineNotice, setLastEngineNotice] = useState<string | null>(null);
  const lastRequestRef = useRef<StudioGenerationRequest | null>(null);

  const handleGenerate = async (
    request: StudioGenerationRequest
  ): Promise<StudioImageItem | null> => {
    lastRequestRef.current = request;
    setIsGenerating(true);
    setGenerationError(null);
    setGenerationErrorDetail(null);
    setLastEngineNotice(null);
    try {
      const count = Math.max(1, Math.min(2, request.batchCount || 1));
      let latestCreated: StudioImageItem | null = null;
      const createdBatch: StudioImageItem[] = [];
      let addedNok = 0;

      for (let i = 0; i < count; i++) {
        const seedForThis =
          request.seed && i === 0 ? request.seed : request.seed ? request.seed + i : null;

        const result = await runStudioImageSynthesis(
          { ...request, seed: seedForThis, batchCount: 1 },
          apiKeys,
          (ev) => setProgressEvent(ev)
        );

        const newItem: StudioImageItem = {
          id: `gen-${Date.now()}-${i}`,
          title:
            request.prompt.trim().slice(0, 48) + (request.prompt.trim().length > 48 ? '…' : ''),
          promptNo: request.prompt.trim(),
          masterPrompt: result.trace.masterPrompt,
          negativePrompt: result.trace.compiledNegativePrompt,
          imageUrl: result.imageUrl,
          compareBeforeUrl: request.referenceImageDataUrl || undefined,
          generationSettings: {
            negativePrompt: request.negativePrompt || '',
            specialistModel: request.specialistModel || 'auto',
            magicPrompt: request.magicPrompt,
            creativity: request.creativity,
            batchCount: request.batchCount,
            seedLocked: request.seed != null,
            hasReferenceImage: Boolean(request.referenceImageDataUrl),
          },
          genre: request.genre,
          qualityTier: request.qualityTier,
          aspectRatio: request.aspectRatio,
          width: result.trace.resolvedWidth,
          height: result.trace.resolvedHeight,
          lens: request.lens,
          lighting: request.lighting,
          seed: result.trace.resolvedSeed,
          costNok: result.actualCostNok,
          costOre: result.actualCostOre,
          modelLabel: result.trace.selectedModelLabel,
          providerUsed: result.providerUsed,
          createdAt: new Date().toISOString(),
          isFavorite: false,
          graphTrace: result.trace,
          ...(studioForm.isInterior && request.genre === 'architecture'
            ? { isInterior: true }
            : {}),
        };

        createdBatch.push(newItem);
        latestCreated = newItem;
        addedNok += result.actualCostNok;
      }

      if (createdBatch.length > 0) {
        setUserItems((prev) => [...createdBatch.reverse(), ...prev]);
        if (latestCreated) {
          setSelectedId(latestCreated.id);
          setLastEngineNotice(`Generert med ${latestCreated.providerUsed}`);
          setStudioForm((prev) => ({
            ...prev,
            seedValue: latestCreated!.seed,
          }));
        }
        if (addedNok > 0) {
          setTotalSpentNok((prev) => Number((prev + addedNok).toFixed(2)));
        }
      }
      return latestCreated;
    } catch (err) {
      const friendly = friendlyGenerationError(err);
      setGenerationError(friendly.message);
      setGenerationErrorDetail(friendly.detail ?? null);
      return null;
    } finally {
      setIsGenerating(false);
      setProgressEvent(null);
    }
  };

  /** Kjører den siste genereringen på nytt (Studio og LinkedIn Studio deler samme forespørsel). */
  const retryLastGeneration = () => {
    if (lastRequestRef.current) void handleGenerate(lastRequestRef.current);
  };

  const handleToggleFavorite = (id: string) => {
    setFavoriteIds((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? allItems.find((i) => i.id === id)?.isFavorite),
    }));
  };

  const handleDeleteUserItem = (id: string) => {
    setUserItems((prev) => prev.filter((it) => it.id !== id));
    if (selectedId === id) {
      setSelectedId(SHOWCASE_PRESETS[0].id);
    }
  };

  const handleOpenInDarkroom = (item: StudioImageItem) => {
    setSelectedId(item.id);
    setDarkroomTool('grade');
    setActiveTab('darkroom');
  };

  const handleOpenDarkroomWithTool = (
    item: StudioImageItem,
    tool: DarkroomToolTab,
    presetAdjustments?: DarkroomAdjustments
  ) => {
    if (presetAdjustments) {
      setUserItems((prev) => {
        const exists = prev.some((u) => u.id === item.id);
        if (exists) {
          return prev.map((u) => (u.id === item.id ? { ...u, darkroom: presetAdjustments } : u));
        }
        const cloned: StudioImageItem = {
          ...item,
          id: `cal-${Date.now()}`,
          isShowcasePreset: false,
          darkroom: presetAdjustments,
        };
        setSelectedId(cloned.id);
        return [cloned, ...prev];
      });
      if (userItems.some((u) => u.id === item.id)) {
        setSelectedId(item.id);
      }
    } else {
      setSelectedId(item.id);
    }
    setDarkroomTool(tool);
    setActiveTab('darkroom');
  };

  const handleUseRecipeInStudio = (item: StudioImageItem) => {
    setSelectedId(item.id);
    setStudioForm((prev) => restoreStudioForm(prev, item));
    setActiveTab('studio');
  };

  const allRecipes: StudioRecipe[] = [...BUILT_IN_PRO_RECIPES, ...userRecipes];

  const handleSaveRecipe = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    const recipe: StudioRecipe = {
      id: `recipe-${Date.now()}`,
      name: clean,
      prompt: studioForm.prompt,
      negativePrompt: studioForm.negativePrompt,
      genre: studioForm.genre,
      qualityTier: studioForm.qualityTier,
      aspectRatio: studioForm.aspectRatio,
      lens: studioForm.lens,
      lighting: studioForm.lighting,
      specialistModel: studioForm.specialistModel,
      creativity: studioForm.creativity,
      isBuiltIn: false,
    };
    setUserRecipes((prev) => [recipe, ...prev]);
  };

  const handleApplyRecipe = (recipe: StudioRecipe) => {
    setStudioForm((prev) => ({
      ...prev,
      prompt: recipe.prompt,
      negativePrompt: recipe.negativePrompt ?? '',
      genre: recipe.genre,
      qualityTier: recipe.qualityTier,
      aspectRatio: recipe.aspectRatio,
      lens: recipe.lens,
      lighting: recipe.lighting,
      specialistModel: recipe.specialistModel,
      creativity: recipe.creativity,
      isInterior: false,
    }));
    setActiveTab('studio');
  };

  const handleDeleteRecipe = (id: string) => {
    setUserRecipes((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSaveDarkroomCopy = (
    baseItem: StudioImageItem,
    renderedDataUrl: string,
    width: number,
    height: number,
    adjustments: DarkroomAdjustments,
    customTitleSuffix = 'Mørkerom Master'
  ) => {
    const editedItem: StudioImageItem = {
      ...baseItem,
      id: `edit-${Date.now()}`,
      title: `${baseItem.title} (${customTitleSuffix})`,
      imageUrl: renderedDataUrl,
      compareBeforeUrl: baseItem.imageUrl,
      width,
      height,
      isShowcasePreset: false,
      upscaled4k: adjustments.upscaleFactor === 4,
      darkroom: adjustments,
      createdAt: new Date().toISOString(),
    };
    setUserItems((prev) => [editedItem, ...prev]);
    setSelectedId(editedItem.id);
  };

  const handleImportJsonFile = async (file: File) => {
    try {
      const imported = await parseImportedStudioLibraryJson(file);
      if (imported.length > 0) {
        setUserItems((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const uniqueNew = imported.filter((x) => !existingIds.has(x.id));
          return [...uniqueNew, ...prev];
        });
      }
    } catch {
      // Ignorer ugyldig fil
    }
  };

  return (
    <div className="min-h-screen bg-[#07080C] text-zinc-100 flex flex-col">
      <SkipLink />
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        totalSpentNok={totalSpentNok}
        generatedCount={userItems.length}
        apiKeys={apiKeys}
        serverPinProtected={serverPinProtected}
        serverPinUnlocked={serverPinUnlocked}
      />

      <KeyUnlockBanner keyStorage={keyStorage} />

      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0 outline-none"
      >
        {(activeTab === 'overview' || activeTab === 'guide' || activeTab === 'graph') && (
          <div className="border-b border-white/[0.07] bg-[#0B0D14]">
            <div className="max-w-6xl mx-auto px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'overview', label: '1. Slik fungerer alt (Brukerveiledning)' },
                    { id: 'guide', label: '2. AI-Modeller & Tips' },
                    { id: 'graph', label: '3. AI-Agentene under panseret' },
                  ] as Array<{ id: MainTabId; label: string }>
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setActiveTab(sub.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                      activeTab === sub.id
                        ? 'bg-indigo-600 border-indigo-400 text-white'
                        : 'bg-[#111420] border-white/[0.07] text-zinc-300 hover:text-white'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('studio')}
                className="text-xs text-indigo-300 hover:text-white"
              >
                ← Tilbake til Skaperstudio
              </button>
            </div>
          </div>
        )}

        <ErrorBoundary
          resetKey={activeTab}
          viewName="denne visningen"
          onGoToStudio={() => setActiveTab('studio')}
        >
          <Suspense
            fallback={
              <div
                role="status"
                aria-busy="true"
                aria-label="Laster visning"
                className="max-w-6xl mx-auto p-4 lg:p-6 grid grid-cols-1 md:grid-cols-3 gap-5 min-h-[60vh]"
              >
                <SkeletonCard />
                <SkeletonCard className="hidden md:flex" />
                <SkeletonCard className="hidden md:flex" />
              </div>
            }
          >
            {activeTab === 'overview' && (
              <AppOverviewView
                onNavigateTab={setActiveTab}
                onOpenDarkroomTool={(tool) => {
                  setDarkroomTool(tool);
                  setActiveTab('darkroom');
                }}
              />
            )}

            {activeTab === 'studio' && (
              <StudioView
                items={allItems}
                selectedItem={selectedItem}
                onSelectItem={(item) => setSelectedId(item.id)}
                onToggleFavorite={handleToggleFavorite}
                onOpenInDarkroom={handleOpenInDarkroom}
                onOpenDarkroomWithTool={handleOpenDarkroomWithTool}
                onNavigateTab={setActiveTab}
                onGenerate={handleGenerate}
                isGenerating={isGenerating}
                progressEvent={progressEvent}
                generationError={generationError}
                generationErrorDetail={generationErrorDetail}
                onRetryGeneration={retryLastGeneration}
                onClearError={() => {
                  setGenerationError(null);
                  setGenerationErrorDetail(null);
                }}
                lastEngineNotice={lastEngineNotice}
                uploadPromptBanner={uploadPromptBanner}
                onDismissUploadBanner={() => setUploadPromptBanner(false)}
                apiKeys={apiKeys}
                studioForm={studioForm}
                setStudioForm={setStudioForm}
                recipes={allRecipes}
                onSaveRecipe={handleSaveRecipe}
                onApplyRecipe={handleApplyRecipe}
                onDeleteRecipe={handleDeleteRecipe}
              />
            )}

            {activeTab === 'linkedin' && (
              <LinkedInStudioView
                selectedItem={selectedItem}
                apiKeys={apiKeys}
                onSaveApiKeys={setApiKeys}
                onGeneratePortrait={handleGenerate}
                isGenerating={isGenerating}
                progressMessage={progressEvent?.message}
                generationError={generationError}
                onClearError={() => {
                  setGenerationError(null);
                  setGenerationErrorDetail(null);
                }}
                lastEngineNotice={lastEngineNotice}
                onRetryGeneration={retryLastGeneration}
              />
            )}

            {activeTab === 'video' && (
              <VideoStudioView
                items={allItems}
                selectedItem={selectedItem}
                onSelectItem={(item) => setSelectedId(item.id)}
                apiKeys={apiKeys}
                onRecordCostNok={(nok) =>
                  setTotalSpentNok((prev) => Number((prev + nok).toFixed(2)))
                }
                externalMotionPrompt={videoExternalPrompt}
              />
            )}

            {activeTab === 'interior' && (
              <InteriorView
                onOpenStudio={(image, prompt) => {
                  setStudioForm((prev) => ({
                    ...prev,
                    prompt,
                    referenceImageDataUrl: image,
                    genre: 'architecture',
                    specialistModel: image ? 'flux_kontext_edit' : 'auto',
                    lens: 'auto',
                    lighting: 'auto',
                    isInterior: true,
                  }));
                  setActiveTab('studio');
                }}
              />
            )}

            {activeTab === 'prompts' && (
              <PromptLibraryView
                onUseInStudio={(item, filledPrompt) => {
                  setStudioForm((prev) => ({
                    ...prev,
                    prompt: filledPrompt,
                    negativePrompt: item.negativePromptNo || item.negativePromptEn || '',
                    genre: item.genre,
                    qualityTier: item.recommendedTier || prev.qualityTier,
                    aspectRatio: item.aspectRatio || prev.aspectRatio,
                    lens: item.lens || prev.lens,
                    lighting: item.lighting || prev.lighting,
                    specialistModel: item.specialistModel || prev.specialistModel,
                    isInterior: false,
                  }));
                  setActiveTab('studio');
                }}
                onUseInVideo={(_item, filledPrompt) => {
                  setVideoExternalPrompt(filledPrompt);
                  setActiveTab('video');
                }}
              />
            )}

            {activeTab === 'guide' && (
              <GuideAndModelsView
                onApplySetupToStudio={(setup) => {
                  setStudioForm((prev) => ({
                    ...prev,
                    prompt: setup.prompt,
                    genre: setup.genre,
                    aspectRatio: setup.aspectRatio,
                    lens: setup.lens,
                    lighting: setup.lighting,
                    specialistModel: setup.specialistModel,
                    isInterior: false,
                  }));
                  setUploadPromptBanner(Boolean(setup.openUploadHint));
                  setActiveTab('studio');
                }}
              />
            )}

            {activeTab === 'graph' && (
              <AgentGraphView
                selectedItem={selectedItem}
                onSendPromptToStudio={(prompt) => {
                  setStudioForm((prev) => ({ ...prev, prompt, isInterior: false }));
                  setActiveTab('studio');
                }}
              />
            )}

            {activeTab === 'darkroom' && (
              <DarkroomView
                item={selectedItem}
                apiKeys={apiKeys}
                initialTool={darkroomTool}
                onSaveEditedCopy={handleSaveDarkroomCopy}
                onRecordCostNok={(nok) =>
                  setTotalSpentNok((prev) => Number((prev + nok).toFixed(2)))
                }
              />
            )}

            {activeTab === 'gallery' && (
              <GalleryView
                items={allItems}
                onUseRecipeInStudio={handleUseRecipeInStudio}
                onOpenInDarkroom={handleOpenInDarkroom}
                onToggleFavorite={handleToggleFavorite}
                onDeleteItem={handleDeleteUserItem}
                onExportLibraryJson={() => exportStudioLibraryJson(userItems)}
                onImportLibraryJson={handleImportJsonFile}
              />
            )}

            {activeTab === 'economy' && (
              <EconomySettingsView
                apiKeys={apiKeys}
                onSaveApiKeys={setApiKeys}
                totalSpentNok={totalSpentNok}
                sessionGenerations={userItems.length}
                onResetLedger={() => setTotalSpentNok(0)}
                serverPinProtected={serverPinProtected}
                serverPinUnlocked={serverPinUnlocked}
                serverBudget={serverBudget}
                keyStorage={keyStorage}
              />
            )}
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  );
};

export default App;
