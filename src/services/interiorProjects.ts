import type { InteriorBrief } from './interiorBrief';

export interface InteriorProject extends InteriorBrief {
  id: string;
  name: string;
  photo: string | null;
  updatedAt: string;
}

const DB_NAME = 'imagecreator_interior_projects_v1';
const STORE = 'projects';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Lokal prosjektlagring er ikke tilgjengelig.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Kunne ikke åpne prosjektlagring.'));
    request.onblocked = () => reject(new Error('Prosjektlagringen er blokkert i en annen fane.'));
  });
}

async function transaction<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = operation(tx.objectStore(STORE));
      let value: T;
      request.onsuccess = () => {
        value = request.result;
      };
      request.onerror = () => reject(request.error ?? new Error('Prosjektoperasjonen feilet.'));
      tx.oncomplete = () => resolve(value);
      tx.onerror = () => reject(tx.error ?? new Error('Kunne ikke lagre prosjektet.'));
      tx.onabort = () => reject(tx.error ?? new Error('Prosjektoperasjonen ble avbrutt.'));
    });
  } finally {
    db.close();
  }
}

export async function listInteriorProjects(): Promise<InteriorProject[]> {
  const projects = await transaction<InteriorProject[]>('readonly', (store) => store.getAll());
  return projects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
export async function saveInteriorProject(project: InteriorProject): Promise<void> {
  await transaction<IDBValidKey>('readwrite', (store) => store.put(project));
}
export async function deleteInteriorProject(id: string): Promise<void> {
  await transaction<undefined>('readwrite', (store) => store.delete(id) as IDBRequest<undefined>);
}
