import { listInteriorProjects, saveInteriorProject, deleteInteriorProject } from './interiorProjects';
import { loadAllRecipes, loadAllStoredUserItems, saveAllRecipes, saveAllStoredUserItems, scopedName } from './storageDb';

export const STORAGE_KEYS_KEY = 'imagecreator_api_keys_v1';
export const STORAGE_SPENT_KEY = 'imagecreator_spent_nok_v1';

const HAS_KEY_RE = /"(\w+Key|hfToken|accessPin)":"[^"]/;

/** Om det ligger nøkler her fra før innlogging, og kontoen ikke har egne i denne nettleseren. */
export function hasGuestKeysToMove(userId: string): boolean {
  const guest = localStorage.getItem(STORAGE_KEYS_KEY) ?? '';
  const own = localStorage.getItem(scopedName(STORAGE_KEYS_KEY, userId)) ?? '';
  return HAS_KEY_RE.test(guest) && !HAS_KEY_RE.test(own);
}

/** Innhold laget i denne nettleseren uten å være innlogget. */
export async function countGuestLibrary(): Promise<{ images: number; recipes: number; projects: number }> {
  const [images, recipes, projects] = await Promise.all([
    loadAllStoredUserItems(null), loadAllRecipes(null), listInteriorProjects(null).catch(() => []),
  ]);
  return { images: images.length, recipes: recipes.length, projects: projects.length };
}

function merge<T extends { id: string }>(own: T[], guest: T[]): T[] {
  const ids = new Set(own.map((x) => x.id));
  return [...own, ...guest.filter((x) => !ids.has(x.id))];
}

/** Flytter alt til brukerens del av nettleseren. Originalen slettes først når kopien er lest tilbake. */
export async function moveGuestLibrary(userId: string): Promise<void> {
  const failed = new Error('Kunne ikke flytte alt. Originalene ligger fortsatt i nettleseren.');
  const ensure = (saved: { id: string }[], wanted: { id: string }[]) => {
    const ids = new Set(saved.map((x) => x.id));
    if (!wanted.every((x) => ids.has(x.id))) throw failed;
  };

  const images = await loadAllStoredUserItems(null);
  if (images.length) {
    await saveAllStoredUserItems(merge(await loadAllStoredUserItems(userId), images), userId);
    ensure(await loadAllStoredUserItems(userId), images);
    await saveAllStoredUserItems([], null);
  }
  const recipes = await loadAllRecipes(null);
  if (recipes.length) {
    await saveAllRecipes(merge(await loadAllRecipes(userId), recipes), userId);
    ensure(await loadAllRecipes(userId), recipes);
    await saveAllRecipes([], null);
  }
  for (const project of await listInteriorProjects(null)) {
    await saveInteriorProject(project, userId);
    await deleteInteriorProject(project.id, null);
  }
  // API-nøkler og forbruk følger med hvis kontoen ikke har egne i denne nettleseren.
  for (const key of [STORAGE_KEYS_KEY, STORAGE_SPENT_KEY]) {
    const guest = localStorage.getItem(key);
    const own = localStorage.getItem(scopedName(key, userId));
    const ownIsEmpty = !own || own === '0' || !HAS_KEY_RE.test(own) && key === STORAGE_KEYS_KEY;
    if (guest && ownIsEmpty) {
      localStorage.setItem(scopedName(key, userId), guest);
      localStorage.removeItem(key);
    }
  }
}
