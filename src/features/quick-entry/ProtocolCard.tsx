import { useState } from 'react';
import { BookOpen, Maximize2 } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import type { Exercise } from '../../types/models';

interface ProtocolCardProps {
  exercise: Exercise;
}

const WEIGHT_MODE_DESC = {
  external_load: 'Charge externe (on saisit uniquement la charge tirée/poussée)',
  bodyweight_plus_load: 'Poids de corps + lest (on saisit uniquement le lest ajouté)',
  bodyweight_only: 'Poids de corps seul (sans lest)',
};

export function ProtocolCard({ exercise }: ProtocolCardProps) {
  const [expanded, setExpanded] = useState(false);

  if (!exercise.protocol?.trim()) return null;

  return (
    <>
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 px-3.5 py-2.5 dark:border-slate-700/80 dark:bg-slate-800/60">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            <BookOpen className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
            Protocole
          </div>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:text-orange-600 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
          >
            <Maximize2 className="h-3 w-3" />
            Mode lecture
          </button>
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {exercise.protocol}
        </p>
      </div>

      {/* Mode plein écran lisible pour tendre le téléphone à un pote */}
      <Modal
        open={expanded}
        onClose={() => setExpanded(false)}
        title={exercise.name}
        subtitle={`${exercise.category} · ${
          exercise.laterality === 'unilateral' ? 'Unilatéral (Gauche & Droite)' : 'Bilatéral'
        } · ${exercise.unit}`}
      >
        <div className="space-y-4 py-1">
          <div className="rounded-2xl bg-orange-50/70 p-4 dark:bg-orange-500/10">
            <div className="mb-1.5 text-xs font-bold tracking-wider text-orange-700 uppercase dark:text-orange-400">
              Règles du test
            </div>
            <p className="text-base leading-relaxed font-medium text-slate-900 dark:text-slate-100">
              {exercise.protocol}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <strong className="font-semibold text-slate-900 dark:text-white">Mesure : </strong>
            {WEIGHT_MODE_DESC[exercise.weightMode]}
          </div>

          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white dark:bg-white dark:text-slate-900"
          >
            Compris, retour à la saisie
          </button>
        </div>
      </Modal>
    </>
  );
}
