import { useMemo, useState } from 'react';
import { Archive, Check, Pencil, Plus, RotateCcw, Scale, Search, UserPlus } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { createAthlete, setAthleteArchived, updateAthlete } from '../../db/repository';
import {
  formatNumber,
  getApeIndex,
  getAthleteDisplayName,
  getAthleteInitials,
  getAthleteSearchText,
  parseDecimalInput,
} from '../../domain/format';
import { useUndoToast } from '../../hooks/useUndoToast';
import type { Athlete, AthleteInput, Measurement } from '../../types/models';
import { AthleteFormModal } from './AthleteFormModal';

interface AthletesSectionProps {
  athletes: Athlete[];
  measurements: Measurement[];
}

export function AthletesSection({ athletes, measurements }: AthletesSectionProps) {
  const { showToast } = useUndoToast();
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAthlete, setEditingAthlete] = useState<Athlete | null>(null);
  const [inlineBwId, setInlineBwId] = useState<string | null>(null);
  const [inlineBwValue, setInlineBwValue] = useState('');

  const measurementCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of measurements) {
      map.set(m.athleteId, (map.get(m.athleteId) ?? 0) + 1);
    }
    return map;
  }, [measurements]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return athletes.filter((a) => {
      if (!showArchived && a.archived) return false;
      if (q && !getAthleteSearchText(a).includes(q)) return false;
      return true;
    });
  }, [athletes, search, showArchived]);

  const handleSave = async (input: AthleteInput) => {
    if (editingAthlete) {
      await updateAthlete(editingAthlete.id, input);
      showToast('Profil mis à jour', { tone: 'success' });
    } else {
      await createAthlete(input);
      showToast('Profil créé', { tone: 'success' });
    }
  };

  const handleSaveInlineBw = async (athleteId: string) => {
    const parsed = inlineBwValue.trim() ? parseDecimalInput(inlineBwValue) : undefined;
    if (inlineBwValue.trim() && (parsed == null || parsed <= 0 || parsed > 300)) {
      showToast('Poids invalide', { tone: 'danger' });
      return;
    }
    await updateAthlete(athleteId, { bodyweightKg: parsed ?? undefined });
    setInlineBwId(null);
    showToast('Poids mis à jour (anciens ratios conservés)', { tone: 'success' });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un grimpeur…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-sm outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingAthlete(null);
            setModalOpen(true);
          }}
          className="flex shrink-0 items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-500"
        >
          <Plus className="h-4 w-4" />
          Nouveau
        </button>
      </div>

      <label className="flex cursor-pointer items-center gap-2 px-1 text-xs font-medium text-slate-600 dark:text-slate-400">
        <input
          type="checkbox"
          checked={showArchived}
          onChange={(e) => setShowArchived(e.target.checked)}
          className="h-3.5 w-3.5 accent-orange-600"
        />
        Afficher les profils archivés
      </label>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<UserPlus className="h-6 w-6" />}
          title="Aucun profil"
          description="Ajoutez vos premiers grimpeurs pour commencer à enregistrer des performances."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingAthlete(null);
                setModalOpen(true);
              }}
              className="rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-500"
            >
              + Créer un profil
            </button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((a) => {
            const ape = getApeIndex(a);
            const count = measurementCounts.get(a.id) ?? 0;
            const isEditingBw = inlineBwId === a.id;

            return (
              <div
                key={a.id}
                className={`rounded-2xl border bg-white p-4 shadow-xs transition dark:bg-slate-900 ${
                  a.archived
                    ? 'border-dashed border-slate-300 opacity-70 dark:border-slate-700'
                    : 'border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-sm font-extrabold text-orange-700 dark:bg-orange-500/15 dark:text-orange-400">
                      {getAthleteInitials(a)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate font-bold text-slate-900 dark:text-slate-100">
                          {getAthleteDisplayName(a)}
                        </h3>
                        {a.archived && (
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            Archivé
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {count} mesure{count > 1 ? 's' : ''}
                        {a.sex === 'M' ? ' · H' : a.sex === 'F' ? ' · F' : ''}
                        {ape ? ` · Ape ${ape.diffCm > 0 ? `+${formatNumber(ape.diffCm)}` : formatNumber(ape.diffCm)} cm` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAthlete(a);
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
                        await setAthleteArchived(a.id, !a.archived);
                        showToast(a.archived ? 'Profil restauré' : 'Profil archivé');
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                      title={a.archived ? 'Restaurer' : 'Archiver'}
                    >
                      {a.archived ? <RotateCcw className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Badges poids + cotations */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {isEditingBw ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={inlineBwValue}
                        onChange={(e) => setInlineBwValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleSaveInlineBw(a.id);
                          if (e.key === 'Escape') setInlineBwId(null);
                        }}
                        placeholder="kg"
                        autoFocus
                        className="w-20 rounded-lg border border-orange-400 bg-white px-2 py-1 text-xs font-bold tabular-nums outline-none dark:bg-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveInlineBw(a.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-600 text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setInlineBwId(a.id);
                        setInlineBwValue(
                          a.bodyweightKg != null ? String(a.bodyweightKg).replace('.', ',') : ''
                        );
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 tabular-nums transition hover:bg-orange-50 hover:text-orange-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-orange-500/15 dark:hover:text-orange-300"
                      title="Modifier rapidement le poids"
                    >
                      <Scale className="h-3.5 w-3.5" />
                      {a.bodyweightKg != null ? `${formatNumber(a.bodyweightKg)} kg` : 'Ajouter poids'}
                    </button>
                  )}

                  {(a.boulderRegularGrade || a.boulderMaxGrade) && (
                    <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                      Bloc {a.boulderRegularGrade ?? '—'}
                      {a.boulderMaxGrade ? ` / max ${a.boulderMaxGrade}` : ''}
                    </span>
                  )}

                  {(a.routeRegularGrade || a.routeMaxGrade) && (
                    <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 dark:bg-sky-500/15 dark:text-sky-300">
                      Voie {a.routeRegularGrade ?? '—'}
                      {a.routeMaxGrade ? ` / max ${a.routeMaxGrade}` : ''}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AthleteFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        athlete={editingAthlete}
        onSubmit={handleSave}
      />
    </div>
  );
}
