import { useMemo, useState } from 'react';
import type { Exercise } from '../../types/models';

interface ExerciseQuickPickerProps {
  exercises: Exercise[];
  selectedExerciseId: string;
  onSelectExercise: (id: string) => void;
}

export function ExerciseQuickPicker({
  exercises,
  selectedExerciseId,
  onSelectExercise,
}: ExerciseQuickPickerProps) {
  const [selectedCategory, setSelectedCategory] = useState('Tous');

  const categories = useMemo(
    () =>
      Array.from(new Set(exercises.map((e) => e.category))).sort((a, b) =>
        a.localeCompare(b, 'fr')
      ),
    [exercises]
  );

  // Regroupe les variantes par movementGroup pour éviter d'encombrer la grille
  const groupedItems = useMemo(() => {
    const filtered =
      selectedCategory === 'Tous'
        ? exercises
        : exercises.filter((e) => e.category === selectedCategory);

    const groups = new Map<string, Exercise[]>();
    for (const ex of filtered) {
      const key = ex.movementGroup || ex.name;
      const list = groups.get(key) ?? [];
      list.push(ex);
      groups.set(key, list);
    }

    return Array.from(groups.entries()).map(([groupName, variants]) => ({
      groupName,
      variants,
    }));
  }, [exercises, selectedCategory]);

  return (
    <div className="space-y-2">
      {/* Filtres par catégorie */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {['Tous', ...categories].map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                active
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Groupes d'exercices */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
        {groupedItems.map(({ groupName, variants }) => {
          const isGroupActive = variants.some((v) => v.id === selectedExerciseId);
          const displayLabel =
            variants.length > 1
              ? groupName
              : variants[0].shortName || variants[0].name;

          return (
            <button
              key={groupName}
              type="button"
              onClick={() => {
                if (!isGroupActive) {
                  onSelectExercise(variants[0].id);
                }
              }}
              className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                isGroupActive
                  ? 'border-orange-500 bg-orange-50 text-orange-700 shadow-xs dark:border-orange-500 dark:bg-orange-500/15 dark:text-orange-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {displayLabel}
              {variants.length > 1 && (
                <span className="ml-1.5 rounded bg-black/5 px-1 py-0.5 text-[10px] font-semibold dark:bg-white/10">
                  {variants.length}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
