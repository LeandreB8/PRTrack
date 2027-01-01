import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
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
  getAsymmetry,
  getBodyweightRatioPct,
  getEffectiveScore,
  getProgressionPct,
} from '../../domain/metrics';
import type { Athlete, Exercise, Measurement } from '../../types/models';

interface AthleteProgressViewProps {
  athletes: Athlete[];
  exercises: Exercise[];
  measurements: Measurement[];
  selectedExerciseId: string;
  onSelectExercise: (id: string) => void;
}

const MULTI_COLORS = ['#ea580c', '#0284c7', '#10b981'];

export function AthleteProgressView({
  athletes,
  exercises,
  measurements,
  selectedExerciseId,
  onSelectExercise,
}: AthleteProgressViewProps) {
  const [athleteId, setAthleteId] = useState(athletes[0]?.id ?? '');
  const [metric, setMetric] = useState<'raw' | 'ratio'>('raw');
  const [compareMultiEx, setCompareMultiEx] = useState(false);
  const [multiExIds, setMultiExIds] = useState<string[]>(() =>
    exercises.slice(0, 2).map((e) => e.id)
  );
  const [includeEstimated, setIncludeEstimated] = useState(true);

  const athlete = athletes.find((a) => a.id === athleteId) ?? athletes[0] ?? null;
  const exercise = exercises.find((e) => e.id === selectedExerciseId) ?? exercises[0] ?? null;

  const supportsRatio = exercise !== null && exercise.weightMode !== 'bodyweight_only';
  const effectiveMetric = supportsRatio ? metric : 'raw';

  const dailySeries = useMemo(() => {
    if (!athlete || !exercise) return [];
    const rows = measurements.filter(
      (m) => m.athleteId === athlete.id && m.exerciseId === exercise.id
    );
    const best = aggregateDailyBest(rows, exercise, includeEstimated);

    return best.map((m) => {
      const eff = getEffectiveScore(m, exercise, includeEstimated);
      const score = eff?.score ?? 0;
      const ratio = getBodyweightRatioPct(score, m.bodyweightSnapshotKg, exercise.weightMode);
      const leftRatio =
        m.valueLeft != null
          ? getBodyweightRatioPct(m.valueLeft, m.bodyweightSnapshotKg, exercise.weightMode)
          : null;
      const rightRatio =
        m.valueRight != null
          ? getBodyweightRatioPct(m.valueRight, m.bodyweightSnapshotKg, exercise.weightMode)
          : null;
      const asym =
        exercise.laterality === 'unilateral' ? getAsymmetry(m.valueLeft, m.valueRight) : null;

      return {
        date: m.date,
        label: formatDateShort(m.date),
        value: effectiveMetric === 'ratio' ? (ratio != null ? Math.round(ratio * 10) / 10 : null) : score,
        left:
          effectiveMetric === 'ratio'
            ? leftRatio != null
              ? Math.round(leftRatio * 10) / 10
              : null
            : m.valueLeft ?? null,
        right:
          effectiveMetric === 'ratio'
            ? rightRatio != null
              ? Math.round(rightRatio * 10) / 10
              : null
            : m.valueRight ?? null,
        asymPct: asym?.pct ?? null,
        asymStronger: asym?.stronger ?? null,
        bw: m.bodyweightSnapshotKg ?? null,
        isEst: eff?.isEstimated ?? false,
      };
    });
  }, [athlete, exercise, measurements, includeEstimated, effectiveMetric]);

  const validPoints = dailySeries.filter((d) => d.value !== null) as Array<
    (typeof dailySeries)[number] & { value: number }
  >;

  const prPoint = useMemo(() => {
    if (validPoints.length === 0) return null;
    return validPoints.reduce((best, p) => (p.value > best.value ? p : best), validPoints[0]);
  }, [validPoints]);

  const latestPoint = validPoints[validPoints.length - 1] ?? null;
  const progressionPct = getProgressionPct(validPoints);

  // Série normalisée (% depuis la première mesure) pour comparer plusieurs exercices
  const multiExChart = useMemo(() => {
    if (!compareMultiEx || !athlete || multiExIds.length === 0) return { data: [], activeEx: [] };
    const activeEx = exercises.filter((e) => multiExIds.includes(e.id));
    const dateSet = new Set<string>();
    const seriesByEx = new Map<string, Map<string, number>>();

    for (const ex of activeEx) {
      const rows = measurements.filter(
        (m) => m.athleteId === athlete.id && m.exerciseId === ex.id
      );
      const best = aggregateDailyBest(rows, ex, includeEstimated);
      if (best.length === 0) continue;
      const firstScore = getEffectiveScore(best[0], ex, includeEstimated)?.score;
      if (!firstScore || firstScore <= 0) continue;
      const map = new Map<string, number>();
      for (const m of best) {
        const sc = getEffectiveScore(m, ex, includeEstimated)?.score;
        if (sc == null) continue;
        map.set(m.date, Math.round(((sc - firstScore) / firstScore) * 1000) / 10);
        dateSet.add(m.date);
      }
      seriesByEx.set(ex.id, map);
    }

    const sortedDates = Array.from(dateSet).sort((a, b) => a.localeCompare(b));
    const data = sortedDates.map((d) => {
      const row: Record<string, string | number | null> = {
        date: d,
        label: formatDateShort(d),
      };
      for (const ex of activeEx) {
        row[ex.id] = seriesByEx.get(ex.id)?.get(d) ?? null;
      }
      return row;
    });

    return { data, activeEx };
  }, [compareMultiEx, athlete, multiExIds, exercises, measurements, includeEstimated]);

  const toggleMultiEx = (id: string) => {
    setMultiExIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  if (!athlete || !exercise) return null;

  return (
    <div className="space-y-3.5">
      <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-2 gap-2">
          <select
            value={athlete.id}
            onChange={(e) => setAthleteId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {athletes.map((a) => (
              <option key={a.id} value={a.id}>
                {getAthleteDisplayName(a)}
              </option>
            ))}
          </select>

          <SegmentedControl
            size="sm"
            value={compareMultiEx ? 'multi' : 'single'}
            onChange={(v) => setCompareMultiEx(v === 'multi')}
            options={[
              { value: 'single', label: '1 exercice' },
              { value: 'multi', label: 'Multi-exos (%)' },
            ]}
          />
        </div>

        {!compareMultiEx ? (
          <>
            <select
              value={exercise.id}
              onChange={(e) => onSelectExercise(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {exercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>

            {supportsRatio && (
              <SegmentedControl
                size="sm"
                value={effectiveMetric}
                onChange={setMetric}
                options={[
                  { value: 'raw', label: `Valeur (${formatUnit(exercise.unit)})` },
                  { value: 'ratio', label: 'Ratio % PDC' },
                ]}
              />
            )}
          </>
        ) : (
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-slate-500">
              Sélectionnez jusqu’à 3 exercices pour comparer la progression relative (% depuis la 1re
              mesure) :
            </p>
            <div className="flex flex-wrap gap-1.5">
              {exercises.map((ex) => {
                const active = multiExIds.includes(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => toggleMultiEx(ex.id)}
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? 'bg-orange-600 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {ex.shortName || ex.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
          <input
            type="checkbox"
            checked={includeEstimated}
            onChange={(e) => setIncludeEstimated(e.target.checked)}
            className="h-3.5 w-3.5 accent-orange-600"
          />
          Inclure les 1RM estimées (~) sur les courbes
        </label>
      </div>

      {!compareMultiEx ? (
        validPoints.length === 0 ? (
          <EmptyState
            icon={<TrendingUp className="h-6 w-6" />}
            title="Pas encore de courbe"
            description="Enregistrez au moins une mesure pour ce grimpeur sur cet exercice."
          />
        ) : (
          <>
            {/* KPI cards */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-900">
                <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Record
                </div>
                <div className="mt-1 text-base font-extrabold text-slate-900 tabular-nums dark:text-white">
                  {prPoint
                    ? `${formatNumber(prPoint.value)} ${effectiveMetric === 'ratio' ? '%' : formatUnit(exercise.unit)}`
                    : '—'}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-900">
                <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Progression
                </div>
                <div
                  className={`mt-1 text-base font-extrabold tabular-nums ${
                    progressionPct == null
                      ? 'text-slate-400'
                      : progressionPct >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {progressionPct != null
                    ? `${progressionPct > 0 ? '+' : ''}${formatNumber(progressionPct)} %`
                    : '—'}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-900">
                <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  {exercise.laterality === 'unilateral' ? 'Asymétrie' : 'Séances'}
                </div>
                <div className="mt-1 text-base font-extrabold text-slate-900 tabular-nums dark:text-white">
                  {exercise.laterality === 'unilateral'
                    ? latestPoint?.asymPct != null
                      ? `${formatNumber(latestPoint.asymPct)} %`
                      : '—'
                    : validPoints.length}
                </div>
              </div>
            </div>

            {/* Graphique principal */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Évolution ({effectiveMetric === 'ratio' ? '% PDC' : formatUnit(exercise.unit)})
                </h3>
                {exercise.laterality === 'unilateral' && (
                  <div className="flex items-center gap-3 text-[11px] font-semibold">
                    <span className="flex items-center gap-1 text-sky-600">
                      <span className="h-2 w-2 rounded-full bg-sky-600" /> G
                    </span>
                    <span className="flex items-center gap-1 text-orange-600">
                      <span className="h-2 w-2 rounded-full bg-orange-600" /> D
                    </span>
                  </div>
                )}
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailySeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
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
                    {exercise.laterality === 'unilateral' ? (
                      <>
                        <Line
                          type="monotone"
                          dataKey="left"
                          name="Gauche"
                          stroke="#0284c7"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                          connectNulls
                        />
                        <Line
                          type="monotone"
                          dataKey="right"
                          name="Droite"
                          stroke="#ea580c"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                          connectNulls
                        />
                      </>
                    ) : (
                      <Line
                        type="monotone"
                        dataKey="value"
                        name={effectiveMetric === 'ratio' ? '% PDC' : formatUnit(exercise.unit)}
                        stroke="#ea580c"
                        strokeWidth={2.8}
                        dot={{ r: 4.5 }}
                        connectNulls
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Graphique d'asymétrie pour unilatéral */}
            {exercise.laterality === 'unilateral' &&
              dailySeries.some((d) => d.asymPct !== null) && (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="mb-1 text-sm font-bold text-slate-900 dark:text-white">
                    Évolution de l’asymétrie G/D (%)
                  </h3>
                  <p className="mb-3 text-[11px] text-slate-500">
                    Objectif : sous la ligne des 5 % (équilibre gauche/droite).
                  </p>
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={dailySeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                        <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <YAxis domain={[0, 'auto']} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <Tooltip
                          formatter={(val) => [`${formatNumber(Number(val))} %`, 'Asymétrie']}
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
                        <ReferenceLine y={5} stroke="#10b981" strokeDasharray="4 4" />
                        <ReferenceLine y={10} stroke="#f59e0b" strokeDasharray="4 4" />
                        <Line
                          type="monotone"
                          dataKey="asymPct"
                          name="Asymétrie %"
                          stroke="#8b5cf6"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                          connectNulls
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
          </>
        )
      ) : multiExChart.data.length === 0 ? (
        <EmptyState
          icon={<TrendingUp className="h-6 w-6" />}
          title="Pas assez de données"
          description="Sélectionnez des exercices où ce grimpeur a des mesures."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
            Progression relative (% depuis la 1re mesure)
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={multiExChart.data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" unit="%" />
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
                  formatter={(v) => [`${Number(v) > 0 ? '+' : ''}${formatNumber(Number(v))} %`]}
                />
                <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="3 3" />
                {multiExChart.activeEx.map((ex, i) => (
                  <Line
                    key={ex.id}
                    type="monotone"
                    dataKey={ex.id}
                    name={ex.shortName || ex.name}
                    stroke={MULTI_COLORS[i % MULTI_COLORS.length]}
                    strokeWidth={2.5}
                    dot={{ r: 3.5 }}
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
