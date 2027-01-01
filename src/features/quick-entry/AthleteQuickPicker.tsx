import { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import {
  formatNumber,
  getAthleteDisplayName,
  getAthleteInitials,
  getAthleteSearchText,
} from '../../domain/format';
import type { Athlete, Measurement } from '../../types/models';

interface AthleteQuickPickerProps {
  athletes: Athlete[];
  measurements: Measurement[];
  selectedId: string;
  onSelect: (id: string) => void;
  onCreateNew: () => void;
}

export function AthleteQuickPicker({
  athletes,
  measurements,
  selectedId,
  onSelect,
  onCreateNew,
}: AthleteQuickPickerProps) {
  const [search, setSearch] = useState('');

  // Les 5 dernières personnes testées (d'après l'horodatage des mesures)
  const recentFive = useMemo(() => {
    const activeMap = new Map(athletes.map((a) => [a.id, a]));
    const ordered: Athlete[] = [];
    const seen = new Set<string>();

    const sortedByRecorded = [...measurements].sort((a, b) =>
      b.recordedAt.localeCompare(a.recordedAt)
    );
    for (const m of sortedByRecorded) {
      const ath = activeMap.get(m.athleteId);
      if (ath && !seen.has(ath.id)) {
        seen.add(ath.id);
        ordered.push(ath);
        if (ordered.length === 5) break;
      }
    }

    if (ordered.length < 5) {
      const remaining = [...athletes]
        .filter((a) => !seen.has(a.id))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      for (const a of remaining) {
        ordered.push(a);
        if (ordered.length === 5) break;
      }
    }

    return ordered;
  }, [athletes, measurements]);

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return athletes.filter((a) => getAthleteSearchText(a).includes(q)).slice(0, 8);
  }, [athletes, search]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Chercher un grimpeur…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-9 text-sm text-slate-900 outline-none transition focus:border-orange-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-orange-500 dark:focus:bg-slate-900"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Effacer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900"
        >
          <Plus className="h-3.5 w-3.5" />
          Nouveau
        </button>
      </div>

      {/* Résultats de recherche */}
      {search.trim() !== '' && (
        <div className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
          {searchResults.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-500">Aucun grimpeur trouvé.</p>
          ) : (
            searchResults.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  onSelect(a.id);
                  setSearch('');
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition hover:bg-orange-50 dark:hover:bg-slate-700"
              >
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {getAthleteDisplayName(a)}
                </span>
                {a.bodyweightKg != null && (
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {formatNumber(a.bodyweightKg)} kg
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      )}

      {/* Bandeau des 5 dernières personnes testées */}
      {recentFive.length > 0 && (
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
          {recentFive.map((a) => {
            const active = a.id === selectedId;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => onSelect(a.id)}
                className={`flex shrink-0 items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-left transition ${
                  active
                    ? 'border-orange-500 bg-orange-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-orange-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-extrabold ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300'
                  }`}
                >
                  {getAthleteInitials(a)}
                </span>
                <span className="leading-tight">
                  <span className="block text-xs font-bold">{getAthleteDisplayName(a)}</span>
                  {a.bodyweightKg != null && (
                    <span
                      className={`block text-[10px] tabular-nums ${
                        active ? 'text-orange-100' : 'text-slate-400'
                      }`}
                    >
                      {formatNumber(a.bodyweightKg)} kg
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
