import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getImageModelBlock, imageModelsFor, isImageModelId, tierForImageModel } from '@agents/studio-graph/imageModels';
import { StudioGenerationRequest } from '@agents/types';
import type { DarkroomToolTab } from './components/DarkroomView';
import { AccountMenu, AccountStatusBar } from './components/AccountMenu';
import { AuthProvider, useAuth } from './components/AuthProvider';
import { GuestLibraryBanner } from './components/GuestLibraryBanner';
import { createPriceLabel, editPriceLabel, hasOtherPaidKey, orderPriceLabel } from './components/ImageModelPicker';
import { type ImageModelChoice, ImageModelStep } from './components/ImageModelStep';
import type { StudioFormState } from './components/StudioView';
import { MobileNav } from './components/MobileNav';
import { ResultCheckNotice } from './components/ResultCheckNotice';
import { StartView } from './components/StartView';
import { TopNav } from './components/TopNav';
import { ViewErrorBoundary, ViewLoading } from './components/ViewStatus';
import { VersionStrip } from './components/VersionStrip';
import { WelcomeScreen } from './components/WelcomeScreen';
import { UndoDeleteToast } from './components/UndoDeleteToast';
import { lazyView, preloadViews } from './services/lazyView';
import { DeletedItem, restoreDeletedItems } from './services/deletedItems';
import { restoreStudioForm } from './services/restoreStudioForm';
import { createUploadedItem } from './services/uploadedItem';
import { editSteps, resolveDegreeFollowUp } from './services/followUp';
import { checkImage, isResultCheckOn, type ResultCheck } from './services/resultCheck';
import { findRoots, groupVersions } from './services/versions';
import { useTabHistory } from './services/useTabHistory';
import { SHOWCASE_PRESETS } from './data/presets';
import { BUILT_IN_PRO_RECIPES } from './data/recipes';
import type { SynthesisOutput, SynthesisProgressEvent } from './services/imageEngine';
import { moveGuestLibrary, STORAGE_KEYS_KEY, STORAGE_SPENT_KEY } from './services/guestLibrary';
import {
  deleteInteriorProject,
  deleteLocalInteriorProjects,
  listInteriorProjects,
  saveInteriorProject,
  type InteriorProject,
} from './services/interiorProjects';
import { clearSyncState, deleteAccount, forgetDeleted, markDeleted } from './services/librarySync';
import {
  applyAccountKeys,
  changedKeys,
  fetchAccountKeys,
  type KeySaveResult,
  keysToUpload,
  requestHeaders,
  restoreKeys,
  saveAccountKeys,
  setAccountTokenSource,
} from './services/accountKeys';
import { deleteLocalDrafts, useDraft } from './services/drafts';
import { CANCELLED_PAID, errorText, mayCost } from './services/errors';
import type { AccountKeyField } from '@agents/accountKeys';
import { supabase } from './services/supabase';
import { useLibrarySync } from './services/useLibrarySync';
import {
  deleteLocalLibrary,
  exportStudioLibraryJson,
  loadAllRecipes,
  loadAllStoredUserItems,
  parseImportedStudioLibraryJson,
  saveAllRecipes,
  saveAllStoredUserItems,
  scopedName,
} from './services/storageDb';
import {
  DarkroomAdjustments,
  MainTabId,
  ProviderApiKeys,
  StudioImageItem,
  StudioRecipe,
} from './types/studio';

// Tunge visninger lastes for seg (code-splitting) slik at første last er rask.
const StudioView = lazyView(() =>
  import('./components/StudioView').then((m) => ({ default: m.StudioView }))
);
const HelpView = lazyView(() =>
  import('./components/HelpView').then((m) => ({ default: m.HelpView }))
);
const MeView = lazyView(() =>
  import('./components/MeView').then((m) => ({ default: m.MeView }))
);
const ApiKeySetupGuide = lazyView(() =>
  import('./components/ApiKeySetupGuide').then((m) => ({ default: m.ApiKeySetupGuide }))
);
const AgentGraphView = lazyView(() =>
  import('./components/AgentGraphView').then((m) => ({ default: m.AgentGraphView }))
);
const AppOverviewView = lazyView(() =>
  import('./components/AppOverviewView').then((m) => ({ default: m.AppOverviewView }))
);
const RestoreView = lazyView(() =>
  import('./components/RestoreView').then((m) => ({ default: m.RestoreView }))
);
const DarkroomView = lazyView(() =>
  import('./components/DarkroomView').then((m) => ({ default: m.DarkroomView }))
);
const EconomySettingsView = lazyView(() =>
  import('./components/EconomySettingsView').then((m) => ({ default: m.EconomySettingsView }))
);
const GalleryView = lazyView(() =>
  import('./components/GalleryView').then((m) => ({ default: m.GalleryView }))
);
const GuideAndModelsView = lazyView(() =>
  import('./components/GuideAndModelsView').then((m) => ({ default: m.GuideAndModelsView }))
);
const LinkedInStudioView = lazyView(() =>
  import('./components/LinkedInStudioView').then((m) => ({ default: m.LinkedInStudioView }))
);
const InteriorView = lazyView(() =>
  import('./components/InteriorView').then((m) => ({ default: m.InteriorView }))
);
const PromptLibraryView = lazyView(() =>
  import('./components/PromptLibraryView').then((m) => ({ default: m.PromptLibraryView }))
);
const TrialView = lazyView(() =>
  import('./components/TrialView').then((m) => ({ default: m.TrialView }))
);
const VideoStudioView = lazyView(() =>
  import('./components/VideoStudioView').then((m) => ({ default: m.VideoStudioView }))
);

const STORAGE_ITEMS_KEY = 'imagecreator_user_items_v1';

setAccountTokenSource(async () => (await supabase?.auth.getSession())?.data.session?.access_token ?? null);

/** Nøkler som ble endret mens kontoen ikke svarte. De lastes opp ved neste anledning. */
const STORAGE_UNSAVED_KEYS_KEY = 'imagecreator_api_keys_unsaved_v1';

const DEFAULT_API_KEYS: ProviderApiKeys = {
  activeProvider: 'builtin_free',
  falKey: '',
  hfToken: '',
  togetherKey: '',
  openaiKey: '',
  geminiKey: '',
  accessPin: '',
};

const byNewest = (a: StudioImageItem, b: StudioImageItem) =>
  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();

/** Sletter kopien av kontoens innhold i denne nettleseren. API-nøklene blir liggende. */
async function forgetLocalCopy(userId: string): Promise<void> {
  await Promise.all([deleteLocalLibrary(userId), deleteLocalInteriorProjects(userId), clearSyncState(userId), deleteLocalDrafts(userId)]);
}

interface WorkspaceProps {
  /** null uten innlogging. Komponenten monteres på nytt når brukeren skifter. */
  userId: string | null;
  onMoveGuestLibrary: () => void;
}

const Workspace: React.FC<WorkspaceProps> = ({ userId, onMoveGuestLibrary }) => {
  const { approved } = useAuth();
  const [accountOpen, setAccountOpen] = useState(false);
  const [activeTab, setActiveTab] = useTabHistory('start');
  const [videoExternalPrompt, setVideoExternalPrompt] = useState<string | null>(null);
  const [darkroomTool, setDarkroomTool] = useState<DarkroomToolTab>('words');
  /** «Endre et bilde» fra startsiden begynner med å velge bilde. */
  const [pickingImage, setPickingImage] = useState(false);
  const [dbHydrated, setDbHydrated] = useState(false);

  const [userItems, setUserItems] = useState<StudioImageItem[]>(() => {
    if (userId) return [];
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

  const [apiKeys, setApiKeys] = useState<ProviderApiKeys>(() => {
    try {
      const raw = localStorage.getItem(scopedName(STORAGE_KEYS_KEY, userId));
      return raw ? restoreKeys(raw, DEFAULT_API_KEYS) : DEFAULT_API_KEYS;
    } catch {
      return DEFAULT_API_KEYS;
    }
  });

  const [serverPinProtected, setServerPinProtected] = useState(false);
  const [serverHasFalKey, setServerHasFalKey] = useState(false);
  const [serverPinUnlocked, setServerPinUnlocked] = useState(true);

  const [totalSpentNok, setTotalSpentNok] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(scopedName(STORAGE_SPENT_KEY, userId)) || '0') || 0;
    } catch {
      return 0;
    }
  });

  useEffect(preloadViews, []);

  // 1. Last høykapasitets-arkiv fra IndexedDB ved oppstart (og migrer eldre localStorage-bilder)
  useEffect(() => {
    let active = true;
    loadAllStoredUserItems(userId).then((stored) => {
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
    saveAllStoredUserItems(userItems, userId).catch(() => {});
  }, [userItems, dbHydrated]);

  // 2b. Last brukerens lagrede oppskrifter fra IndexedDB ved oppstart
  useEffect(() => {
    let active = true;
    loadAllRecipes(userId)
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
    saveAllRecipes(userRecipes, userId).catch(() => {});
  }, [userRecipes, recipesHydrated]);

  // 2d. Skylagring for innloggede og godkjente brukere
  const cloudReady = Boolean(userId && approved);
  const itemsRef = useRef(userItems);
  itemsRef.current = userItems;
  const recipesRef = useRef(userRecipes);
  recipesRef.current = userRecipes;
  const [projectsChanged, setProjectsChanged] = useState(0);
  const [projectsPulled, setProjectsPulled] = useState(0);

  const imageSync = useLibrarySync<StudioImageItem>({
    userId, kind: 'image', active: cloudReady && dbHydrated, changeToken: userItems,
    local: {
      read: () => itemsRef.current,
      put: (entry, unchanged) => setUserItems((prev) =>
        unchanged(prev.find((it) => it.id === entry.id))
          ? [...prev.filter((it) => it.id !== entry.id), entry].sort(byNewest)
          : prev),
      remove: (id) => setUserItems((prev) => prev.filter((it) => it.id !== id)),
    },
  });
  const recipeSync = useLibrarySync<StudioRecipe>({
    userId, kind: 'recipe', active: cloudReady && recipesHydrated, changeToken: userRecipes,
    local: {
      read: () => recipesRef.current,
      put: (entry, unchanged) => setUserRecipes((prev) =>
        unchanged(prev.find((it) => it.id === entry.id))
          ? [...prev.filter((it) => it.id !== entry.id), entry].sort((a, b) => b.id.localeCompare(a.id))
          : prev),
      remove: (id) => setUserRecipes((prev) => prev.filter((it) => it.id !== id)),
    },
  });
  const interiorSync = useLibrarySync<InteriorProject>({
    userId, kind: 'interior', active: cloudReady, changeToken: projectsChanged,
    local: {
      read: () => listInteriorProjects(userId),
      put: async (entry, unchanged) => {
        const current = (await listInteriorProjects(userId)).find((p) => p.id === entry.id);
        if (!unchanged(current)) return;
        await saveInteriorProject(entry, userId);
        setProjectsPulled((n) => n + 1);
      },
      remove: async (id) => {
        await deleteInteriorProject(id, userId);
        setProjectsPulled((n) => n + 1);
      },
    },
  });
  const syncs = [imageSync, recipeSync, interiorSync];
  const syncStatus = !cloudReady ? 'off'
    : syncs.some((s) => s.status === 'error') ? 'error'
      : syncs.every((s) => s.status === 'synced') ? 'synced' : 'syncing';

  // 2e. API-nøkler på kontoen. Nettleseren har bare et merke som serveren bytter med den ekte nøkkelen.
  const [keysOnAccount, setKeysOnAccount] = useState(false);
  const apiKeysRef = useRef(apiKeys);
  apiKeysRef.current = apiKeys;
  const unsavedName = scopedName(STORAGE_UNSAVED_KEYS_KEY, userId);

  useEffect(() => {
    if (!cloudReady) {
      setKeysOnAccount(false);
      return;
    }
    let active = true;
    void (async () => {
      let account = await fetchAccountKeys();
      if (!active) return;
      const handled = apiKeysRef.current;
      const unsaved = (localStorage.getItem(unsavedName) ?? '').split(',') as AccountKeyField[];
      const upload = keysToUpload(handled, account, unsaved);
      if (Object.keys(upload).length) account = await saveAccountKeys(upload);
      if (!active) return;
      localStorage.removeItem(unsavedName);
      setApiKeys((current) => applyAccountKeys(current, account, handled));
      setKeysOnAccount(true);
    })().catch(() => {
      // Nøklene i nettleseren virker som før til kontoen svarer.
    });
    return () => {
      active = false;
    };
  }, [cloudReady]);

  const handleSaveApiKeys = async (next: ProviderApiKeys): Promise<KeySaveResult> => {
    const before = apiKeysRef.current;
    setApiKeys(next);
    const changes = changedKeys(before, next);
    const markUnsaved = (fields: string[]) => {
      if (fields.length) localStorage.setItem(unsavedName, fields.join(','));
    };
    if (!keysOnAccount) {
      markUnsaved(Object.keys(changes));
      return 'device';
    }
    if (!Object.keys(changes).length) return 'account';
    try {
      const account = await saveAccountKeys(changes);
      localStorage.removeItem(unsavedName);
      setApiKeys((current) => applyAccountKeys(current, account, next));
      return 'account';
    } catch {
      markUnsaved(Object.keys(changes).filter((f) => changes[f as AccountKeyField]));
      // En nøkkel som ikke ble fjernet fra kontoen, skal fortsatt vises.
      setApiKeys((current) => {
        const restored = { ...current };
        for (const f of Object.keys(changes) as AccountKeyField[]) if (!changes[f]) restored[f] = before[f];
        return restored;
      });
      return 'failed';
    }
  };

  const handleSignOut = async () => {
    if (!supabase || !userId) return;
    const saved = (await Promise.all(syncs.map((s) => s.syncNow()))).every(Boolean);
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
    // Det som ikke er lagret i skyen, blir liggende til neste innlogging.
    if (saved) await forgetLocalCopy(userId);
  };

  const handleDeleteAccount = async () => {
    if (!supabase || !userId) return;
    await deleteAccount(supabase, userId);
    await supabase.auth.signOut({ scope: 'local' });
    localStorage.removeItem(scopedName(STORAGE_KEYS_KEY, userId));
    localStorage.removeItem(unsavedName);
    localStorage.removeItem(scopedName(STORAGE_SPENT_KEY, userId));
    await forgetLocalCopy(userId);
  };

  // 3. Sjekk hvilke av serverens nøkler brukeren har lov til å bruke
  useEffect(() => {
    try {
      localStorage.setItem(scopedName(STORAGE_KEYS_KEY, userId), JSON.stringify(apiKeys));
    } catch {
      // Ignorer
    }

    requestHeaders()
      .then((headers) =>
        fetch('/api/health', {
          headers: apiKeys.accessPin ? { ...headers, 'x-studio-pin': apiKeys.accessPin } : headers,
        })
      )
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { pinProtected?: boolean; pinAuthorized?: boolean; serverKeysConfigured?: { fal?: boolean } } | null) => {
        if (data) {
          setServerPinProtected(Boolean(data.pinProtected));
          setServerPinUnlocked(Boolean(data.pinAuthorized));
          setServerHasFalKey(Boolean(data.serverKeysConfigured?.fal));
        }
      })
      .catch(() => {});
  }, [apiKeys, approved]);

  useEffect(() => {
    try {
      localStorage.setItem(scopedName(STORAGE_SPENT_KEY, userId), String(totalSpentNok));
    } catch {
      // Ignorer
    }
  }, [totalSpentNok]);

  const allItems: StudioImageItem[] = [
    ...userItems,
    ...SHOWCASE_PRESETS.map((it) => ({
      ...it,
      isFavorite: favoriteIds[it.id] ?? it.isFavorite,
    })),
  ];

  const [selectedId, setSelectedId] = useState<string>(SHOWCASE_PRESETS[0].id);
  const selectedItem =
    allItems.find((it) => it.id === selectedId) ?? allItems[0];
  const versionGroups = useMemo(() => groupVersions(allItems), [userItems, favoriteIds]);
  const versionStrip = (
    <VersionStrip
      versions={versionGroups.find((g) => g.versions.some((v) => v.id === selectedItem.id))?.versions ?? []}
      selectedId={selectedItem.id}
      onSelect={(item) => setSelectedId(item.id)}
    />
  );

  const [studioForm, setStudioForm] = useState<StudioFormState>({
    prompt: '',
    negativePrompt: '',
    genre: 'photorealism',
    qualityTier: 'free',
    aspectRatio: '16:9',
    lens: 'auto',
    lighting: 'auto',
    specialistModel: 'auto',
    imageModel: 'auto',
    magicPrompt: true,
    seedLocked: false,
    seedValue: 482910,
    creativity: 4.5,
    batchCount: 1,
    referenceImageDataUrl: null,
  });

  useDraft('lag', userId, studioForm, (saved) =>
    setStudioForm((prev) => ({
      ...prev,
      ...saved,
      imageModel: saved.imageModel && isImageModelId(saved.imageModel) ? saved.imageModel : 'auto',
    }))
  );
  useDraft('valgt-bilde', userId, { selectedId }, (saved) => saved.selectedId && setSelectedId(saved.selectedId));

  const [keyGuideOpen, setKeyGuideOpen] = useState(false);
  const [uploadPromptBanner, setUploadPromptBanner] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [progressEvent, setProgressEvent] =
    useState<SynthesisProgressEvent | null>(null);
  // Feilen vises bare på siden der bildet ble bestilt.
  const [failure, setFailure] = useState<{ message: string; tab: MainTabId } | null>(null);
  const generationError = failure?.tab === activeTab ? failure.message : null;
  const setGenerationError = (message: string | null) =>
    setFailure(message ? { message, tab: activeTab } : null);
  const [lastEngineNotice, setLastEngineNotice] = useState<string | null>(null);

  const [resultCheck, setResultCheck] = useState<ResultCheck | null>(null);
  /** Går etter at bildet er vist, så brukeren slipper å vente på sjekken. */
  const runResultCheck = async (item: StudioImageItem, request: StudioGenerationRequest) => {
    setResultCheck({ itemId: item.id, request, status: 'checking' });
    const { ok, problemNo, fixNo, costOre = 0 } = await checkImage(item, request, apiKeys);
    if (costOre > 0) setTotalSpentNok((prev) => Number((prev + costOre / 100).toFixed(2)));
    setResultCheck((now) => {
      if (now?.itemId !== item.id) return now;
      return ok && problemNo !== undefined ? { ...now, status: problemNo ? 'problem' : 'match', problemNo, fixNo } : null;
    });
  };

  const abortRef = useRef<AbortController | null>(null);
  const handleCancelGeneration = () => abortRef.current?.abort();

  const handleGenerate = async (
    request: StudioGenerationRequest,
    isPortrait = false,
    typedPrompt?: string
  ): Promise<StudioImageItem | null> => {
    const abort = new AbortController();
    abortRef.current = abort;
    setIsGenerating(true);
    setGenerationError(null);
    setLastEngineNotice(null);
    try {
      const { runStudioImageSynthesis } = await import('./services/imageEngine');
      const count = Math.max(1, Math.min(2, request.batchCount || 1));
      let latestCreated: StudioImageItem | null = null;
      const createdBatch: StudioImageItem[] = [];
      let addedNok = 0;
      const source =
        !isPortrait && request.referenceImageDataUrl
          ? [selectedItem, ...allItems].find((it) => it.imageUrl === request.referenceImageDataUrl)
          : undefined;
      const rootId = source && findRoots(allItems).get(source.id);

      for (let i = 0; i < count; i++) {
        const seedForThis =
          request.seed && i === 0
            ? request.seed
            : request.seed
              ? request.seed + i
              : null;

        let result: SynthesisOutput;
        try {
          result = await runStudioImageSynthesis(
            { ...request, seed: seedForThis, batchCount: 1 },
            apiKeys,
            (ev) => setProgressEvent(ev),
            abort.signal
          );
        } catch (err) {
          // Behold bildene som alt er laget og kanskje betalt.
          if (createdBatch.length === 0) throw err;
          if (abort.signal.aborted) break;
          setGenerationError(
            `Bilde ${i + 1} av ${count} ble ikke laget. ${errorText(err)}`
          );
          break;
        }

        const newItem: StudioImageItem = {
          id: `gen-${Date.now()}-${i}`,
          title:
            request.prompt.trim().slice(0, 48) +
            (request.prompt.trim().length > 48 ? '…' : ''),
          promptNo: request.prompt.trim(),
          typedPrompt,
          masterPrompt: result.trace.masterPrompt,
          negativePrompt: result.trace.compiledNegativePrompt,
          imageUrl: result.imageUrl,
          compareBeforeUrl: request.referenceImageDataUrl || undefined,
          rootId,
          parentId: source?.id,
          generationSettings: {
            negativePrompt: request.negativePrompt || '',
            specialistModel: request.specialistModel || 'auto',
            imageModel: request.imageModel ?? 'auto',
            imageModelVariant: request.imageModelVariant,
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
          isPortrait,
          graphTrace: result.trace,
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
        setResultCheck(null);
        // Gratis bilder bruker aldri nøkkelen, heller ikke til sjekken.
        if (latestCreated && latestCreated.costOre > 0 && !isPortrait && hasFalKey && isResultCheckOn()) {
          void runResultCheck(latestCreated, request);
        }
      }
      return latestCreated;
    } catch (err) {
      if (!abort.signal.aborted) setGenerationError(errorText(err));
      else if (mayCost(request)) setGenerationError(CANCELLED_PAID);
      return null;
    } finally {
      setIsGenerating(false);
      setProgressEvent(null);
    }
  };

  const resultCheckNotice = (item: StudioImageItem) => (
    <ResultCheckNotice
      check={resultCheck}
      item={item}
      busy={isGenerating}
      onClose={() => setResultCheck(null)}
      onRetry={({ request, fixNo, problemNo }) =>
        void handleGenerate({ ...request, seed: null, batchCount: 1, userPriorityInstruction: fixNo || problemNo })
      }
    />
  );

  const handleToggleFavorite = (id: string) => {
    if (userItems.some((it) => it.id === id)) {
      setUserItems((prev) => prev.map((it) => (it.id === id ? { ...it, isFavorite: !it.isFavorite } : it)));
      return;
    }
    setFavoriteIds((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? allItems.find((i) => i.id === id)?.isFavorite),
    }));
  };

  const [deletedItems, setDeletedItems] = useState<DeletedItem[]>([]);
  const clearDeletedItems = useCallback(() => setDeletedItems([]), []);

  const handleUndoDelete = async () => {
    const restoring = deletedItems;
    clearDeletedItems();
    try {
      // Uten dette ville synkroniseringen slettet bildene igjen.
      if (userId) await forgetDeleted(userId, 'image', restoring.map(({ item }) => item.id));
    } finally {
      setUserItems((prev) => restoreDeletedItems(prev, restoring));
    }
  };

  const handleDeleteUserItems = (ids: string[]) => {
    let left = userItems;
    const removed: DeletedItem[] = [];
    for (const id of ids) {
      const index = left.findIndex((it) => it.id === id);
      if (index === -1) continue;
      removed.push({ item: left[index], index });
      left = left.filter((it) => it.id !== id);
      if (userId) void markDeleted(userId, 'image', id);
    }
    if (removed.length === 0) return;
    setDeletedItems((prev) => [...prev, ...removed]);
    setUserItems((prev) => prev.filter((it) => !ids.includes(it.id)));
    if (ids.includes(selectedId)) {
      const siblings = versionGroups.find((g) => g.versions.some((v) => v.id === selectedId))?.versions ?? [];
      const next = siblings.filter((v) => !ids.includes(v.id)).at(-1);
      setSelectedId(next?.id ?? SHOWCASE_PRESETS[0].id);
    }
  };

  const handleOpenInDarkroom = (item: StudioImageItem) => {
    setSelectedId(item.id);
    setPickingImage(false);
    setDarkroomTool('words');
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
          return prev.map((u) =>
            u.id === item.id ? { ...u, darkroom: presetAdjustments } : u
          );
        }
        const cloned: StudioImageItem = {
          ...item,
          id: `cal-${Date.now()}`,
          isShowcasePreset: false,
          rootId: item.rootId ?? item.id,
          parentId: item.id,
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
    setPickingImage(false);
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
      imageModel: studioForm.imageModel,
      imageModelVariant: studioForm.imageModelVariant,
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
      imageModel: recipe.imageModel ?? 'auto',
      imageModelVariant: recipe.imageModelVariant,
      creativity: recipe.creativity,
    }));
    setActiveTab('studio');
  };

  const handleDeleteRecipe = (id: string) => {
    if (userId) void markDeleted(userId, 'recipe', id);
    setUserRecipes((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSaveDarkroomCopy = (
    baseItem: StudioImageItem,
    renderedDataUrl: string,
    width: number,
    height: number,
    adjustments: DarkroomAdjustments,
    customTitleSuffix = 'Justert'
  ) => {
    const editedItem: StudioImageItem = {
      ...baseItem,
      id: `edit-${Date.now()}`,
      title: `${baseItem.title} (${customTitleSuffix})`,
      imageUrl: renderedDataUrl,
      compareBeforeUrl: baseItem.imageUrl,
      rootId: findRoots([baseItem, ...allItems]).get(baseItem.id),
      parentId: baseItem.id,
      width,
      height,
      isShowcasePreset: false,
      upscaled4k: adjustments.upscaleFactor === 4,
      typedPrompt: undefined,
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
        if (userId) await forgetDeleted(userId, 'image', imported.map((it) => it.id).filter((id) => !userItems.some((u) => u.id === id)));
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

  const handleStartTask = (tab: MainTabId) => {
    if (tab === 'darkroom') {
      setDarkroomTool('words');
      setPickingImage(true);
    }
    setActiveTab(tab);
  };

  const handleAddPhoto = async (file: File) => {
    const item = await createUploadedItem(file);
    setUserItems((prev) => [item, ...prev]);
    setSelectedId(item.id);
  };

  const hasFalKey = Boolean(apiKeys.falKey?.trim()) || serverHasFalKey;

  /** Modellen velges én gang og følger med mellom oppgavene, så lenge den passer til dem. */
  const modelChoiceFor = (hasOwnPhoto: boolean): ImageModelChoice => {
    const chosen = studioForm.imageModel;
    const imageModel = chosen !== 'auto' && imageModelsFor(hasOwnPhoto).includes(chosen) ? chosen : 'auto';
    return {
      imageModel,
      imageModelVariant: imageModel === 'auto' ? undefined : studioForm.imageModelVariant,
      qualityTier: tierForImageModel(imageModel, studioForm.qualityTier),
      priceText:
        orderPriceLabel(imageModel, studioForm.imageModelVariant, 1) ??
        (hasOwnPhoto ? editPriceLabel(studioForm.qualityTier) : createPriceLabel(studioForm.qualityTier)),
      blocked: Boolean(getImageModelBlock(imageModel, { hasFalKey, hasOwnPhoto })),
    };
  };
  const renderModelStep = (hasOwnPhoto: boolean) => {
    const { imageModel, imageModelVariant, priceText } = modelChoiceFor(hasOwnPhoto);
    return (
      <ImageModelStep
        value={imageModel}
        variantId={imageModelVariant}
        qualityTier={studioForm.qualityTier}
        priceText={priceText}
        hasFalKey={hasFalKey}
        hasPaidKey={hasFalKey || hasOtherPaidKey(apiKeys)}
        hasOwnPhoto={hasOwnPhoto}
        onChange={(id, variant) =>
          setStudioForm((prev) => ({ ...prev, imageModel: id, imageModelVariant: variant, specialistModel: 'auto' }))
        }
        onChangeTier={(qualityTier) => setStudioForm((prev) => ({ ...prev, qualityTier }))}
        onAddKey={() => setKeyGuideOpen(true)}
      />
    );
  };

  const selectedEditSteps = editSteps(
    versionGroups.find((g) => g.versions.some((v) => v.id === selectedItem.id))?.versions ?? [],
    selectedItem.id
  );

  const handleEditWithWords = async (item: StudioImageItem, typed: string) => {
    const resolved = resolveDegreeFollowUp(typed, selectedEditSteps);
    const prompt = resolved ?? typed;
    const { imageModel, imageModelVariant, qualityTier } = modelChoiceFor(true);
    return handleGenerate({
      prompt,
      genre: item.genre,
      qualityTier,
      aspectRatio: item.aspectRatio,
      lens: 'auto',
      lighting: 'auto',
      specialistModel: imageModel === 'auto' ? 'flux_kontext_edit' : 'auto',
      imageModel,
      imageModelVariant,
      magicPrompt: true,
      creativity: studioForm.creativity,
      batchCount: 1,
      preferredProvider: apiKeys.activeProvider,
      hasReferenceImage: true,
      referenceImageDataUrl: item.imageUrl,
      previousInstructions: selectedEditSteps.slice(-4).map((step) => step.instruction),
    }, false, resolved ? typed : undefined);
  };

  return (
    <div className="min-h-screen bg-[#07080C] text-zinc-100 flex flex-col pb-[var(--bottom-nav)]">
      <TopNav
        activeTab={activeTab}
        onSelectTab={handleStartTask}
        account={
          <AccountMenu
            open={accountOpen}
            onOpenChange={setAccountOpen}
            syncStatus={syncStatus}
            onRetrySync={() => syncs.forEach((s) => void s.syncNow())}
            onSignOut={handleSignOut}
            onDeleteAccount={handleDeleteAccount}
            keysOnAccount={keysOnAccount}
          />
        }
      />
      <AccountStatusBar syncStatus={syncStatus} onOpen={() => setAccountOpen(true)} />
      {userId && <GuestLibraryBanner userId={userId} onMove={onMoveGuestLibrary} />}

      <div className="flex-1">
        <ViewErrorBoundary key={activeTab}>
        <Suspense fallback={<ViewLoading />}>
        {activeTab === 'start' && <StartView onSelectTask={handleStartTask} />}

        {activeTab === 'me' && (
          <MeView
            onNavigateTab={setActiveTab}
            onOpenAccount={() => setAccountOpen(true)}
            totalSpentNok={totalSpentNok}
            cloudSaved={cloudReady}
            serverPinProtected={serverPinProtected}
            serverPinUnlocked={serverPinUnlocked}
            onExportLibrary={() => exportStudioLibraryJson(userItems)}
            onImportLibrary={handleImportJsonFile}
          />
        )}

        {activeTab === 'help' && <HelpView onNavigateTab={handleStartTask} />}

        {activeTab === 'overview' && (
          <AppOverviewView
            onNavigateTab={setActiveTab}
            onOpenDarkroomTool={(tool) => {
              setDarkroomTool(tool);
              setPickingImage(true);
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
            onCancel={handleCancelGeneration}
            generationError={generationError}
            onClearError={() => setGenerationError(null)}
            lastEngineNotice={lastEngineNotice}
            resultCheck={resultCheckNotice(selectedItem)}
            versionStrip={versionStrip}
            uploadPromptBanner={uploadPromptBanner}
            onDismissUploadBanner={() => setUploadPromptBanner(false)}
            apiKeys={apiKeys}
            serverHasFalKey={serverHasFalKey}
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
            items={allItems}
            selectedItem={selectedItem}
            apiKeys={apiKeys}
            modelChoiceFor={modelChoiceFor}
            renderModelStep={renderModelStep}
            onOpenKeyGuide={() => setKeyGuideOpen(true)}
            userId={userId}
            onGeneratePortrait={handleGenerate}
            isGenerating={isGenerating}
            progressMessage={progressEvent?.message}
            onCancel={handleCancelGeneration}
            generationError={generationError}
            onClearError={() => setGenerationError(null)}
            lastEngineNotice={lastEngineNotice}
          />
        )}

        {activeTab === 'video' && (
          <VideoStudioView
            items={allItems}
            selectedItem={selectedItem}
            onSelectItem={(item) => setSelectedId(item.id)}
            apiKeys={apiKeys}
            hasFalKey={hasFalKey}
            onAddKey={() => setKeyGuideOpen(true)}
            onRecordCostNok={(nok) =>
              setTotalSpentNok((prev) => Number((prev + nok).toFixed(2)))
            }
            externalMotionPrompt={videoExternalPrompt}
          />
        )}

        {activeTab === 'interior' && (
          <InteriorView
            userId={userId}
            cloudSaved={cloudReady}
            pulledVersion={projectsPulled}
            onProjectsChanged={() => setProjectsChanged((n) => n + 1)}
            renderModelStep={renderModelStep}
            onOpenStudio={(image, prompt) => {
            const { imageModel, imageModelVariant } = modelChoiceFor(Boolean(image));
            setStudioForm((prev) => ({
              ...prev, prompt, referenceImageDataUrl: image, genre: 'architecture',
              specialistModel: image && imageModel === 'auto' ? 'flux_kontext_edit' : 'auto',
              imageModel, imageModelVariant,
              lens: 'auto', lighting: 'auto',
            }));
            setActiveTab('studio');
          }} />
        )}

        {activeTab === 'prompts' && (
          <PromptLibraryView
            onUseInStudio={(item, filledPrompt) => {
              setStudioForm((prev) => ({
                ...prev,
                prompt: filledPrompt,
                negativePrompt:
                  item.negativePromptNo || item.negativePromptEn || '',
                genre: item.genre,
                qualityTier: item.recommendedTier || prev.qualityTier,
                aspectRatio: item.aspectRatio || prev.aspectRatio,
                lens: item.lens || prev.lens,
                lighting: item.lighting || prev.lighting,
                specialistModel: item.specialistModel || 'auto',
                imageModel: 'auto',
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
                imageModel: 'auto',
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
              setStudioForm((prev) => ({ ...prev, prompt }));
              setActiveTab('studio');
            }}
          />
        )}

        {activeTab === 'darkroom' && (
          <DarkroomView
            userId={userId}
            item={selectedItem}
            items={allItems}
            picking={pickingImage}
            onPickingChange={setPickingImage}
            onSelectItem={(it) => setSelectedId(it.id)}
            onAddPhoto={handleAddPhoto}
            onEditWithWords={handleEditWithWords}
            editSteps={selectedEditSteps}
            modelChoice={modelChoiceFor(true)}
            cutoutPrice={hasFalKey ? 'ca. 2 øre' : 'Gratis'}
            modelStep={renderModelStep(true)}
            isGenerating={isGenerating}
            progressMessage={progressEvent?.message}
            onCancel={handleCancelGeneration}
            generationError={generationError}
            onClearError={() => setGenerationError(null)}
            onOpenInStudio={(it) => {
              setStudioForm((prev) => ({
                ...prev,
                prompt: '',
                referenceImageDataUrl: it.imageUrl,
                specialistModel: 'flux_kontext_edit',
              }));
              setActiveTab('studio');
            }}
            apiKeys={apiKeys}
            initialTool={darkroomTool}
            resultCheck={resultCheckNotice(selectedItem)}
            versionStrip={versionStrip}
            onSaveEditedCopy={handleSaveDarkroomCopy}
            onRecordCostNok={(nok) =>
              setTotalSpentNok((prev) => Number((prev + nok).toFixed(2)))
            }
          />
        )}

        {activeTab === 'restore' && (
          <RestoreView
            items={allItems}
            apiKeys={apiKeys}
            hasFalKey={hasFalKey}
            onAddKey={() => setKeyGuideOpen(true)}
            onSave={handleSaveDarkroomCopy}
            onRecordCostNok={(nok) =>
              setTotalSpentNok((prev) => Number((prev + nok).toFixed(2)))
            }
          />
        )}

        {activeTab === 'trial' && (
          <TrialView
            userId={userId}
            apiKeys={apiKeys}
            hasFalKey={hasFalKey}
            onAddKey={() => setKeyGuideOpen(true)}
            onRecordCostNok={(nok) =>
              setTotalSpentNok((prev) => Number((prev + nok).toFixed(2)))
            }
          />
        )}

        {activeTab === 'gallery' && (
          <GalleryView
            groups={versionGroups}
            cloudSaved={cloudReady}
            onUseRecipeInStudio={handleUseRecipeInStudio}
            onOpenInDarkroom={handleOpenInDarkroom}
            onToggleFavorite={handleToggleFavorite}
            onDeleteItems={handleDeleteUserItems}
            onMakeVideo={(item) => {
              setSelectedId(item.id);
              setActiveTab('video');
            }}
          />
        )}

        {(activeTab === 'economy' || activeTab === 'usage') && (
          <EconomySettingsView
            section={activeTab === 'usage' ? 'usage' : 'keys'}
            apiKeys={apiKeys}
            onSaveApiKeys={handleSaveApiKeys}
            savesToAccount={keysOnAccount}
            totalSpentNok={totalSpentNok}
            sessionGenerations={userItems.length}
            onResetLedger={() => setTotalSpentNok(0)}
            serverPinProtected={serverPinProtected}
            serverPinUnlocked={serverPinUnlocked}
          />
        )}
        </Suspense>
        </ViewErrorBoundary>
      </div>

      {keyGuideOpen && (
        <Suspense fallback={null}>
          <ApiKeySetupGuide apiKeys={apiKeys} onSaveApiKeys={handleSaveApiKeys} savesToAccount={keysOnAccount} onCloseModal={() => setKeyGuideOpen(false)} />
        </Suspense>
      )}
      <MobileNav activeTab={activeTab} onSelectTab={setActiveTab} />
      <UndoDeleteToast
        count={deletedItems.length}
        onUndo={handleUndoDelete}
        onExpire={clearDeletedItems}
      />
    </div>
  );
};

/** Gjelder til fanen lukkes, så velkomstsiden ikke kommer igjen ved hver oppfriskning. */
const GUEST_CHOICE_KEY = 'imagecreator_continue_as_guest';

const ScopedWorkspace: React.FC = () => {
  const { enabled, user } = useAuth();
  const userId = user?.id ?? null;
  const [asGuest, setAsGuest] = useState(() => sessionStorage.getItem(GUEST_CHOICE_KEY) === '1');
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);

  // Etter utlogging skal velkomstsiden vises igjen.
  useEffect(() => {
    if (!userId) return;
    sessionStorage.removeItem(GUEST_CHOICE_KEY);
    setAsGuest(false);
  }, [userId]);

  // Arbeidsflaten tas ned mens innholdet flyttes, så den ikke skriver til de samme basene.
  const move = async () => {
    if (!userId) return;
    setMoving(true);
    setMoveError(null);
    try {
      await moveGuestLibrary(userId);
    } catch (err) {
      setMoveError(errorText(err, 'Bildene ble ikke flyttet. Prøv igjen.'));
    } finally {
      setMoving(false);
    }
  };

  if (moving) {
    return <div className="min-h-screen bg-[#07080C] text-zinc-400 text-sm flex items-center justify-center">Flytter bildene dine…</div>;
  }
  if (enabled && !userId && !asGuest) {
    return (
      <WelcomeScreen
        onContinueAsGuest={() => {
          sessionStorage.setItem(GUEST_CHOICE_KEY, '1');
          setAsGuest(true);
        }}
      />
    );
  }
  return (
    <>
      {moveError && <p role="alert" className="bg-rose-950 text-rose-200 text-sm px-4 py-2">{moveError}</p>}
      <Workspace key={userId ?? 'guest'} userId={userId} onMoveGuestLibrary={() => void move()} />
    </>
  );
};

export const App: React.FC = () => (
  <AuthProvider>
    <ScopedWorkspace />
  </AuthProvider>
);

export default App;
