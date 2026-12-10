/**
 * Optional, device-only storage of the customer's try-on photo (IndexedDB).
 * Only used when the customer ticks "Remember my photo on this device".
 * Nothing here ever leaves the browser except when a try-on is requested.
 */
const DB = "aparna-tryon";
const STORE = "photos";
const KEY = "me";

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  try {
    const db = await open();
    return await new Promise<T>((res, rej) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
  } catch {
    return null;
  }
}

export const loadSavedPhoto = () => tx<string>("readonly", (s) => s.get(KEY) as IDBRequest<string>);
export const savePhoto = (dataUrl: string) => tx("readwrite", (s) => s.put(dataUrl, KEY));
export const clearSavedPhoto = () => tx("readwrite", (s) => s.delete(KEY));
