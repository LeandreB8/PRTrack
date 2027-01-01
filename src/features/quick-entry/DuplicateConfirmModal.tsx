import { AlertCircle } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { formatDateShort, getAthleteDisplayName } from '../../domain/format';
import { formatMeasurementSummary } from '../../domain/metrics';
import type { Athlete, Exercise, Measurement } from '../../types/models';

interface DuplicateConfirmModalProps {
  open: boolean;
  athlete: Athlete | null;
  exercise: Exercise | null;
  date: string;
  existing: Measurement | null;
  newSummary: string;
  onReplace: () => void;
  onAddSecond: () => void;
  onCancel: () => void;
}

export function DuplicateConfirmModal({
  open,
  athlete,
  exercise,
  date,
  existing,
  newSummary,
  onReplace,
  onAddSecond,
  onCancel,
}: DuplicateConfirmModalProps) {
  if (!existing || !athlete || !exercise) return null;

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title="Mesure déjà enregistrée"
      subtitle={`${getAthleteDisplayName(athlete)} · ${formatDateShort(date)}`}
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-3.5 text-sm text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-semibold">
              Une valeur existe déjà pour « {exercise.shortName || exercise.name} » ce jour-là :
            </p>
            <p className="mt-1 text-base font-extrabold tabular-nums">
              {formatMeasurementSummary(existing, exercise)}
            </p>
            <p className="mt-1 text-xs opacity-80">
              Nouvelle saisie : <strong className="tabular-nums">{newSummary}</strong>
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={onReplace}
            className="w-full rounded-xl bg-orange-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-500"
          >
            Remplacer la mesure du jour
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="w-full rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onAddSecond}
            className="w-full rounded-xl py-2 text-xs font-semibold text-slate-500 underline-offset-2 transition hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
          >
            Ajouter comme 2e entrée aujourd’hui
          </button>
        </div>
      </div>
    </Modal>
  );
}
