/* SmartHealth District Pulse - IndexedDB Offline Storage & Reconciliation Layer */

const DB_NAME = 'SmartHealthDistrictPulseDB';
const DB_VERSION = 1;

export function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      
      // Store 1: Outbox for offline mutations queued during complete network blackouts
      if (!db.objectStoreNames.contains('mutation_outbox')) {
        const outboxStore = db.createObjectStore('mutation_outbox', { keyPath: 'id', autoIncrement: true });
        outboxStore.createIndex('timestamp', 'timestamp', { unique: false });
        outboxStore.createIndex('status', 'status', { unique: false });
      }

      // Store 2: Local cache for facilities & inventory snapshots
      if (!db.objectStoreNames.contains('local_cache')) {
        db.createObjectStore('local_cache', { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Queues a mutation (e.g. patient triage intake, drug dispense, staff attendance) into IndexedDB
 */
export async function queueOfflineMutation(mutationType, payload) {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('mutation_outbox', 'readwrite');
      const store = tx.objectStore('mutation_outbox');
      
      const record = {
        mutationType,
        payload,
        timestamp: Date.now(),
        isoTime: new Date().toISOString(),
        status: 'PENDING_RECONCILIATION'
      };

      const request = store.add(record);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Failed to queue offline mutation:', err);
    // Fallback to localStorage if IndexedDB has issues
    const fallbackList = JSON.parse(localStorage.getItem('smarthealth_offline_queue') || '[]');
    fallbackList.push({ mutationType, payload, timestamp: Date.now() });
    localStorage.setItem('smarthealth_offline_queue', JSON.stringify(fallbackList));
  }
}

/**
 * Returns all un-synced mutations from IndexedDB outbox
 */
export async function getPendingMutations() {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('mutation_outbox', 'readonly');
      const store = tx.objectStore('mutation_outbox');
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    const fallbackList = JSON.parse(localStorage.getItem('smarthealth_offline_queue') || '[]');
    return fallbackList;
  }
}

/**
 * Clears the mutation outbox once reconciled to centralized backend
 */
export async function clearPendingMutations() {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('mutation_outbox', 'readwrite');
      const store = tx.objectStore('mutation_outbox');
      const request = store.clear();
      request.onsuccess = () => {
        localStorage.removeItem('smarthealth_offline_queue');
        resolve(true);
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    localStorage.removeItem('smarthealth_offline_queue');
  }
}

/**
 * Conflict Resolution Engine: Timestamp-Based Last-Write-Wins (LWW)
 * Merges local offline updates with server state by comparing update timestamps.
 */
export function resolveConflictLastWriteWins(localMutation, serverRecord) {
  const localTime = new Date(localMutation.timestamp).getTime();
  const serverTime = new Date(serverRecord.updated_at || 0).getTime();

  if (localTime > serverTime) {
    return {
      applied: 'LOCAL_WINS',
      data: { ...serverRecord, ...localMutation.payload, updated_at: new Date(localTime).toISOString() }
    };
  } else {
    return {
      applied: 'SERVER_WINS',
      data: serverRecord
    };
  }
}
