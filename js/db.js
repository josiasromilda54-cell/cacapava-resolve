// Camada de persistência local (IndexedDB) do Caçapava Resolve

const DB_NAME = "cacapava-resolve";
const DB_VERSION = 1;
const STORE_POSTS = "posts";
const STORE_SETTINGS = "settings";

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_POSTS)) {
        db.createObjectStore(STORE_POSTS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(store, mode, fn) {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tr = db.transaction(store, mode);
        const os = tr.objectStore(store);
        let result;
        try {
          result = fn(os);
        } catch (err) {
          reject(err);
          return;
        }
        tr.oncomplete = () => resolve(result);
        tr.onerror = () => reject(tr.error);
        tr.onabort = () => reject(tr.error || new Error("Transação cancelada"));
      })
  );
}

export const db = {
  async allPosts() {
    const res = await tx(STORE_POSTS, "readonly", (os) => os.getAll());
    return (res?.result || []).sort((a, b) => b.createdAt - a.createdAt);
  },
  async putPost(post) {
    await tx(STORE_POSTS, "readwrite", (os) => os.put(post));
    return post;
  },
  async deletePost(id) {
    await tx(STORE_POSTS, "readwrite", (os) => os.delete(id));
  },
  async clearPosts() {
    await tx(STORE_POSTS, "readwrite", (os) => os.clear());
  },
  async getSetting(key) {
    const res = await tx(STORE_SETTINGS, "readonly", (os) => os.get(key));
    return res?.result;
  },
  async setSetting(key, value) {
    await tx(STORE_SETTINGS, "readwrite", (os) => os.put(value, key));
  },
};
