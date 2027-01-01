import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { ScatterChart as ScatterIcon } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { formatNumber, formatUnit, getAthleteDisplayName } from '../../domain/format';
import { getAthleteClimbingScore, scoreToGrade } from '../../domain/grades';
import { getBestMeasurement, getBodyweightRatioPct, getEffectiveScore } from '../../domain/metrics';
import type { Athlete, Exercise, Measurement } from '../../types/models';

interface ScatterViewProps {
  athletes: Athlete[];
  exercises: Exercise[];
  measurements: Measurement[];
  selectedExerciseId: string;
  onSelectExercise: (id: string) => void;
}

export function ScatterView({
  athletes,
  exercises,
  measurements,
  selectedExerciseId,
  onSelectExercise,
}: ScatterViewProps) {
  const [discipline, setDiscipline] = useState<'boulder' | 'route'>('boulder');
  const [tier, setTier] = useState<'regular' | 'max'>('regular');
  const [metric, setMetric] = useState<'ratio' | 'raw'>('ratio');

  const exercise = exercises.find((e) => e.id === selectedExerciseId) ?? exercises[0] ?? null;
  const supportsRatio = exercise !== null && exercise.weightMode !== 'bodyweight_only';
  const effectiveMetric = supportsRatio ? metric : 'raw';

  const points = useMemo(() => {
    if (!exercise) return [];
    return athletes
      .map((a) => {
        const gradeScore = getAthleteClimbingScore(a, discipline, tier);
        if (gradeScore === null) return null;

        const rows = measurements.filter(
          (m) => m.athleteId === a.id && m.exerciseId === exercise.id
        );
        const best = getBestMeasurement(rows, exercise, {
          includeEstimated: false,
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
        const y = effectiveMetric === 'ratio' ? ratio : eff.score;
        if (y === null) return null;

        return {
          name: getAthleteDisplayName(a),
          gradeScore,
          gradeLabel: scoreToGrade(gradeScore, discipline),
          y: Math.round(y * 10) / 10,
          raw: Math.round(eff.score * 10) / 10,
          ratio: ratio != null ? Math.round(ratio * 10) / 10 : null,
        };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);
  }, [athletes, measurements, exercise, discipline, tier, effectiveMetric]);

  if (!exercise) return null;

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

        <div className="grid grid-cols-2 gap-2">
          <SegmentedControl
            size="sm"
            value={discipline}
            onChange={setDiscipline}
            options={[
              { value: 'boulder', label: 'Bloc' },
              { value: 'route', label: 'Voie' },
            ]}
          />
          <SegmentedControl
            size="sm"
            value={tier}
            onChange={setTier}
            options={[
              { value: 'regular', label: 'Régulier' },
              { value: 'max', label: 'Max' },
            ]}
          />
        </div>

        {supportsRatio && (
          <SegmentedControl
            size="sm"
            value={effectiveMetric}
            onChange={setMetric}
            options={[
              { value: 'ratio', label: 'Force relative (% PDC)' },
              { value: 'raw', label: `Valeur brute (${formatUnit(exercise.unit)})` },
            ]}
          />
        )}
      </div>

      {points.length === 0 ? (
        <EmptyState
          icon={<ScatterIcon className="h-6 w-6" />}
          title="Pas de corrélation à afficher"
          description="Renseignez la cotation escalade dans les profils (et le poids pour % PDC) pour afficher le nuage de points."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-1 text-sm font-bold text-slate-900 dark:text-white">
            Force vs niveau d’escalade ({discipline === 'boulder' ? 'Bloc' : 'Voie'}{' '}
            {tier === 'regular' ? 'régulier' : 'max'})
          </h3>
          <p className="mb-3 text-[11px] text-slate-500">
            Chaque point représente un grimpeur. Touchez un point pour voir le détail.
          </p>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, left: -10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis
                  type="number"
                  dataKey="gradeScore"
                  name="Niveau"
                  domain={['dataMin - 1', 'dataMax + 1']}
                  tickFormatter={(v) => scoreToGrade(Number(v), discipline)}
                  tick={{ fontSize: 11 }}
                  stroke="#94a3b8"
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name={effectiveMetric === 'ratio' ? '% PDC' : formatUnit(exercise.unit)}
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 11 }}
                  stroke="#94a3b8"
                />
                <ZAxis range={[90, 90]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload as (typeof points)[number];
                    return (
                      <div className="rounded-xl bg-slate-900 px-3 py-2 text-xs text-white shadow-lg">
                        <div className="font-bold">{p.name}</div>
                        <div className="text-slate-300">Niveau : {p.gradeLabel}</div>
                        <div className="font-semibold text-orange-400 tabular-nums">
                          {formatNumber(p.raw)} {formatUnit(exercise.unit)}
                          {p.ratio !== null ? ` · ${formatNumber(p.ratio)} % PDC` : ''}
                        </div>
                      </div>
                    );
                  }}
                />
                <Scatter data={points} fill="#ea580c" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
