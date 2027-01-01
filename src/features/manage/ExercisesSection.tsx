import { useMemo, useState } from 'react';
import { Archive, Dumbbell, Pencil, Plus, RotateCcw } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { createExercise, setExerciseArchived, updateExercise } from '../../db/repository';
import { useUndoToast } from '../../hooks/useUndoToast';
import type { Exercise, ExerciseInput } from '../../types/models';
import { ExerciseFormModal } from './ExerciseFormModal';

interface ExercisesSectionProps {
  exercises: Exercise[];
}

const WEIGHT_MODE_LABELS = {
  external_load: 'Charge ext.',
  bodyweight_plus_load: 'PDC + lest',
  bodyweight_only: 'PDC seul',
};

export function ExercisesSection({ exercises }: ExercisesSectionProps) {
  const { showToast } = useUndoToast();
  const [selectedCategory, setSelectedCategory] = useState('Tous');
  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(exercises.map((e) => e.category))).sort((a, b) => a.localeCompare(b, 'fr')),
    [exercises]
  );

  const existingGroups = useMemo(
    () => Array.from(new Set(exercises.map((e) => e.movementGroup))).sort((a, b) => a.localeCompare(b, 'fr')),
    [exercises]
  );

  const filtered = useMemo(
    () =>
      exercises.filter((e) => {
        if (!showArchived && e.archived) return false;
        if (selectedCategory !== 'Tous' && e.category !== selectedCategory) return false;
        return true;
      }),
    [exercises, selectedCategory, showArchived]
  );

  const handleSave = async (input: ExerciseInput) => {
    if (editingExercise) {
      await updateExercise(editingExercise.id, input);
      showToast('Exercice mis à jour', { tone: 'success' });
    } else {
      await createExercise(input);
      showToast('Exercice ajouté au catalogue', { tone: 'success' });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto pb-1">
          {['Tous', ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingExercise(null);
            setModalOpen(true);
          }}
          className="flex shrink-0 items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-orange-500"
        >
          <Plus className="h-4 w-4" />
          Ajouter
        </button>
      </div>

      <label className="flex cursor-pointer items-center gap-2 px-1 text-xs font-medium text-slate-600 dark:text-slate-400">
        <input
          type="checkbox"
          checked={showArchived}
          onChange={(e) => setShowArchived(e.target.checked)}
          className="h-3.5 w-3.5 accent-orange-600"
        />
        Afficher les exercices archivés
      </label>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Dumbbell className="h-6 w-6" />}
          title="Aucun exercice"
          description="Créez un nouvel exercice pour cette catégorie."
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((ex) => (
            <div
              key={ex.id}
              className={`rounded-2xl border bg-white p-4 shadow-xs transition dark:bg-slate-900 ${
                ex.archived
                  ? 'border-dashed border-slate-300 opacity-70 dark:border-slate-700'
                  : 'border-slate-200/80 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900 dark:text-slate-100">{ex.name}</h3>
                    {ex.archived && (
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        Archivé
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <span className="rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-700 dark:bg-orange-500/15 dark:text-orange-300">
                      {ex.category}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {ex.unit}
                    </span>
                    <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                      {ex.laterality === 'unilateral' ? 'Unilatéral G/D' : 'Bilatéral'}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                      {WEIGHT_MODE_LABELS[ex.weightMode]}
                    </span>
                    {ex.movementGroup !== ex.name && (
                      <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                        Groupe : {ex.movementGroup}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingExercise(ex);
                      setModalOpen(true);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    title="Modifier"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await setExerciseArchived(ex.id, !ex.archived);
                      showToast(
                        ex.archived
                          ? 'Exercice restauré'
                          : 'Exercice archivé (historique conservé)'
                      );
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    title={ex.archived ? 'Restaurer' : 'Archiver'}
                  >
                    {ex.archived ? <RotateCcw className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {ex.protocol && (
                <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {ex.protocol}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <ExerciseFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        exercise={editingExercise}
        existingCategories={categories}
        existingGroups={existingGroups}
        onSubmit={handleSave}
      />
    </div>
  );
}
