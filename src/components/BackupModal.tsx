import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Copy, Download, FileUp, RotateCcw, StickyNote, X } from 'lucide-react';
import { useModalDialog } from '../hooks/useModalDialog';
import {
  exceedsUtf8ByteLimit,
  exportBackupJson,
  MAX_BACKUP_BYTES,
  parseBackupJson,
} from '../lib/backup';
import { MAX_NOTES_LENGTH } from '../lib/storage';
import type { GuideState } from '../types/guide';

export interface BackupModalProps {
  open: boolean;
  sessionUid: string | null;
  state: GuideState;
  onClose: () => void;
  onReplaceState: (next: GuideState, expectedUid: string | null) => boolean;
  onUpdateNotes: (notes: string) => void;
  onResetProgress: (expectedUid: string | null) => boolean;
}

export function BackupModal({
  open,
  sessionUid,
  state,
  onClose,
  onReplaceState,
  onUpdateNotes,
  onResetProgress,
}: BackupModalProps) {
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const resetTriggerRef = useRef<HTMLButtonElement | null>(null);
  const confirmCancelRef = useRef<HTMLButtonElement | null>(null);
  const activeReaderRef = useRef<FileReader | null>(null);
  const readTokenRef = useRef(0);
  const sessionUidRef = useRef<string | null>(sessionUid);
  sessionUidRef.current = sessionUid;
  const openRef = useRef(open);
  openRef.current = open;
  const importTextRef = useRef(importText);
  importTextRef.current = importText;
  const confirmResetRef = useRef(confirmReset);
  confirmResetRef.current = confirmReset;
  const prevSessionUidRef = useRef<string | null>(sessionUid);

  function cancelActiveRead() {
    readTokenRef.current += 1;
    const reader = activeReaderRef.current;
    activeReaderRef.current = null;
    if (reader && reader.readyState === FileReader.LOADING) {
      try {
        reader.abort();
      } catch {
        // Ignore abort errors on readers that already settled.
      }
    }
  }

  useModalDialog({
    open,
    containerRef: dialogRef,
    onClose,
  });

  useEffect(() => {
    if (!open) {
      cancelActiveRead();
      return;
    }
    setFeedback(null);
    setConfirmReset(false);
  }, [open]);

  useEffect(() => {
    if (prevSessionUidRef.current !== sessionUid) {
      prevSessionUidRef.current = sessionUid;
      const hadActiveRead = activeReaderRef.current !== null;
      const hadPendingAction =
        confirmResetRef.current || /\S/.test(importTextRef.current);
      cancelActiveRead();
      setImportText('');
      setConfirmReset(false);
      if ((hadActiveRead || hadPendingAction) && openRef.current) {
        setFeedback({
          kind: 'err',
          text: 'Your account changed, so the backup action was canceled. Try again.',
        });
      }
    }
  }, [sessionUid]);

  useEffect(() => {
    return () => {
      cancelActiveRead();
    };
  }, []);

  if (!open) return null;

  const checkedCount = Object.values(state.checked).filter(Boolean).length;
  const hasImportText = /\S/.test(importText);

  function handleDownload() {
    try {
      const json = exportBackupJson(state);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ff10-spira-pyrefly-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback({ kind: 'ok', text: 'Backup file downloaded.' });
    } catch {
      setFeedback({
        kind: 'err',
        text: 'Could not save the backup file. If your notes are long, try shortening them first.',
      });
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(exportBackupJson(state));
      setFeedback({ kind: 'ok', text: 'Backup copied to clipboard.' });
    } catch {
      setFeedback({
        kind: 'err',
        text: 'Could not copy the backup. Use Save Backup File instead.',
      });
    }
  }

  function applyBackup(raw: string, expectedUid: string | null = sessionUidRef.current) {
    const parsed = parseBackupJson(raw);
    if (!parsed.ok) {
      setFeedback({
        kind: 'err',
        text: parsed.error === 'This backup file contains disallowed properties and cannot be imported.'
          ? 'Invalid backup file. Choose a backup saved by this guide.'
          : parsed.error,
      });
      return;
    }
    const applied = onReplaceState(parsed.state, expectedUid);
    if (!applied) {
      setFeedback({
        kind: 'err',
        text: 'Could not load the backup. Make sure you’re in the right account and choose which save to keep if prompted.',
      });
      return;
    }
    setImportText('');
    setFeedback({
      kind: 'ok',
      text: `Loaded backup with ${Object.values(parsed.state.checked).filter(Boolean).length} checked items.`,
    });
  }

  function handleImportTextChange(e: ChangeEvent<HTMLTextAreaElement>) {
    const nextValue = e.target.value;
    if (exceedsUtf8ByteLimit(nextValue, MAX_BACKUP_BYTES)) {
      setFeedback({ kind: 'err', text: 'This backup file exceeds the 1 MB maximum size.' });
      return;
    }
    setImportText(nextValue);
  }

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    cancelActiveRead();
    if (file.size > MAX_BACKUP_BYTES) {
      setFeedback({ kind: 'err', text: 'This backup file exceeds the 1 MB maximum size.' });
      e.target.value = '';
      return;
    }
    const token = readTokenRef.current;
    const startedUid = sessionUidRef.current;
    const reader = new FileReader();
    activeReaderRef.current = reader;

    reader.onload = () => {
      if (activeReaderRef.current === reader) {
        activeReaderRef.current = null;
      }
      if (!openRef.current || readTokenRef.current !== token) {
        return;
      }
      if (sessionUidRef.current !== startedUid) {
        setFeedback({
          kind: 'err',
          text: 'Your account changed, so the backup wasn’t loaded. Try again.',
        });
        return;
      }
      if (typeof reader.result === 'string') {
        applyBackup(reader.result, startedUid);
      }
    };
    reader.onerror = () => {
      if (activeReaderRef.current === reader) {
        activeReaderRef.current = null;
      }
      if (!openRef.current || readTokenRef.current !== token) {
        return;
      }
      setFeedback({ kind: 'err', text: 'Could not read the selected backup file.' });
    };
    reader.onabort = () => {
      if (activeReaderRef.current === reader) {
        activeReaderRef.current = null;
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div
      className="ff10-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Backup and notes"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="ff10-window flex max-h-[86vh] w-full max-w-xl flex-col overflow-hidden"
      >
        <div className="ff10-window-header flex items-center justify-between px-4 py-3">
          <h2 className="font-display text-lg font-bold text-white">
            Backup &amp; Notes
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="ff10-rail-btn px-2 py-1"
            aria-label="Close backup and notes"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-5 text-sm">
          {/* Export */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-ink">Save a Backup</h3>
              <span className="font-mono text-xs text-ink-muted">{checkedCount} items checked</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleDownload} className="ff10-btn-primary">
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Save Backup File</span>
              </button>
              <button type="button" onClick={handleCopy} className="ff10-btn">
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy Backup</span>
              </button>
            </div>
          </section>

          {/* Import */}
          <section className="space-y-2 border-t ff10-divider pt-4">
            <h3 className="font-display text-base font-bold text-ink">Load a Backup</h3>
            <div className="flex flex-wrap items-center gap-2">
              <label className="ff10-btn cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-sky-900 dark:focus-within:outline-cyan-300">
                <FileUp className="h-4 w-4" aria-hidden="true" />
                <span>Load Backup File</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>
            <textarea
              rows={3}
              value={importText}
              onChange={handleImportTextChange}
              placeholder="Or paste a backup you copied…"
              className="ff10-input font-mono text-xs"
              aria-label="Paste a copied backup"
            />
            <button
              type="button"
              disabled={!hasImportText}
              onClick={() => applyBackup(importText)}
              className="ff10-btn-secondary"
            >
              Load Pasted Backup
            </button>
          </section>

          {/* Pilgrimage & Sphere Grid Notes */}
          <section className="space-y-2 border-t ff10-divider pt-4">
            <div className="flex items-center justify-between">
              <label
                htmlFor="ff10-notes"
                className="flex items-center gap-1.5 font-display text-base font-bold text-ink"
              >
                <StickyNote className="h-4 w-4 text-aqua" aria-hidden="true" />
                <span>Your Notes</span>
              </label>
              <span className="font-mono text-xs text-ink-muted">
                {state.notes.length} / {MAX_NOTES_LENGTH}
              </span>
            </div>
            <textarea
              id="ff10-notes"
              rows={4}
              maxLength={MAX_NOTES_LENGTH}
              value={state.notes}
              onChange={(e) => onUpdateNotes(e.target.value)}
              placeholder="What do you want to remember for your next session?"
              className="ff10-input text-xs"
            />
          </section>

          {/* Reset */}
          <section className="space-y-2 border-t ff10-divider pt-4">
            <h3 className="font-display text-base font-bold text-rose-800 dark:text-rose-300">
              Reset Checklist
            </h3>
            {!confirmReset ? (
              <button
                ref={resetTriggerRef}
                type="button"
                onClick={() => {
                  setConfirmReset(true);
                  window.requestAnimationFrame(() => {
                    confirmCancelRef.current?.focus({ preventScroll: true });
                  });
                }}
                className="ff10-btn text-rose-800 dark:text-rose-300"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Clear All Checked Progress...</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 rounded-md border border-rose-600/60 bg-rose-600/15 p-3">
                <p className="w-full text-xs font-medium text-ink">
                  This unchecks every item in the guide. It won’t change your settings or notes.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const applied = onResetProgress(sessionUidRef.current);
                    setConfirmReset(false);
                    window.requestAnimationFrame(() => {
                      resetTriggerRef.current?.focus({ preventScroll: true });
                    });
                    if (!applied) {
                      setFeedback({
                        kind: 'err',
                        text: 'Could not reset the checklist. Make sure you’re in the right account and choose which save to keep if prompted.',
                      });
                      return;
                    }
                    setFeedback({ kind: 'ok', text: 'Checklist progress cleared.' });
                  }}
                  className="ff10-btn-danger text-xs"
                >
                  Confirm Reset
                </button>
                <button
                  ref={confirmCancelRef}
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    window.requestAnimationFrame(() => {
                      resetTriggerRef.current?.focus({ preventScroll: true });
                    });
                  }}
                  className="ff10-btn text-xs"
                >
                  Cancel
                </button>
              </div>
            )}
          </section>

          {feedback && (
            <p
              role={feedback.kind === 'err' ? 'alert' : 'status'}
              className={`rounded-md border px-3 py-2 text-xs font-semibold ${
                feedback.kind === 'ok'
                  ? 'border-teal-700/60 bg-teal-600/15 text-teal-950 dark:border-cyan-400/60 dark:text-cyan-100'
                  : 'border-rose-700/60 bg-rose-600/15 text-rose-950 dark:border-rose-400/60 dark:text-rose-100'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
