import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Users } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import {
  formatDateShort,
  formatNumber,
  formatUnit,
  getAthleteDisplayName,
} from '../../domain/format';
import {
  aggregateDailyBest,
  getBestMeasurement,
  getBodyweightRatioPct,
  getEffectiveScore,
} from '../../domain/metrics';
import type { Athlete, Exercise, Measurement } from '../../types/models';

interface CompareAthletesViewProps {
  athletes: Athlete[];
  exercises: Exercise[];
  measurements: Measurement[];
  selectedExerciseId: string;
  onSelectExercise: (id: string) => void;
}

const COMPARE_COLORS = ['#ea580c', '#0284c7', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899'];

export function CompareAthletesView({
  athletes,
  exercises,
  measurements,
  selectedExerciseId,
  onSelectExercise,
}: CompareAthletesViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    athletes.slice(0, 4).map((a) => a.id)
  );
  const [metric, setMetric] = useState<'raw' | 'ratio'>('raw');
  const [viewMode, setViewMode] = useState<'pr' | 'recent' | 'timeline'>('pr');

  useEffect(() => {
    if (athletes.length > 0 && !selectedIds.some((id) => athletes.some((a) => a.id === id))) {
      setSelectedIds(athletes.slice(0, 4).map((a) => a.id));
    }
  }, [athletes, selectedIds]);

  const exercise = exercises.find((e) => e.id === selectedExerciseId) ?? exercises[0] ?? null;
  const supportsRatio = exercise !== null && exercise.weightMode !== 'bodyweight_only';
  const effectiveMetric = supportsRatio ? metric : 'raw';

  const selectedAthletes = useMemo(
    () => athletes.filter((a) => selectedIds.includes(a.id)),
    [athletes, selectedIds]
  );

  const toggleAthlete = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 6) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const barData = useMemo(() => {
    if (!exercise || viewMode === 'timeline') return [];
    return selectedAthletes
      .map((a, idx) => {
        const rows = measurements.filter(
          (m) => m.athleteId === a.id && m.exerciseId === exercise.id
        );
        const best = getBestMeasurement(rows, exercise, {
          includeEstimated: false,
          sinceDays: viewMode === 'recent' ? 90 : undefined,
          byRatio: effectiveMetric === 'ratio',
        });
        if (!best) return null;
        const eff = getEffectiveScore(best, exercise, false);
        if (!eff) return null;
        const ratio = getBodyweightRatioPct(
          eff.score,
          best.bodyweightSnapshotKg,
          exercise.weightMode
        );
        const val = effectiveMetric === 'ratio' ? ratio : eff.score;
        if (val == null) return null;
        return {
          name: getAthleteDisplayName(a),
          value: Math.round(val * 10) / 10,
          raw: Math.round(eff.score * 10) / 10,
          ratio: ratio != null ? Math.round(ratio * 10) / 10 : null,
          color: COMPARE_COLORS[idx % COMPARE_COLORS.length],
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.value - a.value);
  }, [exercise, selectedAthletes, measurements, viewMode, effectiveMetric]);

  const timelineData = useMemo(() => {
    if (!exercise || viewMode !== 'timeline') return [];
    const dateSet = new Set<string>();
    const mapByAth = new Map<string, Map<string, number>>();

    for (const a of selectedAthletes) {
      const rows = measurements.filter(
        (m) => m.athleteId === a.id && m.exerciseId === exercise.id
      );
      const best = aggregateDailyBest(rows, exercise, true);
      const map = new Map<string, number>();
      for (const m of best) {
        const eff = getEffectiveScore(m, exercise, true);
        if (!eff) continue;
        const val =
          effectiveMetric === 'ratio'
            ? getBodyweightRatioPct(eff.score, m.bodyweightSnapshotKg, exercise.weightMode)
            : eff.score;
        if (val == null) continue;
        map.set(m.date, Math.round(val * 10) / 10);
        dateSet.add(m.date);
      }
      mapByAth.set(a.id, map);
    }

    return Array.from(dateSet)
      .sort((a, b) => a.localeCompare(b))
      .map((date) => {
        const row: Record<string, string | number | null> = {
          date,
          label: formatDateShort(date),
        };
        for (const a of selectedAthletes) {
          row[a.id] = mapByAth.get(a.id)?.get(date) ?? null;
        }
        return row;
      });
  }, [exercise, selectedAthletes, measurements, viewMode, effectiveMetric]);

  if (!exercise) return null;

  const hasData = viewMode === 'timeline' ? timelineData.length > 0 : barData.length > 0;

  return (
    <div className="space-y-3.5">
      <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <select
          value={exercise.id}
          onChange={(e) => onSelectExercise(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          {exercises.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.name}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <SegmentedControl
            size="sm"
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: 'pr', label: 'PR absolu' },
              { value: 'recent', label: 'Forme 90j' },
              { value: 'timeline', label: 'Courbes' },
            ]}
          />
          {supportsRatio && (
            <SegmentedControl
              size="sm"
              value={effectiveMetric}
              onChange={setMetric}
              options={[
                { value: 'raw', label: `Brut (${formatUnit(exercise.unit)})` },
                { value: 'ratio', label: '% PDC' },
              ]}
            />
          )}
        </div>

        <div>
          <p className="mb-1.5 text-[11px] font-semibold text-slate-500">
            Grimpeurs à comparer (2 à 6) :
          </p>
          <div className="flex flex-wrap gap-1.5">
            {athletes.map((a) => {
              const active = selectedIds.includes(a.id);
              const colorIdx = selectedAthletes.findIndex((sa) => sa.id === a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => toggleAthlete(a.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {active && colorIdx >= 0 && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: COMPARE_COLORS[colorIdx % COMPARE_COLORS.length] }}
                    />
                  )}
                  {getAthleteDisplayName(a)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {!hasData ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Aucune comparaison disponible"
          description="Sélectionnez des grimpeurs ayant des mesures sur cet exercice."
        />
      ) : viewMode !== 'timeline' ? (
        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Comparatif ({effectiveMetric === 'ratio' ? '% PDC' : formatUnit(exercise.unit)})
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={barData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis type="category" dataKey="name" width={72} tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip
                  formatter={(val) => [
                    `${formatNumber(Number(val))} ${effectiveMetric === 'ratio' ? '% PDC' : formatUnit(exercise.unit)}`,
                    'Score',
                  ]}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    color: '#f8fafc',
                    borderRadius: '12px',
                    border: '1px solid #334155',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
                    fontSize: '12px',
                  }}
                  labelStyle={{ color: '#cbd5e1', fontWeight: 700 }}
                  itemStyle={{ color: '#f8fafc' }}
                />
                <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={26}>
                  {barData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
            Évolution comparée ({effectiveMetric === 'ratio' ? '% PDC' : formatUnit(exercise.unit)})
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timelineData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    color: '#f8fafc',
                    borderRadius: '12px',
                    border: '1px solid #334155',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
                    fontSize: '12px',
                  }}
                  labelStyle={{ color: '#cbd5e1', fontWeight: 700 }}
                  itemStyle={{ color: '#f8fafc' }}
                />
                {selectedAthletes.map((a, idx) => (
                  <Line
                    key={a.id}
                    type="monotone"
                    dataKey={a.id}
                    name={getAthleteDisplayName(a)}
                    stroke={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
