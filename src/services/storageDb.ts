import { ASPECT_RATIOS, GENRES, LENSES, LIGHTING_PRESETS, QUALITY_TIERS } from '@agents/studio-graph/catalog';
import { StudioImageItem, StudioRecipe } from '../types/studio';

const DB_NAME = 'imagecreator_studio_db_v2';
const STORE_NAME = 'gallery_items';
const LEGACY_LOCALSTORAGE_KEY = 'imagecreator_user_items_v1';

function openGalleryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB ikke støttet'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Kunne ikke åpne IndexedDB'));
  });
}

/**
 * Laster alle brukerens høyoppløselige bilder fra IndexedDB (ubegrenset plass i forhold til localStorage),
 * og migrerer automatisk eventuelle eldre bilder fra localStorage ved første oppstart.
 */
export async function loadAllStoredUserItems(onWarning?: (message: string) => void): Promise<StudioImageItem[]> {
  let legacyItems: StudioImageItem[] = [];
  try {
    const raw = localStorage.getItem(LEGACY_LOCALSTORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed) || !parsed.every(isStudioImageItem)) throw new Error('Ugyldige galleriposter');
      legacyItems = parsed;
    }
  } catch {
    onWarning?.('Eldre galleridata kunne ikke leses. Automatisk lagring er satt på pause for å beskytte dataene.');
    return [];
  }

  try {
    const db = await openGalleryDb();
    const dbItems = await new Promise<StudioImageItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getAllReq = store.getAll();
      getAllReq.onsuccess = () => resolve((getAllReq.result as StudioImageItem[]) || []);
      getAllReq.onerror = () => reject(getAllReq.error);
    });
    db.close();

    if (dbItems.length === 0 && legacyItems.length > 0) {
      await saveAllStoredUserItems(legacyItems);
      localStorage.removeItem(LEGACY_LOCALSTORAGE_KEY);
      return legacyItems;
    }

    if (!dbItems.every(isStudioImageItem)) throw new Error('Ugyldige galleriposter');
    return dbItems.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch {
    onWarning?.('Galleriet kunne ikke leses fra IndexedDB. Automatisk lagring er satt på pause for å beskytte eksisterende data. Ta en sikkerhetskopi og last siden på nytt.');
    return legacyItems;
  }
}

export async function saveAllStoredUserItems(items: StudioImageItem[]): Promise<void> {
  try {
    const db = await openGalleryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Kunne ikke lagre galleriet.'));
      tx.onabort = () => reject(tx.error || new Error('Lagringen ble avbrutt.'));
    }).finally(() => db.close());
  } catch {
    throw new Error('Galleriet kunne ikke lagres i IndexedDB. Sikkerhetskopier bildene og kontroller nettleserlagring/ledig plass.');
  }
}

export function exportStudioLibraryJson(items: StudioImageItem[]): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'ImageCreator Pro Studio',
    version: '2.0',
    count: items.length,
    items,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `imagecreator-bibliotek-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function isStudioImageItem(value: unknown): value is StudioImageItem {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  const hasText = (key: string) => typeof item[key] === 'string';
  const hasNumber = (key: string) => typeof item[key] === 'number' && Number.isFinite(item[key]);
  const inCatalog = (key: string, catalog: object) => typeof item[key] === 'string' && Object.hasOwn(catalog, item[key] as string);
  const trace = item.graphTrace;
  return ['id', 'title', 'promptNo', 'masterPrompt', 'negativePrompt', 'imageUrl', 'modelLabel', 'providerUsed', 'createdAt'].every(hasText)
    && Boolean((item.id as string).trim()) && Boolean((item.imageUrl as string).trim())
    && ['width', 'height', 'seed', 'costNok', 'costOre'].every(hasNumber)
    && inCatalog('genre', GENRES) && inCatalog('qualityTier', QUALITY_TIERS)
    && inCatalog('aspectRatio', ASPECT_RATIOS) && inCatalog('lens', LENSES) && inCatalog('lighting', LIGHTING_PRESETS)
    && typeof item.isFavorite === 'boolean'
    && Boolean(trace && typeof trace === 'object' && !Array.isArray(trace)
      && typeof (trace as Record<string, unknown>).recommendedLut === 'string'
      && Array.isArray((trace as Record<string, unknown>).nodes));
}

export async function parseImportedStudioLibraryJson(file: File): Promise<StudioImageItem[]> {
  let parsed: unknown;
  try { parsed = JSON.parse(await file.text()); }
  catch { throw new Error('Filen er ikke gyldig JSON. Ingen bilder ble importert.'); }
  const list = Array.isArray(parsed) ? parsed : parsed && typeof parsed === 'object' ? (parsed as { items?: unknown }).items : undefined;
  if (!Array.isArray(list)) throw new Error('Filen inneholder ikke et gyldig bildebibliotek.');
  if (!list.every(isStudioImageItem)) throw new Error('Filen inneholder ugyldige eller ufullstendige bilder. Ingen bilder ble importert.');
  if (new Set(list.map(item => item.id)).size !== list.length) throw new Error('Filen inneholder bilder med like ID-er. Ingen bilder ble importert.');
  return list;
}

/* ---------------------------------------------------------------------------
 * Profesjonelle oppskriftsbibliotek (Mine oppskrifter)
 * Lagres i en egen IndexedDB-base for ubegrenset plass og rask tilgang.
 * ------------------------------------------------------------------------- */
const RECIPE_DB = 'imagecreator_recipes_db_v1';
const RECIPE_STORE = 'recipes';

function openRecipesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB ikke støttet'));
      return;
    }
    const req = indexedDB.open(RECIPE_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(RECIPE_STORE)) {
        db.createObjectStore(RECIPE_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Kunne ikke åpne oppskrifts-base'));
  });
}

const LEGACY_RECIPE_KEY = 'imagecreator_user_recipes_v1';

export async function loadAllRecipes(onWarning?: (message: string) => void): Promise<StudioRecipe[]> {
  try {
    const raw = localStorage.getItem(LEGACY_RECIPE_KEY);
    const legacy = raw ? (JSON.parse(raw) as StudioRecipe[]) : [];
    const db = await openRecipesDb();
    const dbItems = await new Promise<StudioRecipe[]>((resolve, reject) => {
      const tx = db.transaction(RECIPE_STORE, 'readonly');
      const store = tx.objectStore(RECIPE_STORE);
      const getAllReq = store.getAll();
      getAllReq.onsuccess = () =>
        resolve((getAllReq.result as StudioRecipe[]) || []);
      getAllReq.onerror = () => reject(getAllReq.error);
    });
    db.close();
    if (dbItems.length === 0 && legacy.length > 0) {
      await saveAllRecipes(legacy);
      localStorage.removeItem(LEGACY_RECIPE_KEY);
      return legacy;
    }
    return dbItems;
  } catch {
    onWarning?.('Oppskriftene kunne ikke leses fra IndexedDB. Automatisk lagring er satt på pause; kontroller nettleserlagringen og last siden på nytt.');
    try {
      const raw = localStorage.getItem(LEGACY_RECIPE_KEY);
      return raw ? (JSON.parse(raw) as StudioRecipe[]) : [];
    } catch {
      return [];
    }
  }
}

export async function saveAllRecipes(items: StudioRecipe[]): Promise<void> {
  try {
    const db = await openRecipesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(RECIPE_STORE, 'readwrite');
      const store = tx.objectStore(RECIPE_STORE);
      store.clear();
      for (const item of items) store.put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Kunne ikke lagre oppskrifter.'));
      tx.onabort = () => reject(tx.error || new Error('Lagringen ble avbrutt.'));
    }).finally(() => db.close());
  } catch {
    throw new Error('Oppskriftene kunne ikke lagres i IndexedDB. Kontroller nettleserlagring og ledig plass.');
  }
}
