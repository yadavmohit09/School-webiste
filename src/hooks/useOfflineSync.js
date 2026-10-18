import { useState, useEffect, useCallback } from 'react';
import { getPendingMutations, clearPendingMutations } from '../utils/offlineDb';

export function useOfflineSync(onReconcileMutations) {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [isSimulatedOffline, setIsSimulatedOffline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);

  const effectiveOnline = isOnline && !isSimulatedOffline;

  // Refresh count of un-synced items
  const refreshPendingCount = useCallback(async () => {
    try {
      const items = await getPendingMutations();
      setPendingCount(items.length);
    } catch (e) {
      setPendingCount(0);
    }
  }, []);

  // Sync execution
  const syncNow = useCallback(async () => {
    if (!effectiveOnline || isSyncing) return;

    setIsSyncing(true);
    try {
      const items = await getPendingMutations();
      if (items.length > 0) {
        if (onReconcileMutations) {
          onReconcileMutations(items);
        }
        await clearPendingMutations();
      }
      setLastSyncTime(new Date().toLocaleTimeString());
      await refreshPendingCount();
    } catch (err) {
      console.error('Reconciliation failed:', err);
    } finally {
      setIsSyncing(false);
    }
  }, [effectiveOnline, isSyncing, onReconcileMutations, refreshPendingCount]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Auto-trigger reconciliation when connectivity resumes
      syncNow();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Listen to Service Worker message
    const handleSwMessage = (event) => {
      if (event.data && event.data.type === 'BACKGROUND_SYNC_TRIGGERED') {
        syncNow();
      }
    };
    navigator.serviceWorker?.addEventListener('message', handleSwMessage);

    refreshPendingCount();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      navigator.serviceWorker?.removeEventListener('message', handleSwMessage);
    };
  }, [refreshPendingCount, syncNow]);

  // Request Background Sync via Service Worker if supported
  const requestBackgroundSync = useCallback(async () => {
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
      try {
        const registration = await navigator.serviceWorker.ready;
        await registration.sync.register('sync-clinic-telemetry');
      } catch (err) {
        console.warn('Background Sync registration skipped:', err);
      }
    }
  }, []);

  const toggleSimulateOffline = () => {
    setIsSimulatedOffline((prev) => {
      const nextState = !prev;
      if (!nextState) {
        // Just went back online
        setTimeout(() => syncNow(), 300);
      }
      return nextState;
    });
  };

  return {
    isOnline: effectiveOnline,
    isRealOnline: isOnline,
    isSimulatedOffline,
    pendingCount,
    isSyncing,
    lastSyncTime,
    syncNow,
    refreshPendingCount,
    toggleSimulateOffline,
    requestBackgroundSync
  };
}
