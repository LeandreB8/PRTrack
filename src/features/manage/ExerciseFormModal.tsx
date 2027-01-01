import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../../components/ui/Modal';
import type { Exercise, ExerciseInput, ExerciseUnit, Laterality, WeightMode } from '../../types/models';

interface ExerciseFormModalProps {
  open: boolean;
  onClose: () => void;
  exercise?: Exercise | null;
  existingGroups: string[];
  existingCategories: string[];
  onSubmit: (input: ExerciseInput) => Promise<void>;
}

const DEFAULT_CATEGORIES = ['Doigts', 'Tirage', 'Poussée', 'Jambes', 'Gainage'];

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-orange-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-orange-500 dark:focus:bg-slate-900';
const labelCls = 'mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400';

export function ExerciseFormModal({
  open,
  onClose,
  exercise,
  existingGroups,
  existingCategories,
  onSubmit,
}: ExerciseFormModalProps) {
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [category, setCategory] = useState('Doigts');
  const [customCategoryMode, setCustomCategoryMode] = useState(false);
  const [movementGroup, setMovementGroup] = useState('');
  const [variantLabel, setVariantLabel] = useState('');
  const [unit, setUnit] = useState<ExerciseUnit>('kg');
  const [laterality, setLaterality] = useState<Laterality>('bilateral');
  const [weightMode, setWeightMode] = useState<WeightMode>('external_load');
  const [supportsRepsOverride, setSupportsRepsOverride] = useState(false);
  const [protocol, setProtocol] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setName(exercise?.name ?? '');
    setShortName(exercise?.shortName ?? '');
    const initialCat = exercise?.category ?? 'Doigts';
    setCategory(initialCat);
    const knownCats = new Set([...DEFAULT_CATEGORIES, ...existingCategories]);
    setCustomCategoryMode(!knownCats.has(initialCat));
    setMovementGroup(exercise?.movementGroup ?? '');
    setVariantLabel(exercise?.variantLabel ?? '');
    setUnit(exercise?.unit ?? 'kg');
    setLaterality(exercise?.laterality ?? 'bilateral');
    setWeightMode(exercise?.weightMode ?? 'external_load');
    setSupportsRepsOverride(exercise?.supportsRepsOverride ?? false);
    setProtocol(exercise?.protocol ?? '');
  }, [open, exercise]);

  const categorySuggestions = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...existingCategories.filter((c) => c !== 'Autre')])
  );

  const handleUnitChange = (nextUnit: ExerciseUnit) => {
    setUnit(nextUnit);
    if (nextUnit !== 'kg') {
      setWeightMode('bodyweight_only');
      setSupportsRepsOverride(false);
    } else if (weightMode === 'bodyweight_only') {
      setWeightMode('external_load');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Le nom de l’exercice est obligatoire.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        name: name.trim(),
        shortName: shortName.trim() || undefined,
        category: category.trim() || 'Autre',
        movementGroup: movementGroup.trim() || name.trim(),
        variantLabel: variantLabel.trim() || undefined,
        unit,
        laterality,
        weightMode,
        supportsRepsOverride: unit === 'kg' ? supportsRepsOverride : false,
        protocol: protocol.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={exercise ? 'Modifier l’exercice' : 'Nouvel exercice'}
      subtitle="Ajoutez n’importe quel test escalade, calisthénie ou muscu."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label className={labelCls}>Nom complet *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Suspension 15 mm (bras tendus)"
            className={inputCls}
            autoFocus={!exercise}
          />
        </div>

        <div>
          <label className={labelCls}>Nom court (badges)</label>
          <input
            type="text"
            value={shortName}
            onChange={(e) => setShortName(e.target.value)}
            placeholder="Ex: Susp. 15 mm"
            className={inputCls}
          />
        </div>

        <div className="space-y-2">
          <label className={labelCls}>Catégorie</label>
          <div className="flex flex-wrap gap-1.5">
            {categorySuggestions.map((cat) => {
              const active = !customCategoryMode && category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCustomCategoryMode(false);
                    setCategory(cat);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setCustomCategoryMode(true);
                if (categorySuggestions.includes(category)) {
                  setCategory('');
                }
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                customCategoryMode
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'border border-dashed border-slate-300 text-slate-600 hover:border-orange-400 hover:text-orange-600 dark:border-slate-600 dark:text-slate-400 dark:hover:border-orange-500 dark:hover:text-orange-400'
              }`}
            >
              + Autre
            </button>
          </div>
          {customCategoryMode && (
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Nom de la nouvelle catégorie…"
              className={inputCls}
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Groupe de mouvement</label>
            <input
              type="text"
              value={movementGroup}
              onChange={(e) => setMovementGroup(e.target.value)}
              placeholder="Ex: Tractions"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Libellé variante</label>
            <input
              type="text"
              value={variantLabel}
              onChange={(e) => setVariantLabel(e.target.value)}
              placeholder="Ex: Lesté (kg), Max (reps)"
              className={inputCls}
            />
          </div>
        </div>
        {existingGroups.length > 0 && (
          <div className="no-scrollbar -mt-1 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="shrink-0 text-[11px] font-medium text-slate-400">Existants :</span>
            {existingGroups.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setMovementGroup(g)}
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                  movementGroup === g
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        )}
        <p className="-mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Deux exercices du même groupe (ex: « Tractions ») affichent un switch rapide en saisie.
        </p>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className={labelCls}>Unité</label>
            <select
              value={unit}
              onChange={(e) => handleUnitChange(e.target.value as ExerciseUnit)}
              className={inputCls}
            >
              <option value="kg">kg</option>
              <option value="reps">reps</option>
              <option value="sec">sec</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Latéralité</label>
            <select
              value={laterality}
              onChange={(e) => setLaterality(e.target.value as Laterality)}
              className={inputCls}
            >
              <option value="bilateral">Bilatéral</option>
              <option value="unilateral">Unilatéral (G/D)</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Calcul poids</label>
            <select
              value={weightMode}
              onChange={(e) => setWeightMode(e.target.value as WeightMode)}
              className={inputCls}
            >
              <option value="external_load">Charge ext.</option>
              <option value="bodyweight_plus_load">PDC + lest</option>
              <option value="bodyweight_only">PDC seul</option>
            </select>
          </div>
        </div>

        {unit === 'kg' && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/60">
            <input
              type="checkbox"
              checked={supportsRepsOverride}
              onChange={(e) => setSupportsRepsOverride(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-orange-600"
            />
            <span className="text-xs text-slate-700 dark:text-slate-300">
              <strong className="block font-semibold text-slate-900 dark:text-slate-100">
                Autoriser la saisie de reps (ex: 2RM, 3RM)
              </strong>
              Calcule une 1RM estimée marquée « ~ », séparée du classement officiel 1RM réelle.
            </span>
          </label>
        )}

        <div>
          <label className={labelCls}>Description / Protocole standardisé</label>
          <textarea
            rows={4}
            value={protocol}
            onChange={(e) => setProtocol(e.target.value)}
            placeholder="Prise, posture, temps de maintien, amplitude, repos entre essais…"
            className={inputCls}
          />
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-xl bg-orange-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-500 disabled:opacity-60"
          >
            {saving ? 'Enregistrement…' : exercise ? 'Mettre à jour' : 'Ajouter'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
