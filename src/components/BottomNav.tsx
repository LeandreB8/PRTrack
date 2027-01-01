import { BarChart3, Clock, PlusCircle, SlidersHorizontal } from 'lucide-react';

export type AppTab = 'quick' | 'stats' | 'history' | 'manage';

interface BottomNavProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
  showBackupDot?: boolean;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof PlusCircle }[] = [
  { id: 'quick', label: 'Saisie', icon: PlusCircle },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'history', label: 'Historique', icon: Clock },
  { id: 'manage', label: 'Gérer', icon: SlidersHorizontal },
];

export function BottomNav({ activeTab, onChange, showBackupDot = false }: BottomNavProps) {
  return (
    <nav
      className="fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-md safe-pb dark:border-slate-800 dark:bg-slate-950/95"
      aria-label="Navigation principale"
    >
      <div className="mx-auto grid h-16 max-w-3xl grid-cols-4">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`relative flex flex-col items-center justify-center gap-1 transition ${
                active
                  ? 'text-orange-600 dark:text-orange-500'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              {active && (
                <span className="absolute top-0 h-0.5 w-10 rounded-full bg-orange-600 dark:bg-orange-500" />
              )}
              <span className="relative">
                <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                {id === 'manage' && showBackupDot && (
                  <span
                    className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-950"
                    title="Sauvegarde recommandée"
                  />
                )}
              </span>
              <span className={`text-[11px] leading-none ${active ? 'font-bold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
