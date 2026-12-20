import {useCallback, useEffect, useRef, useState} from 'react';
import {registerSW} from 'virtual:pwa-register';

export type AutoUpdateStatus = 'idle' | 'checking' | 'up-to-date' | 'updating' | 'offline';

const RELOAD_GUARD_KEY = 'haydi3d_sw_reloaded_at';

function canSafelyAutoReload(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || '0');
    return Date.now() - last > 12_000;
  } catch {
    return true;
  }
}

function markReloadedNow() {
  try {
    sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
  } catch {
    // Ignore storage quota errors
  }
}

export function useAutoUpdate() {
  const [status, setStatus] = useState<AutoUpdateStatus>('idle');
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const updateFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const refreshingRef = useRef(false);

  const applyUpdateNow = useCallback(() => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setStatus('updating');
    setUpdateAvailable(true);
    markReloadedNow();

    if (updateFnRef.current) {
      updateFnRef.current(true).catch(() => {
        window.location.reload();
      });
    } else {
      window.location.reload();
    }
  }, []);

  const checkForUpdate = useCallback(async (manual = false) => {
    if (!navigator.onLine) {
      setStatus('offline');
      return false;
    }
    if (manual) {
      setStatus('checking');
    }
    try {
      const reg =
        registrationRef.current || (await navigator.serviceWorker?.getRegistration());
      if (reg) {
        registrationRef.current = reg;
        await reg.update();
        setLastCheckedAt(Date.now());
        if (reg.waiting || reg.installing) {
          setUpdateAvailable(true);
          setStatus('updating');
          return true;
        }
      }
      setLastCheckedAt(Date.now());
      if (manual) {
        setStatus('up-to-date');
      }
      return false;
    } catch {
      if (manual) {
        setStatus('idle');
      }
      return false;
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      checkForUpdate(false);
    };
    const handleOffline = () => {
      setIsOnline(false);
      setStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [checkForUpdate]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    let intervalId: number | null = null;
    let reloadTimerId: number | null = null;

    const triggerAutoApply = () => {
      if (!canSafelyAutoReload() || refreshingRef.current) return;
      setUpdateAvailable(true);
      setStatus('updating');
      reloadTimerId = window.setTimeout(() => {
        applyUpdateNow();
      }, 1600);
    };

    const updateSW = registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        registrationRef.current = registration;
        setLastCheckedAt(Date.now());

        // Check immediately when app opens
        registration.update().catch(() => {});

        // Periodic check every 10 minutes while open
        intervalId = window.setInterval(() => {
          if (navigator.onLine) {
            registration.update().catch(() => {});
          }
        }, 10 * 60 * 1000);
      },
      onNeedRefresh() {
        triggerAutoApply();
      },
      onOfflineReady() {
        setLastCheckedAt(Date.now());
      },
      onRegisterError() {
        // Ignore dev/iframe SW registration limitations silently
      },
    });

    updateFnRef.current = updateSW;

    const handleControllerChange = () => {
      if (!canSafelyAutoReload() || refreshingRef.current) return;
      refreshingRef.current = true;
      markReloadedNow();
      setUpdateAvailable(true);
      setStatus('updating');
      window.setTimeout(() => {
        window.location.reload();
      }, 1200);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        checkForUpdate(false);
      }
    };

    const handleFocus = () => {
      if (navigator.onLine) {
        checkForUpdate(false);
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      if (intervalId !== null) window.clearInterval(intervalId);
      if (reloadTimerId !== null) window.clearTimeout(reloadTimerId);
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [applyUpdateNow, checkForUpdate]);

  return {
    status,
    updateAvailable,
    isOnline,
    lastCheckedAt,
    checkForUpdate,
    applyUpdateNow,
  };
}
