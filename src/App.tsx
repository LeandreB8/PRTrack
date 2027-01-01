import { useEffect, useState } from 'react';
import { BottomNav, type AppTab } from './components/BottomNav';
import { TopBar } from './components/TopBar';
import { UndoToast } from './components/UndoToast';
import { ensureSeedData } from './db/database';
import { isSyncConfigured, syncNow } from './db/sync';
import { HistoryPage } from './features/history/HistoryPage';
import { ManagePage } from './features/manage/ManagePage';
import { QuickEntryPage } from './features/quick-entry/QuickEntryPage';
import { StatsPage } from './features/stats/StatsPage';
import { useLocalStorage } from './hooks/useLocalStorage';
import { usePRTrackData } from './hooks/usePRTrackData';
import { UndoToastProvider } from './hooks/useUndoToast';

function PRTrackShell() {
  const [activeTab, setActiveTab] = useState<AppTab>('quick');
  const [theme, setTheme] = useLocalStorage<'light' | 'dark'>('prtrack_theme', 'light');
  const data = usePRTrackData();

  useEffect(() => {
    void ensureSeedData()
      .catch((err) => {
        console.error('PRTrack seed error:', err);
      })
      .finally(() => {
        if (isSyncConfigured() && navigator.onLine) {
          void syncNow().catch(() => {});
        }
      });

    const handleOnline = () => {
      if (isSyncConfigured()) {
        void syncNow().catch(() => {});
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const showBackupDot =
    data.measurements.length > 0 &&
    (!data.lastExportAt || Date.now() - new Date(data.lastExportAt).getTime() > 14 * 86_400_000);

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopBar
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      <main className="mx-auto max-w-3xl px-4 pt-4 pb-24">
        {data.isLoading ? (
          <div className="flex items-center justify-center py-20 text-sm font-medium text-slate-400">
            Chargement de PRTrack…
          </div>
        ) : data.error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center dark:border-rose-500/30 dark:bg-rose-500/10">
            <p className="text-sm font-bold text-rose-700 dark:text-rose-300">
              Impossible de lire la base locale
            </p>
            <p className="mt-1 text-xs text-rose-600/90 dark:text-rose-300/80">{data.error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white"
            >
              Recharger l’application
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'quick' && (
              <QuickEntryPage
                activeAthletes={data.activeAthletes}
                activeExercises={data.activeExercises}
                measurements={data.measurements}
              />
            )}

            {activeTab === 'stats' && (
              <StatsPage
                athletes={data.athletes}
                exercises={data.exercises}
                measurements={data.measurements}
              />
            )}

            {activeTab === 'history' && (
              <HistoryPage
                athletes={data.athletes}
                exercises={data.exercises}
                measurements={data.measurements}
              />
            )}

            {activeTab === 'manage' && (
              <ManagePage
                athletes={data.athletes}
                exercises={data.exercises}
                measurements={data.measurements}
                hasDemoData={data.hasDemoData}
                lastExportAt={data.lastExportAt}
                lastSyncedAt={data.lastSyncedAt}
              />
            )}
          </>
        )}
      </main>

      <UndoToast />
      <BottomNav activeTab={activeTab} onChange={setActiveTab} showBackupDot={showBackupDot} />
    </div>
  );
}

export function App() {
  return (
    <UndoToastProvider>
      <PRTrackShell />
    </UndoToastProvider>
  );
}

export default App;
