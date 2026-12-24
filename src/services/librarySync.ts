import type { SupabaseClient } from '@supabase/supabase-js';
import { deleteDatabase, scopedName } from './storageDb';

export type LibraryKind = 'image' | 'recipe' | 'interior';
export type LibraryEntry = { id: string };

/** Felter som kan inneholde selve bildet, og som derfor lagres som filer. */
const BLOB_FIELDS: Record<LibraryKind, readonly string[]> = {
  image: ['imageUrl', 'compareBeforeUrl'],
  recipe: [],
  interior: ['photo'],
};

const BUCKET = 'library';
const STORAGE_PREFIX = 'storage:';
const PAGE = 500;

type SyncedEntry = { fingerprint: string; updatedAt: string };
export type SyncState = {
  synced: Record<string, SyncedEntry>;
  /** Slettet her, men ikke bekreftet slettet i skyen. */
  pendingDeletes: string[];
  /** Slettet for godt. Hindrer at en annen fane med gammel liste laster det opp igjen. */
  deleted: string[];
};
export const emptySyncState = (): SyncState => ({ synced: {}, pendingDeletes: [], deleted: [] });

export type RemoteVersion = { id: string; updated_at: string };
export type SyncPlan = { push: string[]; pull: string[]; removeLocal: string[]; removeRemote: string[] };

/**
 * Sammenligner nettleseren med skyen. Noe som bare mangler lokalt hentes ned igjen;
 * bare en uttrykkelig sletting (pendingDeletes) fjerner noe fra skyen.
 */
export function planSync(
  local: ReadonlyMap<string, string>,
  remote: readonly RemoteVersion[],
  state: SyncState
): SyncPlan {
  const plan: SyncPlan = { push: [], pull: [], removeLocal: [], removeRemote: [...state.pendingDeletes] };
  const gone = new Set([...state.pendingDeletes, ...state.deleted]);
  const remoteIds = new Set(remote.map((r) => r.id));

  for (const [id, fingerprint] of local) {
    const known = state.synced[id];
    if (gone.has(id)) plan.removeLocal.push(id);
    else if (!remoteIds.has(id)) (known ? plan.removeLocal : plan.push).push(id);
    else if (known && known.fingerprint !== fingerprint) plan.push.push(id);
  }
  for (const { id, updated_at } of remote) {
    if (gone.has(id) || plan.push.includes(id)) continue;
    if (!local.has(id) || state.synced[id]?.updatedAt !== updated_at) plan.pull.push(id);
  }
  return plan;
}

/** Billig endringssjekk: lange data-URL-er representeres med lengde og utdrag. */
export function fingerprint(entry: unknown): string {
  const text = JSON.stringify(entry, (_key, value: unknown) => {
    if (typeof value === 'string' && value.length > 4096 && value.startsWith('data:')) {
      const mid = value.length >> 1;
      return `${value.length}:${value.slice(0, 64)}${value.slice(mid, mid + 256)}${value.slice(-256)}`;
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
    }
    return value;
  });
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
  return `${text.length}-${hash.toString(36)}`;
}

const STATE_STORE = 'state';
const stateDbName = (userId: string) => scopedName('imagecreator_sync_v1', userId);

/** Leser og skriver i samme transaksjon, slik at to faner ikke overskriver hverandre. */
async function updateState(userId: string, kind: LibraryKind, change: (state: SyncState) => void): Promise<SyncState> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(stateDbName(userId), 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STATE_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Kunne ikke åpne synkroniseringsloggen'));
  });
  try {
    return await new Promise<SyncState>((resolve, reject) => {
      const tx = db.transaction(STATE_STORE, 'readwrite');
      const store = tx.objectStore(STATE_STORE);
      const get = store.get(kind);
      let state = emptySyncState();
      get.onsuccess = () => {
        state = (get.result as SyncState | undefined) ?? state;
        change(state);
        store.put(state, kind);
      };
      tx.oncomplete = () => resolve(state);
      tx.onerror = () => reject(tx.error ?? new Error('Kunne ikke lagre synkroniseringsloggen'));
      tx.onabort = () => reject(tx.error ?? new Error('Kunne ikke lagre synkroniseringsloggen'));
    });
  } finally {
    db.close();
  }
}

export async function markDeleted(userId: string, kind: LibraryKind, id: string): Promise<void> {
  await updateState(userId, kind, (s) => {
    if (!s.pendingDeletes.includes(id)) s.pendingDeletes.push(id);
  });
}
/** Brukeren har selv lagt elementene tilbake (import av sikkerhetskopi). */
export async function forgetDeleted(userId: string, kind: LibraryKind, ids: string[]): Promise<void> {
  await updateState(userId, kind, (s) => {
    s.pendingDeletes = s.pendingDeletes.filter((id) => !ids.includes(id));
    s.deleted = s.deleted.filter((id) => !ids.includes(id));
    for (const id of ids) delete s.synced[id];
  });
}
export const clearSyncState = (userId: string): Promise<void> => deleteDatabase(stateDbName(userId));

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/avif': 'avif', 'image/gif': 'gif',
};

async function readBlob(source: string): Promise<Blob | null> {
  if (/^(data|blob):/.test(source)) return (await fetch(source)).blob();
  if (!/^https?:/.test(source)) return null; // appens egne eksempelbilder
  try {
    const res = await fetch(source);
    const blob = res.ok ? await res.blob() : null;
    return blob && EXTENSIONS[blob.type] ? blob : null; // utløpt lenke gir ofte en feilside
  } catch {
    return null; // leverandøren tillater ikke henting; behold lenken
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('Kunne ikke lese bildet'));
    reader.readAsDataURL(blob);
  });
}

function check(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

async function listRemote(client: SupabaseClient, userId: string, kind: LibraryKind): Promise<RemoteVersion[]> {
  const all: RemoteVersion[] = [];
  let after = '';
  for (;;) {
    const { data, error } = await client
      .from('library_entries').select('id, updated_at').eq('user_id', userId).eq('kind', kind).gt('id', after).order('id').limit(PAGE);
    check(error);
    const rows = (data ?? []) as RemoteVersion[];
    all.push(...rows);
    // Serveren kan ha lavere radgrense enn PAGE, så bare en tom side betyr slutt.
    if (rows.length === 0) return all;
    after = rows[rows.length - 1].id;
  }
}

async function pushEntry(client: SupabaseClient, userId: string, kind: LibraryKind, entry: LibraryEntry): Promise<string> {
  const data: Record<string, unknown> = { ...entry };
  const blobs: string[] = [];
  for (const field of BLOB_FIELDS[kind]) {
    const source = data[field];
    if (typeof source !== 'string') continue;
    const blob = await readBlob(source);
    if (!blob) continue;
    const ext = EXTENSIONS[blob.type];
    if (!ext) throw new Error(`Bildeformatet ${blob.type || 'ukjent'} kan ikke lagres i skyen`);
    const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
    const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    const path = `${userId}/${hash}.${ext}`;
    const { error } = await client.storage.from(BUCKET).upload(path, blob, { contentType: blob.type });
    // Filnavnet er innholdets hash: finnes den, er bildet allerede lastet opp.
    if (error && !/already exists/i.test(error.message)) throw new Error(error.message);
    data[field] = STORAGE_PREFIX + path;
    blobs.push(path);
  }
  const { data: row, error } = await client
    .from('library_entries').upsert({ user_id: userId, kind, id: entry.id, data, blobs }).select('updated_at').single();
  check(error);
  return (row as { updated_at: string }).updated_at;
}

async function pullEntry<T extends LibraryEntry>(client: SupabaseClient, userId: string, kind: LibraryKind, id: string): Promise<{ entry: T; updatedAt: string } | null> {
  const { data: row, error } = await client
    .from('library_entries').select('data, updated_at').eq('user_id', userId).eq('kind', kind).eq('id', id).maybeSingle();
  check(error);
  if (!row) return null;
  const data = { ...(row.data as Record<string, unknown>) };
  for (const field of BLOB_FIELDS[kind]) {
    const source = data[field];
    if (typeof source !== 'string' || !source.startsWith(STORAGE_PREFIX)) continue;
    const { data: blob, error: downloadError } = await client.storage.from(BUCKET).download(source.slice(STORAGE_PREFIX.length));
    check(downloadError);
    data[field] = await blobToDataUrl(blob!);
  }
  return { entry: data as T, updatedAt: row.updated_at as string };
}

async function removeEntry(client: SupabaseClient, userId: string, kind: LibraryKind, id: string): Promise<void> {
  const { data, error } = await client.from('library_entries').delete().eq('user_id', userId).eq('kind', kind).eq('id', id).select('blobs');
  check(error);
  // En redigert kopi kan peke på samme fil som originalen, så slett bare filer ingen bruker lenger.
  for (const path of new Set((data ?? []).flatMap((row) => row.blobs as string[]))) {
    const { count, error: countError } = await client
      .from('library_entries').select('id', { count: 'exact', head: true }).eq('user_id', userId).contains('blobs', [path]);
    check(countError);
    if (count === 0) check((await client.storage.from(BUCKET).remove([path])).error);
  }
}

export interface LocalLibrary<T extends LibraryEntry> {
  read(): Promise<T[]> | T[];
  /** `unchanged` er false hvis elementet er endret lokalt etter at synkroniseringen startet. */
  put(entry: T, unchanged: (current: T | undefined) => boolean): Promise<void> | void;
  remove(id: string): Promise<void> | void;
}

/** Synkroniserer én type. Ett element som feiler stopper ikke resten; feilene returneres. */
export async function syncLibrary<T extends LibraryEntry>(
  client: SupabaseClient, userId: string, kind: LibraryKind, local: LocalLibrary<T>
): Promise<string[]> {
  const remote = await listRemote(client, userId, kind);
  const entries = new Map((await local.read()).map((e) => [e.id, e]));
  const prints = new Map([...entries].map(([id, e]) => [id, fingerprint(e)]));
  const plan = planSync(prints, remote, await updateState(userId, kind, () => {}));
  const errors: string[] = [];
  const attempt = async (work: () => Promise<void>) => {
    try { await work(); } catch (err) { errors.push(err instanceof Error ? err.message : String(err)); }
  };

  for (const id of plan.removeRemote) {
    await attempt(async () => {
      await removeEntry(client, userId, kind, id);
      await updateState(userId, kind, (s) => {
        delete s.synced[id];
        // Angret mens slettingen pågikk: la elementet bli lastet opp igjen.
        if (!s.pendingDeletes.includes(id)) return;
        s.pendingDeletes = s.pendingDeletes.filter((x) => x !== id);
        s.deleted = [...s.deleted.filter((x) => x !== id), id].slice(-1000);
      });
    });
  }
  for (const id of plan.removeLocal) await attempt(async () => { await local.remove(id); });
  for (const id of plan.push) {
    await attempt(async () => {
      const updatedAt = await pushEntry(client, userId, kind, entries.get(id)!);
      await updateState(userId, kind, (s) => { s.synced[id] = { fingerprint: prints.get(id)!, updatedAt }; });
    });
  }
  for (const id of plan.pull) {
    await attempt(async () => {
      const pulled = await pullEntry<T>(client, userId, kind, id);
      if (!pulled) return;
      const before = prints.get(id);
      await local.put(pulled.entry, (current) => (current ? fingerprint(current) : undefined) === before);
      await updateState(userId, kind, (s) => {
        s.synced[id] = { fingerprint: fingerprint(pulled.entry), updatedAt: pulled.updatedAt };
      });
    });
  }
  return errors;
}

/** Sletter filer, rader og selve kontoen. */
export async function deleteAccount(client: SupabaseClient, userId: string): Promise<void> {
  for (;;) {
    const { data, error } = await client.storage.from(BUCKET).list(userId, { limit: 100 });
    check(error);
    if (!data?.length) break;
    const { data: removed, error: removeError } = await client.storage.from(BUCKET).remove(data.map((f) => `${userId}/${f.name}`));
    check(removeError);
    if (!removed?.length) throw new Error('Kunne ikke slette bildefilene');
  }
  check((await client.rpc('delete_my_account')).error);
}
