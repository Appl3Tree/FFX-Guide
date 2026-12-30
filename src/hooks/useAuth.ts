import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  firebaseEnabled,
  loadFirebaseClients,
  type FirebaseClients,
} from '../lib/firebase';

export const SHARED_SSO_HINT_KEY = 'ff-guides:sso';
export const CLOUD_SESSION_HINT_KEY = 'ff10Guide.cloudSessionHint.v1';

export function readCloudSessionHint(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return (
      window.localStorage.getItem(SHARED_SSO_HINT_KEY) ??
      window.localStorage.getItem(CLOUD_SESSION_HINT_KEY)
    );
  } catch {
    return null;
  }
}

export function writeCloudSessionHint(signedIn: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (signedIn) {
      window.localStorage.setItem(SHARED_SSO_HINT_KEY, '1');
      window.localStorage.setItem(CLOUD_SESSION_HINT_KEY, '1');
    } else {
      window.localStorage.removeItem(SHARED_SSO_HINT_KEY);
      window.localStorage.removeItem(CLOUD_SESSION_HINT_KEY);
    }
  } catch {
    // Ignore restricted storage access
  }
}

export function hasOriginAuthArtifactInLocalStorage(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.localStorage.getItem(SHARED_SSO_HINT_KEY) === '1') {
      return true;
    }
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (
        key &&
        (key.startsWith('firebase:authUser:') ||
          (key.endsWith('.cloudSessionHint.v1') &&
            window.localStorage.getItem(key) === '1'))
      ) {
        return true;
      }
    }
  } catch {
    // Ignore restricted storage access
  }
  return false;
}

export async function shouldAutoBootFirebase(): Promise<boolean> {
  if (!firebaseEnabled) return false;
  if (readCloudSessionHint() === '1' || hasOriginAuthArtifactInLocalStorage()) {
    return true;
  }
  if (typeof indexedDB !== 'undefined') {
    if (typeof indexedDB.databases === 'function') {
      try {
        const dbs = await indexedDB.databases();
        return dbs.some((db) => db?.name === 'firebaseLocalStorageDb');
      } catch {
        return false;
      }
    }
    return false;
  }
  return false;
}

function getErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String(err.code ?? '');
  }
  return '';
}

export function formatAuthError(err: unknown, fallback: string): string {
  switch (getErrorCode(err)) {
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Allow popups for this site and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in was canceled before completing.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email or password did not match an account.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Choose a stronger password with at least 6 characters.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a moment before trying again.';
    case 'auth/network-request-failed':
      return 'Could not reach the sign-in service. Check your connection and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled right now.';
    default:
      return fallback;
  }
}

export function formatSyncError(err: unknown, fallback: string): string {
  switch (getErrorCode(err)) {
    case 'permission-denied':
      return 'Could not sync your progress right now. Try signing in again or exporting a backup.';
    case 'unauthenticated':
      return 'Your session expired. Sign in again to resume cloud sync.';
    case 'unavailable':
    case 'deadline-exceeded':
      return 'Cloud sync is temporarily unavailable. Your progress is still saved on this device.';
    case 'resource-exhausted':
      return 'Cloud sync is temporarily busy. Your progress is still saved on this device.';
    case 'aborted':
    case 'failed-precondition':
      return 'Your progress was updated on another device. Try syncing again.';
    default:
      return fallback;
  }
}

export interface UseAuthOptions {
  onAuthStateChange?: (nextUser: User | null, clients: FirebaseClients) => void;
  onBootError?: (err: unknown) => void;
  beforeSignOut?: () => Promise<void>;
}

export interface UseAuthResult {
  user: User | null;
  firebaseEnabled: boolean;
  authError: string | null;
  clearAuthError: () => void;
  ensureAuthListener: () => Promise<FirebaseClients | null>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  createAccount: (email: string, password: string) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  signOutUser: () => Promise<void>;
}

export function useAuth(options: UseAuthOptions = {}): UseAuthResult {
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const authUnsubscribeRef = useRef<(() => void) | null>(null);
  const authBootPromiseRef = useRef<Promise<FirebaseClients | null> | null>(null);
  const onAuthStateChangeRef = useRef(options.onAuthStateChange);
  const onBootErrorRef = useRef(options.onBootError);
  const beforeSignOutRef = useRef(options.beforeSignOut);

  onAuthStateChangeRef.current = options.onAuthStateChange;
  onBootErrorRef.current = options.onBootError;
  beforeSignOutRef.current = options.beforeSignOut;

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const ensureAuthListener = useCallback(async (): Promise<FirebaseClients | null> => {
    if (!firebaseEnabled) {
      return null;
    }

    if (!authBootPromiseRef.current) {
      authBootPromiseRef.current = loadFirebaseClients()
        .then((clients) => {
          if (!mountedRef.current || !clients) {
            return null;
          }

          if (!authUnsubscribeRef.current) {
            const { auth, authModule } = clients;
            authUnsubscribeRef.current = authModule.onAuthStateChanged(
              auth,
              (nextUser) => {
                if (!mountedRef.current) return;
                writeCloudSessionHint(Boolean(nextUser));
                setUser(nextUser);
                setAuthError(null);
                onAuthStateChangeRef.current?.(nextUser, clients);
              },
            );
          }

          return clients;
        })
        .catch((err) => {
          authBootPromiseRef.current = null;
          throw err;
        });
    }

    return authBootPromiseRef.current;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    if (!firebaseEnabled) {
      return () => {
        mountedRef.current = false;
      };
    }

    void shouldAutoBootFirebase().then((shouldBoot) => {
      if (!shouldBoot || !mountedRef.current) return;
      return ensureAuthListener().catch((err) => {
        if (!mountedRef.current) return;
        const message = formatSyncError(
          err,
          'Could not reach cloud sync right now. Your progress is still saved on this device.',
        );
        setAuthError(message);
        onBootErrorRef.current?.(err);
      });
    });

    return () => {
      mountedRef.current = false;
      authUnsubscribeRef.current?.();
      authUnsubscribeRef.current = null;
      authBootPromiseRef.current = null;
    };
  }, [ensureAuthListener]);

  // Shared Suite SSO cross-tab listener (`ff-guides:sso` + guide-scoped session hint)
  useEffect(() => {
    if (
      !firebaseEnabled ||
      typeof window === 'undefined' ||
      typeof window.addEventListener !== 'function'
    ) {
      return;
    }

    const onStorage = (event: StorageEvent) => {
      if (
        (event.key === SHARED_SSO_HINT_KEY || event.key === CLOUD_SESSION_HINT_KEY) &&
        event.newValue === '1' &&
        !authUnsubscribeRef.current
      ) {
        void ensureAuthListener().catch(() => undefined);
      }
    };

    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
    };
  }, [ensureAuthListener]);

  const requireClients = useCallback(async (): Promise<FirebaseClients> => {
    if (!firebaseEnabled) {
      const msg =
        'Cloud sync is not configured in this build. Your progress is saved on this device.';
      setAuthError(msg);
      throw new Error(msg);
    }
    try {
      const clients = await ensureAuthListener();
      if (!clients) {
        const msg =
          'Cloud sync is not configured in this build. Your progress is saved on this device.';
        setAuthError(msg);
        throw new Error(msg);
      }
      return clients;
    } catch (err) {
      const message = formatAuthError(
        err,
        'Could not reach the sign-in service. Check your connection and try again.',
      );
      setAuthError(message);
      throw new Error(message);
    }
  }, [ensureAuthListener]);

  const signInWithGoogle = useCallback(async (): Promise<void> => {
    const { auth: authClient, googleProvider: provider, authModule } =
      await requireClients();
    setAuthError(null);
    try {
      await authModule.signInWithPopup(authClient, provider);
    } catch (err) {
      const message = formatAuthError(
        err,
        'Could not complete Google sign-in. Please try again.',
      );
      setAuthError(message);
      throw new Error(message);
    }
  }, [requireClients]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<void> => {
      const { auth: authClient, authModule } = await requireClients();
      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) {
        const msg = 'Enter both your email address and password.';
        setAuthError(msg);
        throw new Error(msg);
      }
      setAuthError(null);
      try {
        await authModule.signInWithEmailAndPassword(
          authClient,
          trimmedEmail,
          password,
        );
      } catch (err) {
        const message = formatAuthError(
          err,
          'Could not sign in with that email and password.',
        );
        setAuthError(message);
        throw new Error(message);
      }
    },
    [requireClients],
  );

  const createAccount = useCallback(
    async (email: string, password: string): Promise<void> => {
      const { auth: authClient, authModule } = await requireClients();
      const trimmedEmail = email.trim();
      if (!trimmedEmail) {
        const msg = 'Enter a valid email address.';
        setAuthError(msg);
        throw new Error(msg);
      }
      if (password.length < 6) {
        const msg = 'Choose a password with at least 6 characters.';
        setAuthError(msg);
        throw new Error(msg);
      }
      setAuthError(null);
      try {
        await authModule.createUserWithEmailAndPassword(
          authClient,
          trimmedEmail,
          password,
        );
      } catch (err) {
        const message = formatAuthError(
          err,
          'Could not create your account right now. Please try again.',
        );
        setAuthError(message);
        throw new Error(message);
      }
    },
    [requireClients],
  );

  const sendResetEmail = useCallback(
    async (email: string): Promise<void> => {
      const { auth: authClient, authModule } = await requireClients();
      const trimmedEmail = email.trim();
      if (!trimmedEmail) {
        const msg = 'Enter the email address for your account.';
        setAuthError(msg);
        throw new Error(msg);
      }
      setAuthError(null);
      try {
        await authModule.sendPasswordResetEmail(authClient, trimmedEmail);
      } catch (err) {
        // P4-04: Suppress auth/user-not-found on password reset to prevent account enumeration
        // even on Firebase projects without Email Enumeration Protection enabled.
        const code =
          typeof err === 'object' &&
          err !== null &&
          'code' in err &&
          typeof (err as { code?: unknown }).code === 'string'
            ? (err as { code: string }).code
            : '';
        if (code === 'auth/user-not-found') {
          return;
        }
        const message = formatAuthError(
          err,
          'Could not send a password reset email right now.',
        );
        setAuthError(message);
        throw new Error(message);
      }
    },
    [requireClients],
  );

  const signOutUser = useCallback(async (): Promise<void> => {
    if (!firebaseEnabled) return;
    await beforeSignOutRef.current?.().catch(() => undefined);
    const clients = await loadFirebaseClients().catch(() => null);
    if (!clients) return;
    try {
      await clients.authModule.signOut(clients.auth);
    } catch (err) {
      const message = formatAuthError(
        err,
        'Could not sign out right now. Please try again.',
      );
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  return {
    user,
    firebaseEnabled,
    authError,
    clearAuthError,
    ensureAuthListener,
    signInWithGoogle,
    signInWithEmail,
    createAccount,
    sendResetEmail,
    signOutUser,
  };
}
