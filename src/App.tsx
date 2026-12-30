import { useCallback, useEffect, useState } from 'react';
import {
  Cloud,
  Download,
  Eye,
  EyeOff,
  Moon,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { BackupModal } from './components/BackupModal';
import { CommandPalette } from './components/CommandPalette';
import { SyncConflictModal } from './components/SyncConflictModal';
import { RecoveryBadge } from './components/ui/RecoveryBadge';
import { ViewBoundary } from './components/ui/ViewBoundary';
import { useCompanion } from './hooks/useCompanion';
import { useGuideProgress } from './hooks/useGuideProgress';
import { useWakeLock } from './hooks/useWakeLock';
import type { SearchDocument, ViewId } from './types/guide';

const VIEW_LABELS: Record<ViewId, string> = {
  hub: 'Farplane Hub',
  walkthrough: 'Pilgrimage Walkthrough',
  celestials: 'Celestials & Aeons',
  party: 'Party, Overdrives & Blitzball',
  arena: 'Monster Arena & Dark Aeons',
  codex: 'Bestiary, Items & Shops',
  trophies: 'Trophies & Editions',
};

export default function App() {
  const progress = useGuideProgress();
  const { companion } = useCompanion();
  const [activeView, setActiveView] = useState<ViewId>('hub');
  const [authOpen, setAuthOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const { theme, spoilerSafe, namingPlatform, sphereGridMode } =
    progress.state.preferences;

  useWakeLock(companion.focusMode && activeView === 'walkthrough');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.dataset.theme = 'light';
    } else {
      root.classList.add('dark');
      root.dataset.theme = 'dark';
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectSearch = useCallback((doc: SearchDocument) => {
    setActiveView(doc.view);
  }, []);

  const hasConflict = Boolean(progress.conflict);

  return (
    <div className="min-h-screen">
      <header className="ff10-header sticky top-0 z-30 px-4 py-3">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <div>
              <h1 className="font-display text-lg font-bold tracking-wide text-white">
                Final Fantasy X HD · Spira Pyrefly 100% Guide
              </h1>
              <p className="text-xs text-sky-200">
                Zero-Missable Pilgrimage Companion ·{' '}
                {namingPlatform === 'ps-steam' ? 'PS / Steam Naming' : 'Xbox / Switch Naming'} ·{' '}
                {sphereGridMode === 'standard' ? 'Standard Grid' : 'Expert Grid'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={hasConflict}
              onClick={() => setSearchOpen(true)}
              className="ff10-rail-btn"
              aria-label="Open global guide search"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Search</span>
              <kbd className="hidden rounded bg-sky-950/90 px-1 font-mono text-[10px] text-cyan-200 sm:inline">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              disabled={hasConflict}
              onClick={() =>
                progress.updatePreferences({
                  spoilerSafe: !spoilerSafe,
                })
              }
              className={`ff10-rail-btn ${spoilerSafe ? 'ff10-rail-btn-active' : ''}`}
              aria-pressed={spoilerSafe}
            >
              {spoilerSafe ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{spoilerSafe ? 'Spoiler-Safe' : 'Spoilers On'}</span>
            </button>

            <button
              type="button"
              disabled={hasConflict}
              onClick={() =>
                progress.updatePreferences({
                  theme: theme === 'dark' ? 'light' : 'dark',
                })
              }
              className="ff10-rail-btn"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{theme === 'dark' ? 'Besaid Light' : 'Pyrefly Dark'}</span>
            </button>

            <button
              type="button"
              disabled={hasConflict}
              onClick={() => setBackupOpen(true)}
              className="ff10-rail-btn"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Backup</span>
            </button>

            <button
              type="button"
              disabled={hasConflict}
              onClick={() => setAuthOpen(true)}
              className="ff10-rail-btn"
            >
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{progress.user ? 'Synced' : 'Cloud Sync'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <ViewBoundary viewName={VIEW_LABELS[activeView]}>
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
              <h2 className="font-display text-lg font-bold text-white">
                {VIEW_LABELS[activeView]}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <RecoveryBadge status="permanent-missable" compact />
                <RecoveryBadge status="dark-aeon-gated" compact />
              </div>
            </div>
            <div className="space-y-4 p-5 text-sm text-ink-secondary">
              <p>
                Core Spira Pyrefly infrastructure, hardened cloud sync, backup defense, and
                domain schemas are initialized. Views and datasets attach here.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    progress.updatePreferences({
                      namingPlatform:
                        namingPlatform === 'ps-steam' ? 'xbox-switch' : 'ps-steam',
                    })
                  }
                  className="ff10-btn-secondary text-xs"
                >
                  Crest/Sigil Naming:{' '}
                  {namingPlatform === 'ps-steam' ? 'PS / Steam (Roman)' : 'Xbox / Switch (Wu Xing)'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    progress.updatePreferences({
                      sphereGridMode:
                        sphereGridMode === 'standard' ? 'expert' : 'standard',
                    })
                  }
                  className="ff10-btn text-xs"
                >
                  Sphere Grid: {sphereGridMode === 'standard' ? 'Standard (860)' : 'Expert (805)'}
                </button>
              </div>
            </div>
          </section>
        </ViewBoundary>
      </main>

      <AuthModal
        open={authOpen && !hasConflict}
        onClose={() => setAuthOpen(false)}
        user={progress.user}
        firebaseEnabled={progress.firebaseEnabled}
        syncStatus={progress.syncStatus}
        syncError={progress.syncError}
        onSignInGoogle={progress.signInWithGoogle}
        onSignInEmail={progress.signInWithEmail}
        onCreateAccount={progress.createAccount}
        onSendReset={progress.sendResetEmail}
        onSignOut={progress.signOutUser}
      />

      <BackupModal
        open={backupOpen && !hasConflict}
        sessionUid={progress.user?.uid ?? null}
        state={progress.state}
        onClose={() => setBackupOpen(false)}
        onReplaceState={progress.replaceState}
        onUpdateNotes={progress.updateNotes}
        onResetProgress={progress.resetProgress}
      />

      <CommandPalette
        open={searchOpen && !hasConflict}
        spoilerSafe={spoilerSafe}
        onClose={() => setSearchOpen(false)}
        onSelect={handleSelectSearch}
      />

      <SyncConflictModal
        conflict={progress.conflict}
        syncError={progress.syncError}
        spoilerSafe={spoilerSafe}
        onResolve={progress.resolveConflict}
        onSignOut={progress.signOutUser}
      />
    </div>
  );
}
