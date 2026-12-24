import { StudioImageItem, StudioRecipe } from '../types/studio';

const DB_NAME = 'imagecreator_studio_db_v2';
const STORE_NAME = 'gallery_items';
const LEGACY_LOCALSTORAGE_KEY = 'imagecreator_user_items_v1';

/** Innloggede brukere har egne baser, slik at flere kan dele samme nettleser. Uten konto: gammelt navn. */
export function scopedName(name: string, userId: string | null): string {
  return userId ? `${name}:${userId}` : name;
}

export function deleteDatabase(name: string): Promise<void> {
  return new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

function openGalleryDb(userId: string | null): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB ikke støttet'));
      return;
    }
    const req = indexedDB.open(scopedName(DB_NAME, userId), 1);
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
export async function loadAllStoredUserItems(userId: string | null): Promise<StudioImageItem[]> {
  let legacyItems: StudioImageItem[] = [];
  try {
    const raw = userId ? null : localStorage.getItem(LEGACY_LOCALSTORAGE_KEY);
    if (raw) {
      legacyItems = JSON.parse(raw) as StudioImageItem[];
    }
  } catch {
    legacyItems = [];
  }

  try {
    const db = await openGalleryDb(userId);
    const dbItems = await new Promise<StudioImageItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getAllReq = store.getAll();
      getAllReq.onsuccess = () => resolve((getAllReq.result as StudioImageItem[]) || []);
      getAllReq.onerror = () => reject(getAllReq.error);
    });
    db.close();

    if (dbItems.length === 0 && legacyItems.length > 0) {
      await saveAllStoredUserItems(legacyItems, userId);
      return legacyItems;
    }

    return dbItems.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch {
    return legacyItems;
  }
}

export async function saveAllStoredUserItems(items: StudioImageItem[], userId: string | null): Promise<void> {
  // Behold de 4 nyeste som lettvekts sikkerhetskopi i localStorage hvis det er plass
  try {
    if (!userId) localStorage.setItem(LEGACY_LOCALSTORAGE_KEY, JSON.stringify(items.slice(0, 4)));
  } catch {
    // Ignorer hvis localStorage er full – IndexedDB håndterer alle bildene!
  }

  try {
    const db = await openGalleryDb(userId);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignorer i privat nettlesermodus uten IndexedDB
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

export async function parseImportedStudioLibraryJson(
  file: File
): Promise<StudioImageItem[]> {
  const text = await file.text();
  const parsed = JSON.parse(text) as
    | { items?: StudioImageItem[] }
    | StudioImageItem[];
  const list = Array.isArray(parsed) ? parsed : parsed.items || [];
  return list.filter(
    (it) => it && typeof it.id === 'string' && typeof it.imageUrl === 'string'
  );
}

/* ---------------------------------------------------------------------------
 * Profesjonelle oppskriftsbibliotek (Mine oppskrifter)
 * Lagres i en egen IndexedDB-base for ubegrenset plass og rask tilgang.
 * ------------------------------------------------------------------------- */
const RECIPE_DB = 'imagecreator_recipes_db_v1';
const RECIPE_STORE = 'recipes';

function openRecipesDb(userId: string | null): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB ikke støttet'));
      return;
    }
    const req = indexedDB.open(scopedName(RECIPE_DB, userId), 1);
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

export async function loadAllRecipes(userId: string | null): Promise<StudioRecipe[]> {
  try {
    const raw = userId ? null : localStorage.getItem(LEGACY_RECIPE_KEY);
    const legacy = raw ? (JSON.parse(raw) as StudioRecipe[]) : [];
    const db = await openRecipesDb(userId);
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
      await saveAllRecipes(legacy, userId);
      return legacy;
    }
    return dbItems;
  } catch {
    try {
      const raw = userId ? null : localStorage.getItem(LEGACY_RECIPE_KEY);
      return raw ? (JSON.parse(raw) as StudioRecipe[]) : [];
    } catch {
      return [];
    }
  }
}

export async function saveAllRecipes(items: StudioRecipe[], userId: string | null): Promise<void> {
  try {
    if (!userId) localStorage.setItem(LEGACY_RECIPE_KEY, JSON.stringify(items.slice(0, 8)));
  } catch {
    // Ignorer
  }
  try {
    const db = await openRecipesDb(userId);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(RECIPE_STORE, 'readwrite');
      const store = tx.objectStore(RECIPE_STORE);
      store.clear();
      for (const item of items) store.put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignorer i privat modus
  }
}

/** Fjerner brukerens bilder og oppskrifter fra denne nettleseren. */
export async function deleteLocalLibrary(userId: string): Promise<void> {
  await Promise.all([DB_NAME, RECIPE_DB].map((name) => deleteDatabase(scopedName(name, userId))));
}
