import { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { formatDateShort, formatNumber, getAthleteDisplayName } from '../../domain/format';
import { getAthleteClimbingScore, gradeToScore, BOULDER_GRADES, ROUTE_GRADES } from '../../domain/grades';
import {
  formatMeasurementSummary,
  getBestMeasurement,
  getBodyweightRatioPct,
  getEffectiveScore,
} from '../../domain/metrics';
import type { Athlete, Exercise, Measurement, Sex } from '../../types/models';

interface LeaderboardViewProps {
  athletes: Athlete[];
  exercises: Exercise[];
  measurements: Measurement[];
  selectedExerciseId: string;
  onSelectExercise: (id: string) => void;
}

export function LeaderboardView({
  athletes,
  exercises,
  measurements,
  selectedExerciseId,
  onSelectExercise,
}: LeaderboardViewProps) {
  const [metric, setMetric] = useState<'raw' | 'ratio'>('raw');
  const [windowMode, setWindowMode] = useState<'pr' | 'recent'>('pr');
  const [sexFilter, setSexFilter] = useState<'all' | Sex>('all');
  const [gradeFilterType, setGradeFilterType] = useState<'all' | 'boulder' | 'route'>('all');
  const [minGrade, setMinGrade] = useState('');
  const [includeEstimated, setIncludeEstimated] = useState(false);

  const exercise = exercises.find((e) => e.id === selectedExerciseId) ?? exercises[0] ?? null;
  const supportsRatio = exercise !== null && exercise.weightMode !== 'bodyweight_only';

  const effectiveMetric = supportsRatio ? metric : 'raw';

  const rankedRows = useMemo(() => {
    if (!exercise) return [];
    const minScore = gradeFilterType !== 'all' && minGrade ? gradeToScore(minGrade) : null;

    const rows = athletes
      .filter((a) => {
        if (sexFilter !== 'all' && a.sex !== sexFilter) return false;
        if (minScore !== null && gradeFilterType !== 'all') {
          const score = getAthleteClimbingScore(a, gradeFilterType, 'regular');
          if (score === null || score < minScore) return false;
        }
        return true;
      })
      .map((athlete) => {
        const athMeasurements = measurements.filter(
          (m) => m.athleteId === athlete.id && m.exerciseId === exercise.id
        );
        const best = getBestMeasurement(athMeasurements, exercise, {
          includeEstimated,
          sinceDays: windowMode === 'recent' ? 90 : undefined,
          byRatio: effectiveMetric === 'ratio',
        });
        if (!best) return null;

        const eff = getEffectiveScore(best, exercise, includeEstimated);
        if (!eff) return null;

        const ratio = getBodyweightRatioPct(
          eff.score,
          best.bodyweightSnapshotKg,
          exercise.weightMode
        );

        const rankValue = effectiveMetric === 'ratio' ? ratio ?? -Infinity : eff.score;
        return {
          athlete,
          measurement: best,
          score: eff.score,
          isEstimated: eff.isEstimated,
          ratio,
          rankValue,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.rankValue - a.rankValue);

    return rows;
  }, [
    athletes,
    measurements,
    exercise,
    sexFilter,
    gradeFilterType,
    minGrade,
    includeEstimated,
    windowMode,
    effectiveMetric,
  ]);

  if (!exercise) return null;

  return (
    <div className="space-y-3.5">
      <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <select
          value={exercise.id}
          onChange={(e) => onSelectExercise(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          {exercises.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.name} ({ex.category})
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <SegmentedControl
            size="sm"
            value={effectiveMetric}
            onChange={setMetric}
            options={
              supportsRatio
                ? [
                    { value: 'raw', label: 'Valeur brute' },
                    { value: 'ratio', label: '% PDC' },
                  ]
                : [{ value: 'raw', label: 'Valeur brute' }]
            }
          />
          <SegmentedControl
            size="sm"
            value={windowMode}
            onChange={setWindowMode}
            options={[
              { value: 'pr', label: 'PR absolu' },
              { value: 'recent', label: 'Forme 90j' },
            ]}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={sexFilter}
            onChange={(e) => setSexFilter(e.target.value as 'all' | Sex)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">Tous sexes</option>
            <option value="M">Hommes</option>
            <option value="F">Femmes</option>
            <option value="other">Autre</option>
          </select>

          <div className="flex gap-1.5">
            <select
              value={gradeFilterType}
              onChange={(e) => {
                setGradeFilterType(e.target.value as 'all' | 'boulder' | 'route');
                setMinGrade('');
              }}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="all">Tous niveaux</option>
              <option value="boulder">Bloc ≥</option>
              <option value="route">Voie ≥</option>
            </select>

            {gradeFilterType !== 'all' && (
              <select
                value={minGrade}
                onChange={(e) => setMinGrade(e.target.value)}
                className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-1.5 py-2 text-xs font-semibold text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">Min</option>
                {(gradeFilterType === 'boulder' ? BOULDER_GRADES : ROUTE_GRADES).map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {exercise.supportsRepsOverride && (
          <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
            <input
              type="checkbox"
              checked={includeEstimated}
              onChange={(e) => setIncludeEstimated(e.target.checked)}
              className="h-3.5 w-3.5 accent-orange-600"
            />
            Inclure les 1RM estimées (~) dans ce classement
          </label>
        )}
      </div>

      {rankedRows.length === 0 ? (
        <EmptyState
          icon={<Trophy className="h-6 w-6" />}
          title="Aucune donnée classable"
          description={
            effectiveMetric === 'ratio'
              ? 'Vérifiez que les profils ont un poids renseigné et des mesures sur cet exercice.'
              : 'Aucune mesure ne correspond à ces filtres.'
          }
        />
      ) : (
        <div className="space-y-2">
          {rankedRows.map((row, idx) => {
            const medalClass =
              idx === 0
                ? 'bg-amber-400 text-amber-950'
                : idx === 1
                  ? 'bg-slate-300 text-slate-900'
                  : idx === 2
                    ? 'bg-orange-300 text-orange-950'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';

            return (
              <div
                key={row.athlete.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold tabular-nums ${medalClass}`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-bold text-slate-900 dark:text-white">
                        {getAthleteDisplayName(row.athlete)}
                      </span>
                      {row.isEstimated && (
                        <span className="rounded bg-amber-100 px-1 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                          ~
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {row.athlete.boulderRegularGrade ? `Bloc ${row.athlete.boulderRegularGrade}` : ''}
                      {row.athlete.boulderRegularGrade && row.athlete.routeRegularGrade ? ' · ' : ''}
                      {row.athlete.routeRegularGrade ? `Voie ${row.athlete.routeRegularGrade}` : ''}
                      {(row.athlete.boulderRegularGrade || row.athlete.routeRegularGrade) ? ' · ' : ''}
                      {formatDateShort(row.measurement.date)}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  {effectiveMetric === 'ratio' && row.ratio !== null ? (
                    <>
                      <div className="text-base font-extrabold text-orange-600 tabular-nums dark:text-orange-400">
                        {formatNumber(row.ratio)} % PDC
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {formatMeasurementSummary(row.measurement, exercise)}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-base font-extrabold text-slate-900 tabular-nums dark:text-white">
                        {formatMeasurementSummary(row.measurement, exercise)}
                      </div>
                      {row.ratio !== null && (
                        <div className="text-[11px] font-semibold text-orange-600 tabular-nums dark:text-orange-400">
                          {formatNumber(row.ratio)} % PDC
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
