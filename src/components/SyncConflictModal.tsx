import { useEffect, useRef, useState } from 'react';
import { CloudDownload, GitMerge, HardDrive, LogOut, ShieldAlert } from 'lucide-react';
import { useModalDialog } from '../hooks/useModalDialog';
import type { SyncConflict } from '../types/guide';

export interface SyncConflictModalProps {
  conflict: SyncConflict | null;
  syncError?: string | null;
  spoilerSafe?: boolean;
  resolveLabel?: (id: string, spoilerSafe: boolean) => string;
  onResolve: (choice: 'local' | 'cloud' | 'merge') => Promise<void>;
  onSignOut?: () => Promise<void>;
}

function formatStamp(ts: number): string {
  if (!ts) return 'Save time unavailable';
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return 'Save time unavailable';
  }
}

export function SyncConflictModal({
  conflict,
  syncError,
  spoilerSafe = true,
  resolveLabel,
  onResolve,
  onSignOut,
}: SyncConflictModalProps) {
  const [busy, setBusy] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const mergeBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasBusyRef = useRef(false);

  useModalDialog({
    open: Boolean(conflict),
    containerRef: dialogRef,
  });

  // Restore focus inside the dialog if a resolution attempt fails and re-enables controls
  useEffect(() => {
    if (wasBusyRef.current && !busy && conflict) {
      const target = mergeBtnRef.current ?? dialogRef.current;
      target?.focus({ preventScroll: true });
    }
    wasBusyRef.current = busy;
  }, [busy, conflict]);

  useEffect(() => {
    if (!conflict) {
      setSignOutError(null);
    }
  }, [conflict]);

  if (!conflict) return null;

  const localCount = Object.values(conflict.localState.checked).filter(Boolean).length;
  const cloudCount = Object.values(conflict.cloudState.checked).filter(Boolean).length;
  const labelFor = (id: string) =>
    resolveLabel ? resolveLabel(id, spoilerSafe) : id.replace(/[-_]+/g, ' ');

  async function choose(choice: 'local' | 'cloud' | 'merge') {
    setSignOutError(null);
    setBusy(true);
    try {
      await onResolve(choice);
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOutOffline() {
    if (!onSignOut) return;
    setSignOutError(null);
    setBusy(true);
    try {
      await onSignOut();
    } catch (err) {
      setSignOutError(
        err instanceof Error ? err.message : 'Unable to sign out right now.',
      );
    } finally {
      setBusy(false);
    }
  }

  const displayedError = signOutError ?? syncError;

  return (
    <div
      className="ff10-modal-backdrop ff10-modal-backdrop-conflict z-[60]"
      role="dialog"
      aria-modal="true"
      aria-label="Choose which save to keep"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="ff10-window flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden"
      >
        <div className="ff10-window-header flex items-center gap-2 px-4 py-3">
          <ShieldAlert className="h-5 w-5 text-cyan-300" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-white">Choose Which Save to Keep</h2>
        </div>

        <div className="space-y-4 overflow-y-auto p-5 text-sm">
          <p className="text-ink-secondary">
            This device and your cloud account have different progress. Keep one save, or combine
            the checked items from both.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="ff10-panel space-y-1.5 p-3">
              <p className="font-display text-xs font-bold uppercase tracking-wide text-aqua">
                This Device
              </p>
              <p className="font-mono text-sm font-bold text-ink">{localCount} checked</p>
              <p className="text-xs text-ink-muted">{formatStamp(conflict.localState.updatedAt)}</p>
              {conflict.onlyLocalIds.length > 0 && (
                <div className="pt-1">
                  <p className="text-[11px] font-semibold text-ink-secondary">
                    Only on this device ({conflict.onlyLocalIds.length}):
                  </p>
                  <ul className="mt-1 max-h-28 list-disc space-y-0.5 overflow-y-auto pl-4 text-xs text-ink-muted">
                    {conflict.onlyLocalIds.slice(0, 12).map((id) => (
                      <li key={id}>{labelFor(id)}</li>
                    ))}
                    {conflict.onlyLocalIds.length > 12 && (
                      <li>+{conflict.onlyLocalIds.length - 12} more</li>
                    )}
                  </ul>
                </div>
              )}
            </div>

            <div className="ff10-panel space-y-1.5 p-3">
              <p className="font-display text-xs font-bold uppercase tracking-wide text-cerulean">
                Cloud Save
              </p>
              <p className="font-mono text-sm font-bold text-ink">{cloudCount} checked</p>
              <p className="text-xs text-ink-muted">{formatStamp(conflict.cloudState.updatedAt)}</p>
              {conflict.onlyCloudIds.length > 0 && (
                <div className="pt-1">
                  <p className="text-[11px] font-semibold text-ink-secondary">
                    Only in cloud ({conflict.onlyCloudIds.length}):
                  </p>
                  <ul className="mt-1 max-h-28 list-disc space-y-0.5 overflow-y-auto pl-4 text-xs text-ink-muted">
                    {conflict.onlyCloudIds.slice(0, 12).map((id) => (
                      <li key={id}>{labelFor(id)}</li>
                    ))}
                    {conflict.onlyCloudIds.length > 12 && (
                      <li>+{conflict.onlyCloudIds.length - 12} more</li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {displayedError && (
            <p
              role="alert"
              className="rounded-md border border-rose-700/60 bg-rose-600/15 px-3 py-2 text-xs font-semibold text-rose-950 dark:border-rose-400/60 dark:text-rose-100"
            >
              {displayedError}
            </p>
          )}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row">
            <button
              ref={mergeBtnRef}
              type="button"
              disabled={busy}
              onClick={() => choose('merge')}
              className="ff10-btn-primary flex-1"
            >
              <GitMerge className="h-4 w-4" aria-hidden="true" />
              <span>Combine Both</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => choose('local')}
              className="ff10-btn flex-1"
            >
              <HardDrive className="h-4 w-4" aria-hidden="true" />
              <span>Keep This Device’s Save</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => choose('cloud')}
              className="ff10-btn flex-1"
            >
              <CloudDownload className="h-4 w-4" aria-hidden="true" />
              <span>Keep Cloud Save</span>
            </button>
          </div>

          {onSignOut && (
            <div className="border-t pt-3 ff10-divider">
              <button
                type="button"
                disabled={busy}
                onClick={handleSignOutOffline}
                className="ff10-btn w-full text-xs"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign Out and Keep This Device’s Progress</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
