import { ProjectSpec, StudioImageItem, StudioRecipe } from '../types/studio';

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
export async function loadAllStoredUserItems(): Promise<StudioImageItem[]> {
  let legacyItems: StudioImageItem[] = [];
  try {
    const raw = localStorage.getItem(LEGACY_LOCALSTORAGE_KEY);
    if (raw) {
      legacyItems = JSON.parse(raw) as StudioImageItem[];
    }
  } catch {
    legacyItems = [];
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
      return legacyItems;
    }

    return dbItems.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch {
    return legacyItems;
  }
}

export async function saveAllStoredUserItems(items: StudioImageItem[]): Promise<void> {
  // Behold de 4 nyeste som lettvekts sikkerhetskopi i localStorage hvis det er plass
  try {
    localStorage.setItem(LEGACY_LOCALSTORAGE_KEY, JSON.stringify(items.slice(0, 4)));
  } catch {
    // Ignorer hvis localStorage er full – IndexedDB håndterer alle bildene!
  }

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

export async function loadAllRecipes(): Promise<StudioRecipe[]> {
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
      return legacy;
    }
    return dbItems;
  } catch {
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
    localStorage.setItem(LEGACY_RECIPE_KEY, JSON.stringify(items.slice(0, 8)));
  } catch {
    // Ignorer
  }
  try {
    const db = await openRecipesDb();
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

/* ---------------------------------------------------------------------------
 * Prosjekter / Samlinger (profesjonell arbeidsflyt)
 * ------------------------------------------------------------------------- */
const PROJECT_DB = 'imagecreator_projects_db_v1';
const PROJECT_STORE = 'projects';

function openProjectsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB ikke støttet'));
      return;
    }
    const req = indexedDB.open(PROJECT_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PROJECT_STORE)) {
        db.createObjectStore(PROJECT_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Kunne ikke åpne prosjekt-base'));
  });
}

const LEGACY_PROJECT_KEY = 'imagecreator_user_projects_v1';

export async function loadAllProjects(): Promise<ProjectSpec[]> {
  try {
    const raw = localStorage.getItem(LEGACY_PROJECT_KEY);
    const legacy = raw ? (JSON.parse(raw) as ProjectSpec[]) : [];
    const db = await openProjectsDb();
    const dbItems = await new Promise<ProjectSpec[]>((resolve, reject) => {
      const tx = db.transaction(PROJECT_STORE, 'readonly');
      const store = tx.objectStore(PROJECT_STORE);
      const getAllReq = store.getAll();
      getAllReq.onsuccess = () =>
        resolve((getAllReq.result as ProjectSpec[]) || []);
      getAllReq.onerror = () => reject(getAllReq.error);
    });
    db.close();
    if (dbItems.length === 0 && legacy.length > 0) {
      await saveAllProjects(legacy);
      return legacy;
    }
    return dbItems;
  } catch {
    try {
      const raw = localStorage.getItem(LEGACY_PROJECT_KEY);
      return raw ? (JSON.parse(raw) as ProjectSpec[]) : [];
    } catch {
      return [];
    }
  }
}

export async function saveAllProjects(items: ProjectSpec[]): Promise<void> {
  try {
    localStorage.setItem(LEGACY_PROJECT_KEY, JSON.stringify(items.slice(0, 20)));
  } catch {
    // Ignorer
  }
  try {
    const db = await openProjectsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PROJECT_STORE, 'readwrite');
      const store = tx.objectStore(PROJECT_STORE);
      store.clear();
      for (const item of items) store.put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignorer
  }
}
