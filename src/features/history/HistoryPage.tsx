import { useMemo, useState } from 'react';
import { Clock, Pencil, Search, Trash2 } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { restoreMeasurement, softDeleteMeasurement, updateMeasurement } from '../../db/repository';
import {
  formatDateGroupHeader,
  formatNumber,
  getAthleteDisplayName,
  getLocalDateOffsetDays,
} from '../../domain/format';
import {
  formatMeasurementSummary,
  getBodyweightRatioPct,
  getScalarScore,
  isEstimated1RM,
} from '../../domain/metrics';
import { useUndoToast } from '../../hooks/useUndoToast';
import type { Athlete, Exercise, Measurement } from '../../types/models';
import { EditMeasurementModal } from './EditMeasurementModal';

interface HistoryPageProps {
  athletes: Athlete[];
  exercises: Exercise[];
  measurements: Measurement[];
}

export function HistoryPage({ athletes, exercises, measurements }: HistoryPageProps) {
  const { showToast } = useUndoToast();
  const [athleteFilter, setAthleteFilter] = useState('all');
  const [exerciseFilter, setExerciseFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState<'all' | '7' | '30' | '90'>('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Measurement | null>(null);

  const athleteMap = useMemo(() => new Map(athletes.map((a) => [a.id, a])), [athletes]);
  const exerciseMap = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);

  const filtered = useMemo(() => {
    const cutoff =
      periodFilter === 'all' ? null : getLocalDateOffsetDays(-Number(periodFilter));
    const q = search.trim().toLowerCase();

    return measurements.filter((m) => {
      if (athleteFilter !== 'all' && m.athleteId !== athleteFilter) return false;
      if (exerciseFilter !== 'all' && m.exerciseId !== exerciseFilter) return false;
      if (cutoff && m.date < cutoff) return false;
      if (q) {
        const ath = athleteMap.get(m.athleteId);
        const ex = exerciseMap.get(m.exerciseId);
        const hay = `${ath ? getAthleteDisplayName(ath) : ''} ${ex?.name ?? ''} ${m.notes ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [measurements, athleteFilter, exerciseFilter, periodFilter, search, athleteMap, exerciseMap]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, Measurement[]>();
    for (const m of filtered) {
      const list = groups.get(m.date) ?? [];
      list.push(m);
      groups.set(m.date, list);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => b.localeCompare(a));
  }, [filtered]);

  const handleDelete = async (m: Measurement) => {
    const prev = await softDeleteMeasurement(m.id);
    if (!prev) return;
    showToast('Mesure supprimée', {
      onUndo: () => restoreMeasurement(prev),
    });
  };

  return (
    <div className="space-y-3.5">
      {/* Filtres */}
      <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-2 gap-2">
          <select
            value={athleteFilter}
            onChange={(e) => setAthleteFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">Tous les grimpeurs</option>
            {athletes.map((a) => (
              <option key={a.id} value={a.id}>
                {getAthleteDisplayName(a)}
              </option>
            ))}
          </select>

          <select
            value={exerciseFilter}
            onChange={(e) => setExerciseFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">Tous les exercices</option>
            {exercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.shortName || ex.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrer par note ou nom…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-8 text-xs outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value as 'all' | '7' | '30' | '90')}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">Tout</option>
            <option value="7">7 jours</option>
            <option value="30">30 jours</option>
            <option value="90">90 jours</option>
          </select>
        </div>
      </div>

      {/* Liste groupée par date */}
      {groupedByDate.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-6 w-6" />}
          title="Aucune mesure trouvée"
          description="Modifiez vos filtres ou enregistrez une nouvelle performance depuis l’onglet Saisie."
        />
      ) : (
        <div className="space-y-4">
          {groupedByDate.map(([dateKey, items]) => (
            <section key={dateKey} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  {formatDateGroupHeader(dateKey)}
                </h3>
                <span className="text-[11px] font-medium text-slate-400">
                  {items.length} entrée{items.length > 1 ? 's' : ''}
                </span>
              </div>

              <div className="space-y-2">
                {items.map((m) => {
                  const ath = athleteMap.get(m.athleteId);
                  const ex = exerciseMap.get(m.exerciseId);
                  if (!ex) return null;
                  const scalar = getScalarScore(m, ex);
                  const ratio =
                    scalar !== null
                      ? getBodyweightRatioPct(scalar, m.bodyweightSnapshotKg, ex.weightMode)
                      : null;
                  const est = isEstimated1RM(m, ex);

                  return (
                    <div
                      key={m.id}
                      className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              {ath ? getAthleteDisplayName(ath) : 'Inconnu'}
                            </span>
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              {ex.shortName || ex.name}
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="text-base font-extrabold text-orange-600 tabular-nums dark:text-orange-400">
                              {formatMeasurementSummary(m, ex)}
                            </span>
                            {est && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                                1RM est.
                              </span>
                            )}
                            {ratio !== null && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-300">
                                {formatNumber(ratio)} % PDC
                                {m.bodyweightSnapshotKg != null
                                  ? ` · ${formatNumber(m.bodyweightSnapshotKg)} kg`
                                  : ''}
                              </span>
                            )}
                          </div>

                          {m.notes && (
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              {m.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditing(m)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                            title="Modifier"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(m)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                            title="Supprimer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <EditMeasurementModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        measurement={editing}
        athlete={editing ? athleteMap.get(editing.athleteId) ?? null : null}
        exercise={editing ? exerciseMap.get(editing.exerciseId) ?? null : null}
        onSave={async (id, patch) => {
          await updateMeasurement(id, patch);
          showToast('Mesure modifiée', { tone: 'success' });
        }}
      />
    </div>
  );
}
