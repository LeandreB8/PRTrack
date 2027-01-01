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
    void ensureSeedData().then(() => {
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
