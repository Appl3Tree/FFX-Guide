import { useEffect, useRef, useState } from 'react';

export type WakeLockStatus = 'idle' | 'active' | 'unsupported' | 'error';

export interface UseWakeLockResult {
  status: WakeLockStatus;
  supported: boolean;
  error: string | null;
}

function formatWakeLockError(err: unknown): string {
  if (err instanceof Error && err.name === 'NotAllowedError') {
    return 'Screen wake lock was blocked by your browser or battery-saver settings.';
  }
  return 'Could not keep the screen awake on this device.';
}

export function useWakeLock(enabled: boolean): UseWakeLockResult {
  const supported =
    typeof navigator !== 'undefined' &&
    typeof navigator.wakeLock?.request === 'function';
  const [status, setStatus] = useState<WakeLockStatus>(() =>
    supported ? 'idle' : 'unsupported',
  );
  const [error, setError] = useState<string | null>(null);

  const sentinelRef = useRef<WakeLockSentinel | null>(null);
  const releaseListenerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const releaseCurrent = async () => {
      const sentinel = sentinelRef.current;
      const listener = releaseListenerRef.current;
      sentinelRef.current = null;
      releaseListenerRef.current = null;

      if (sentinel) {
        if (listener) {
          sentinel.removeEventListener('release', listener);
        }
        if (!sentinel.released) {
          try {
            await sentinel.release();
          } catch {
            // Ignore release failures when tab is closing or lock already dropped
          }
        }
      }
    };

    if (!supported) {
      setStatus('unsupported');
      setError(null);
      return;
    }

    if (!enabled) {
      setStatus('idle');
      setError(null);
      void releaseCurrent();
      return;
    }

    let cancelled = false;
    let acquiring = false;

    const acquire = async () => {
      if (cancelled || acquiring) return;
      if (
        typeof document !== 'undefined' &&
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      if (sentinelRef.current && !sentinelRef.current.released) {
        setStatus('active');
        setError(null);
        return;
      }

      acquiring = true;
      try {
        const sentinel = await navigator.wakeLock?.request('screen');
        if (!sentinel) {
          if (!cancelled) {
            setStatus('unsupported');
            setError(null);
          }
          return;
        }

        if (cancelled || (sentinelRef.current && !sentinelRef.current.released)) {
          try {
            await sentinel.release();
          } catch {
            // Ignore cleanup failure
          }
          return;
        }

        const handleRelease = () => {
          if (sentinelRef.current === sentinel) {
            sentinelRef.current = null;
            releaseListenerRef.current = null;
          }
          if (!cancelled) {
            setStatus('idle');
          }
        };

        sentinel.addEventListener('release', handleRelease);
        sentinelRef.current = sentinel;
        releaseListenerRef.current = handleRelease;
        setStatus('active');
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setError(formatWakeLockError(err));
        }
      } finally {
        acquiring = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void acquire();
      }
    };

    void acquire();

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      cancelled = true;
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      void releaseCurrent();
    };
  }, [enabled, supported]);

  return { status, supported, error };
}
