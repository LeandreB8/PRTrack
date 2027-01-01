import { useEffect, useState } from 'react';
import { Cloud, CloudOff, Moon, RefreshCw, Sun } from 'lucide-react';
import { getSyncState, isSyncConfigured, subscribeSyncStatus, syncNow } from '../db/sync';
import { useUndoToast } from '../hooks/useUndoToast';

interface TopBarProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function TopBar({ theme, onToggleTheme }: TopBarProps) {
  const { showToast } = useUndoToast();
  const [syncConfigured, setSyncConfigured] = useState(() => isSyncConfigured());
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'error'>(
    () => getSyncState().status
  );

  useEffect(() => {
    const unsub = subscribeSyncStatus((state) => {
      setSyncStatus(state.status);
    });
    const refreshCfg = () => setSyncConfigured(isSyncConfigured());
    window.addEventListener('focus', refreshCfg);
    window.addEventListener('prtrack-sync-config-changed', refreshCfg);
    return () => {
      unsub();
      window.removeEventListener('focus', refreshCfg);
      window.removeEventListener('prtrack-sync-config-changed', refreshCfg);
    };
  }, []);

  const handleSyncClick = async () => {
    if (!syncConfigured || syncStatus === 'syncing') return;
    try {
      const res = await syncNow();
      showToast(`Synchro OK (${res.pushed} envoyées, ${res.pulled} reçues)`, { tone: 'success' });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erreur de synchronisation', { tone: 'danger' });
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md safe-pt dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <img
            src="/icon.svg"
            alt="PRTrack"
            className="h-8 w-8 rounded-lg shadow-sm"
          />
          <div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              PR<span className="text-orange-600 dark:text-orange-500">Track</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {syncConfigured && (
            <button
              type="button"
              onClick={handleSyncClick}
              className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition ${
                syncStatus === 'error'
                  ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Synchroniser avec le cloud Supabase"
            >
              {syncStatus === 'syncing' ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : syncStatus === 'error' ? (
                <CloudOff className="h-3.5 w-3.5" />
              ) : (
                <Cloud className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              )}
              <span className="hidden sm:inline">
                {syncStatus === 'syncing' ? 'Synchro…' : syncStatus === 'error' ? 'Erreur' : 'Synchro'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
          >
            {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
