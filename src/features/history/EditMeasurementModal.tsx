import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../../components/ui/Modal';
import { formatUnit, getAthleteDisplayName, parseDecimalInput } from '../../domain/format';
import type { Athlete, Exercise, Measurement } from '../../types/models';

interface EditMeasurementModalProps {
  open: boolean;
  onClose: () => void;
  measurement: Measurement | null;
  athlete: Athlete | null;
  exercise: Exercise | null;
  onSave: (
    id: string,
    patch: {
      date: string;
      value?: number;
      valueLeft?: number;
      valueRight?: number;
      reps?: number;
      bodyweightSnapshotKg?: number;
      notes?: string;
    }
  ) => Promise<void>;
}

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 tabular-nums outline-none transition focus:border-orange-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-orange-500 dark:focus:bg-slate-900';
const labelCls = 'mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400';

export function EditMeasurementModal({
  open,
  onClose,
  measurement,
  athlete,
  exercise,
  onSave,
}: EditMeasurementModalProps) {
  const [date, setDate] = useState('');
  const [value, setValue] = useState('');
  const [left, setLeft] = useState('');
  const [right, setRight] = useState('');
  const [reps, setReps] = useState('1');
  const [bwSnapshot, setBwSnapshot] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !measurement) return;
    setError(null);
    setDate(measurement.date);
    setValue(measurement.value != null ? String(measurement.value).replace('.', ',') : '');
    setLeft(measurement.valueLeft != null ? String(measurement.valueLeft).replace('.', ',') : '');
    setRight(
      measurement.valueRight != null ? String(measurement.valueRight).replace('.', ',') : ''
    );
    setReps(String(measurement.reps ?? 1));
    setBwSnapshot(
      measurement.bodyweightSnapshotKg != null
        ? String(measurement.bodyweightSnapshotKg).replace('.', ',')
        : ''
    );
    setNotes(measurement.notes ?? '');
  }, [open, measurement]);

  if (!measurement || !exercise) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedBw = bwSnapshot.trim() ? parseDecimalInput(bwSnapshot) : undefined;
    if (bwSnapshot.trim() && (parsedBw == null || parsedBw <= 0)) {
      setError('Poids snapshot invalide.');
      return;
    }

    if (exercise.laterality === 'unilateral') {
      const l = left.trim() ? parseDecimalInput(left) : undefined;
      const r = right.trim() ? parseDecimalInput(right) : undefined;
      if (l === null || r === null || (l === undefined && r === undefined)) {
        setError('Vérifiez les valeurs gauche / droite.');
        return;
      }
      setSaving(true);
      try {
        await onSave(measurement.id, {
          date,
          valueLeft: l,
          valueRight: r,
          bodyweightSnapshotKg: parsedBw ?? undefined,
          notes: notes.trim() || undefined,
        });
        onClose();
      } finally {
        setSaving(false);
      }
    } else {
      const v = parseDecimalInput(value);
      if (v === null) {
        setError('Valeur principale invalide.');
        return;
      }
      const parsedReps = exercise.supportsRepsOverride
        ? Math.max(1, parseInt(reps, 10) || 1)
        : undefined;
      setSaving(true);
      try {
        await onSave(measurement.id, {
          date,
          value: v,
          reps: parsedReps,
          bodyweightSnapshotKg: parsedBw ?? undefined,
          notes: notes.trim() || undefined,
        });
        onClose();
      } finally {
        setSaving(false);
      }
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Modifier la mesure"
      subtitle={`${athlete ? getAthleteDisplayName(athlete) : ''} · ${exercise.name}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label className={labelCls}>Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
        </div>

        {exercise.laterality === 'unilateral' ? (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Gauche ({formatUnit(exercise.unit)})</label>
              <input
                type="text"
                inputMode="decimal"
                value={left}
                onChange={(e) => setLeft(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Droite ({formatUnit(exercise.unit)})</label>
              <input
                type="text"
                inputMode="decimal"
                value={right}
                onChange={(e) => setRight(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
        ) : (
          <div className={exercise.supportsRepsOverride ? 'grid grid-cols-2 gap-3' : ''}>
            <div>
              <label className={labelCls}>Valeur ({formatUnit(exercise.unit)})</label>
              <input
                type="text"
                inputMode={exercise.unit === 'reps' ? 'numeric' : 'decimal'}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className={inputCls}
              />
            </div>
            {exercise.supportsRepsOverride && (
              <div>
                <label className={labelCls}>Répétitions</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={30}
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                  className={inputCls}
                />
              </div>
            )}
          </div>
        )}

        <div>
          <label className={labelCls}>Poids enregistré ce jour-là (kg)</label>
          <input
            type="text"
            inputMode="decimal"
            value={bwSnapshot}
            onChange={(e) => setBwSnapshot(e.target.value)}
            placeholder="Optionnel"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Note</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optionnel"
            className={inputCls}
          />
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-xl bg-orange-600 py-3 text-sm font-bold text-white hover:bg-orange-500 disabled:opacity-60"
          >
            {saving ? 'Sauvegarde…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
