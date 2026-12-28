import { useEffect, useState } from 'react';

interface WakeLockState {
  supported: boolean;
  active: boolean;
  error: string | null;
}

export function useWakeLock(enabled: boolean): WakeLockState {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supported || !enabled) {
      setActive(false);
      setError(null);
      return;
    }

    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const acquire = async () => {
      if (cancelled || document.visibilityState !== 'visible') return;
      try {
        sentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          await sentinel.release();
          return;
        }
        setActive(true);
        setError(null);
        sentinel.addEventListener('release', () => {
          if (!cancelled) setActive(false);
        });
      } catch (err) {
        if (!cancelled) {
          setActive(false);
          setError(err instanceof Error ? err.message : 'No se pudo activar Screen Wake Lock');
        }
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && enabled) {
        acquire();
      }
    };

    acquire();
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (sentinel) {
        sentinel.release().catch(() => {});
      }
      setActive(false);
    };
  }, [enabled, supported]);

  return { supported, active, error };
}
