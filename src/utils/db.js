const DB_NAME = 'promptcam-db'
const DB_VERSION = 1

const STORES = {
  SCRIPTS: 'scripts',
  SETTINGS: 'settings',
  RECORDINGS: 'recordings',
}

let dbPromise = null

function openDB() {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null)
  }
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION)

      request.onupgradeneeded = (event) => {
        const db = event.target.result
        if (!db.objectStoreNames.contains(STORES.SCRIPTS)) {
          db.createObjectStore(STORES.SCRIPTS, { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
          db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' })
        }
        if (!db.objectStoreNames.contains(STORES.RECORDINGS)) {
          db.createObjectStore(STORES.RECORDINGS, { keyPath: 'id' })
        }
      }

      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })

  return dbPromise
}

async function withStore(storeName, mode, operation) {
  const db = await openDB()
  if (!db) return null
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, mode)
      const store = tx.objectStore(storeName)
      const req = operation(store)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

export async function getAllScripts() {
  const items = await withStore(STORES.SCRIPTS, 'readonly', (s) => s.getAll())
  if (!Array.isArray(items)) return []
  return items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
}

export async function saveScript(scriptObj) {
  return withStore(STORES.SCRIPTS, 'readwrite', (s) =>
    s.put({
      ...scriptObj,
      updatedAt: Date.now(),
    })
  )
}

export async function deleteScript(id) {
  return withStore(STORES.SCRIPTS, 'readwrite', (s) => s.delete(id))
}

export async function getSetting(key, fallback = null) {
  const record = await withStore(STORES.SETTINGS, 'readonly', (s) => s.get(key))
  return record && 'value' in record ? record.value : fallback
}

export async function setSetting(key, value) {
  return withStore(STORES.SETTINGS, 'readwrite', (s) => s.put({ key, value }))
}

export async function getAllRecordings() {
  const items = await withStore(STORES.RECORDINGS, 'readonly', (s) => s.getAll())
  if (!Array.isArray(items)) return []
  return items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
}

export async function saveRecordingToDB(recordingObj) {
  return withStore(STORES.RECORDINGS, 'readwrite', (s) => s.put(recordingObj))
}

export async function deleteRecordingFromDB(id) {
  return withStore(STORES.RECORDINGS, 'readwrite', (s) => s.delete(id))
}
