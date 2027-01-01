import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  Sparkles,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import {
  addMeasurement,
  createAthlete,
  findSameDayMeasurements,
  loadDemoData,
  replaceMeasurement,
  restoreMeasurement,
} from '../../db/repository';
import {
  formatDateShort,
  formatNumber,
  formatUnit,
  getAthleteDisplayName,
  getTodayLocalDate,
  parseDecimalInput,
} from '../../domain/format';
import {
  computeEpley1RM,
  formatMeasurementSummary,
  getAsymmetry,
  getBestMeasurement,
  getBodyweightRatioPct,
  getScalarScore,
  getTotalLoadKg,
} from '../../domain/metrics';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useUndoToast } from '../../hooks/useUndoToast';
import type { Athlete, Exercise, Measurement, MeasurementInput } from '../../types/models';
import { AthleteFormModal } from '../manage/AthleteFormModal';
import { AthleteQuickPicker } from './AthleteQuickPicker';
import { DuplicateConfirmModal } from './DuplicateConfirmModal';
import { ExerciseQuickPicker } from './ExerciseQuickPicker';
import { ProtocolCard } from './ProtocolCard';

interface QuickEntryPageProps {
  activeAthletes: Athlete[];
  activeExercises: Exercise[];
  measurements: Measurement[];
}

type QueueMode = 'exercises' | 'athletes';

export function QuickEntryPage({
  activeAthletes,
  activeExercises,
  measurements,
}: QuickEntryPageProps) {
  const { showToast } = useUndoToast();
  const [queueMode, setQueueMode] = useLocalStorage<QueueMode>('prtrack_queue_mode', 'exercises');
  const [selectedAthleteId, setSelectedAthleteId] = useLocalStorage<string>(
    'prtrack_last_athlete',
    ''
  );
  const [selectedExerciseId, setSelectedExerciseId] = useLocalStorage<string>(
    'prtrack_last_exercise',
    ''
  );

  // Inputs adaptatifs
  const [valueInput, setValueInput] = useState('');
  const [leftInput, setLeftInput] = useState('');
  const [rightInput, setRightInput] = useState('');
  const [reps, setReps] = useState(1);
  const [customRepsOpen, setCustomRepsOpen] = useState(false);
  const [customRepsInput, setCustomRepsInput] = useState('2');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [date, setDate] = useState(() => getTodayLocalDate());
  const [notes, setNotes] = useState('');

  const [newAthleteModalOpen, setNewAthleteModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<{ text: string; isPR: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const bannerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, []);

  // Modal de confirmation en cas de doublon le même jour
  const [duplicateState, setDuplicateState] = useState<{
    existing: Measurement;
    pendingInput: MeasurementInput;
    newSummary: string;
  } | null>(null);

  // Garantit que la sélection pointe vers un élément actif existant
  useEffect(() => {
    if (activeAthletes.length > 0 && !activeAthletes.some((a) => a.id === selectedAthleteId)) {
      setSelectedAthleteId(activeAthletes[0].id);
    }
  }, [activeAthletes, selectedAthleteId, setSelectedAthleteId]);

  useEffect(() => {
    if (activeExercises.length > 0 && !activeExercises.some((e) => e.id === selectedExerciseId)) {
      setSelectedExerciseId(activeExercises[0].id);
    }
  }, [activeExercises, selectedExerciseId, setSelectedExerciseId]);

  const selectedAthlete = useMemo(
    () => activeAthletes.find((a) => a.id === selectedAthleteId) ?? null,
    [activeAthletes, selectedAthleteId]
  );

  const selectedExercise = useMemo(
    () => activeExercises.find((e) => e.id === selectedExerciseId) ?? null,
    [activeExercises, selectedExerciseId]
  );

  // Variantes du même groupe de mouvement (ex: Tractions lestées / Tractions max)
  const groupVariants = useMemo(() => {
    if (!selectedExercise) return [];
    return activeExercises.filter((e) => e.movementGroup === selectedExercise.movementGroup);
  }, [activeExercises, selectedExercise]);

  // Historique spécifique au couple (grimpeur, exercice)
  const pairMeasurements = useMemo(() => {
    if (!selectedAthlete || !selectedExercise) return [];
    return measurements.filter(
      (m) => m.athleteId === selectedAthlete.id && m.exerciseId === selectedExercise.id
    );
  }, [measurements, selectedAthlete, selectedExercise]);

  const currentPR = useMemo(() => {
    if (!selectedExercise) return null;
    return getBestMeasurement(pairMeasurements, selectedExercise, { includeEstimated: false });
  }, [pairMeasurements, selectedExercise]);

  const lastPerf = pairMeasurements[0] ?? null;

  // Pré-calcul en direct pendant la saisie
  const liveValue = parseDecimalInput(valueInput);
  const liveLeft = parseDecimalInput(leftInput);
  const liveRight = parseDecimalInput(rightInput);
  const effectiveReps = selectedExercise?.supportsRepsOverride ? reps : 1;

  const liveAsymmetry =
    selectedExercise?.laterality === 'unilateral' ? getAsymmetry(liveLeft, liveRight) : null;

  const livePreviewScore = useMemo(() => {
    if (!selectedExercise) return null;
    if (selectedExercise.laterality === 'unilateral') {
      if (liveLeft !== null && liveRight !== null) return (liveLeft + liveRight) / 2;
      return liveLeft ?? liveRight;
    }
    return liveValue;
  }, [selectedExercise, liveLeft, liveRight, liveValue]);

  const liveEstimated1RM = useMemo(() => {
    if (!selectedExercise || livePreviewScore === null || effectiveReps <= 1) return null;
    return computeEpley1RM(
      livePreviewScore,
      effectiveReps,
      selectedExercise.weightMode,
      selectedAthlete?.bodyweightKg
    );
  }, [selectedExercise, livePreviewScore, effectiveReps, selectedAthlete]);

  const liveRatioPct = useMemo(() => {
    if (!selectedExercise || livePreviewScore === null) return null;
    return getBodyweightRatioPct(
      liveEstimated1RM ?? livePreviewScore,
      selectedAthlete?.bodyweightKg,
      selectedExercise.weightMode
    );
  }, [selectedExercise, livePreviewScore, liveEstimated1RM, selectedAthlete]);

  const liveTotalLoadKg = useMemo(() => {
    if (!selectedExercise || livePreviewScore === null) return null;
    return getTotalLoadKg(
      livePreviewScore,
      selectedAthlete?.bodyweightKg,
      selectedExercise.weightMode
    );
  }, [selectedExercise, livePreviewScore, selectedAthlete]);

  const resetInputs = () => {
    setValueInput('');
    setLeftInput('');
    setRightInput('');
    setReps(1);
    setCustomRepsOpen(false);
    setNotes('');
    setFormError(null);
  };

  // Réinitialise les reps si on change d'exercice vers un exo sans 1RM estimée
  useEffect(() => {
    setReps(1);
    setCustomRepsOpen(false);
    setFormError(null);
  }, [selectedExerciseId]);

  const finalizeSave = async (
    input: MeasurementInput,
    mode: 'add' | 'replace',
    existing?: Measurement
  ) => {
    if (!selectedExercise) return;
    setSaving(true);
    try {
      const prevPRScore = currentPR ? getScalarScore(currentPR, selectedExercise) : null;

      let saved: Measurement;
      if (mode === 'replace' && existing) {
        const res = await replaceMeasurement(existing.id, input);
        if (!res) return;
        saved = res.updated;
        showToast('Mesure du jour remplacée', {
          onUndo: () => restoreMeasurement(res.previous),
        });
      } else {
        saved = await addMeasurement(input);
      }

      const newScore = getScalarScore(saved, selectedExercise);
      const isOfficial1RM = (saved.reps ?? 1) <= 1;
      const isPR =
        isOfficial1RM &&
        newScore !== null &&
        (prevPRScore === null || newScore > prevPRScore);

      const unitLabel = formatUnit(selectedExercise.unit);
      if (isPR && prevPRScore !== null && newScore !== null) {
        const diff = newScore - prevPRScore;
        setSavedBanner({
          text: `Nouveau PR ! (+${formatNumber(diff)} ${unitLabel})`,
          isPR: true,
        });
      } else if (isPR && prevPRScore === null) {
        setSavedBanner({
          text: 'Premier record enregistré !',
          isPR: true,
        });
      } else {
        setSavedBanner({
          text: 'Mesure enregistrée',
          isPR: false,
        });
      }

      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
      bannerTimerRef.current = window.setTimeout(() => {
        setSavedBanner(null);
        bannerTimerRef.current = null;
      }, 3200);

      resetInputs();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAthlete || !selectedExercise) return;

    setFormError(null);
    let input: MeasurementInput;

    if (selectedExercise.laterality === 'unilateral') {
      if (liveLeft === null && liveRight === null) {
        setFormError('Renseignez au moins la main gauche ou la main droite.');
        return;
      }
      if ((leftInput.trim() && liveLeft === null) || (rightInput.trim() && liveRight === null)) {
        setFormError('Valeur numérique invalide (utilisez "," ou ".").');
        return;
      }
      if ((liveLeft !== null && liveLeft < 0) || (liveRight !== null && liveRight < 0)) {
        setFormError('Les valeurs doivent être positives ou nulles.');
        return;
      }
      input = {
        athleteId: selectedAthlete.id,
        exerciseId: selectedExercise.id,
        date,
        valueLeft: liveLeft ?? undefined,
        valueRight: liveRight ?? undefined,
        notes: notes.trim() || undefined,
      };
    } else {
      if (liveValue === null) {
        setFormError('Entrez une valeur valide.');
        return;
      }
      if (selectedExercise.unit === 'reps' && (!Number.isInteger(liveValue) || liveValue < 1)) {
        setFormError('Entrez un nombre entier de répétitions (≥ 1).');
        return;
      }
      if (
        (selectedExercise.unit === 'sec' || selectedExercise.weightMode === 'external_load') &&
        liveValue < 0
      ) {
        setFormError('La valeur doit être positive ou nulle.');
        return;
      }
      input = {
        athleteId: selectedAthlete.id,
        exerciseId: selectedExercise.id,
        date,
        value: liveValue,
        reps: effectiveReps > 1 ? effectiveReps : undefined,
        notes: notes.trim() || undefined,
      };
    }

    // Vérification de la règle "1 mesure propre par jour"
    const sameDay = await findSameDayMeasurements(selectedAthlete.id, selectedExercise.id, date);
    if (sameDay.length > 0) {
      const latestSameDay = sameDay.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];
      const tempMeasurement: Measurement = {
        id: 'preview',
        athleteId: input.athleteId,
        exerciseId: input.exerciseId,
        date: input.date,
        recordedAt: new Date().toISOString(),
        value: input.value,
        valueLeft: input.valueLeft,
        valueRight: input.valueRight,
        reps: input.reps,
        bodyweightSnapshotKg: selectedAthlete.bodyweightKg,
        createdAt: '',
        updatedAt: '',
      };
      setDuplicateState({
        existing: latestSameDay,
        pendingInput: input,
        newSummary: formatMeasurementSummary(tempMeasurement, selectedExercise),
      });
      return;
    }

    await finalizeSave(input, 'add');
  };

  if (activeAthletes.length === 0) {
    return (
      <div className="space-y-4 py-4">
        <EmptyState
          icon={<UserPlus className="h-6 w-6" />}
          title="Bienvenue sur PRTrack !"
          description="Créez votre premier profil de grimpeur pour enregistrer une perf, ou chargez un jeu d’exemple pour explorer les graphiques."
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => setNewAthleteModalOpen(true)}
                className="rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-orange-500"
              >
                + Créer un grimpeur
              </button>
              <button
                type="button"
                onClick={async () => {
                  await loadDemoData();
                  showToast('Données d’exemple chargées !', { tone: 'success' });
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-50 px-5 py-3 text-sm font-bold text-amber-800 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300"
              >
                <Sparkles className="h-4 w-4" />
                Essayer avec un exemple
              </button>
            </div>
          }
        />

        <AthleteFormModal
          open={newAthleteModalOpen}
          onClose={() => setNewAthleteModalOpen(false)}
          onSubmit={async (input) => {
            const ath = await createAthlete(input);
            setSelectedAthleteId(ath.id);
            showToast(`Profil ${getAthleteDisplayName(ath)} créé`, { tone: 'success' });
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Mode file d'attente */}
      <SegmentedControl<QueueMode>
        size="sm"
        value={queueMode}
        onChange={setQueueMode}
        options={[
          { value: 'exercises', label: 'Enchaîner exos (1 grimpeur)' },
          { value: 'athletes', label: 'Tour de salle (1 exo)' },
        ]}
      />

      {/* L'ordre des sélecteurs s'adapte au mode file d'attente */}
      <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {queueMode === 'exercises' ? (
          <>
            <div>
              <p className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Grimpeur
              </p>
              <AthleteQuickPicker
                athletes={activeAthletes}
                measurements={measurements}
                selectedId={selectedAthleteId}
                onSelect={setSelectedAthleteId}
                onCreateNew={() => setNewAthleteModalOpen(true)}
              />
            </div>
            <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
              <p className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Exercice
              </p>
              <ExerciseQuickPicker
                exercises={activeExercises}
                selectedExerciseId={selectedExerciseId}
                onSelectExercise={setSelectedExerciseId}
              />
            </div>
          </>
        ) : (
          <>
            <div>
              <p className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Exercice fixé
              </p>
              <ExerciseQuickPicker
                exercises={activeExercises}
                selectedExerciseId={selectedExerciseId}
                onSelectExercise={setSelectedExerciseId}
              />
            </div>
            <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
              <p className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Grimpeur au passage
              </p>
              <AthleteQuickPicker
                athletes={activeAthletes}
                measurements={measurements}
                selectedId={selectedAthleteId}
                onSelect={setSelectedAthleteId}
                onCreateNew={() => setNewAthleteModalOpen(true)}
              />
            </div>
          </>
        )}
      </section>

      {/* Carte principale de saisie */}
      {selectedAthlete && selectedExercise && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          {/* En-tête exercice + switch variante */}
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {selectedExercise.name}
                </h2>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {getAthleteDisplayName(selectedAthlete)}
                  {selectedAthlete.bodyweightKg != null
                    ? ` · ${formatNumber(selectedAthlete.bodyweightKg)} kg`
                    : ' · poids non renseigné'}
                </p>
              </div>
              <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {formatUnit(selectedExercise.unit)}
              </span>
            </div>

            {groupVariants.length > 1 && (
              <SegmentedControl
                size="sm"
                value={selectedExercise.id}
                onChange={setSelectedExerciseId}
                options={groupVariants.map((v) => ({
                  value: v.id,
                  label: v.variantLabel || v.shortName || v.name,
                }))}
              />
            )}
          </div>

          {/* Protocole compact + Mode lecture */}
          <ProtocolCard exercise={selectedExercise} />

          {/* Bandeau PR & Dernière perf */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-amber-50/80 px-3 py-2 dark:bg-amber-500/10">
              <div className="flex items-center gap-1 text-[10px] font-bold tracking-wider text-amber-700 uppercase dark:text-amber-400">
                <Trophy className="h-3 w-3" />
                Record (PR)
              </div>
              <div className="mt-0.5 text-sm font-extrabold text-slate-900 tabular-nums dark:text-white">
                {currentPR ? formatMeasurementSummary(currentPR, selectedExercise) : '—'}
              </div>
              {currentPR && (() => {
                const sc = getScalarScore(currentPR, selectedExercise);
                const ratio =
                  sc !== null
                    ? getBodyweightRatioPct(
                        sc,
                        currentPR.bodyweightSnapshotKg,
                        selectedExercise.weightMode
                      )
                    : null;
                return ratio !== null ? (
                  <div className="text-[11px] font-semibold text-amber-700 tabular-nums dark:text-amber-300">
                    {formatNumber(ratio)} % PDC
                  </div>
                ) : null;
              })()}
            </div>

            <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/70">
              <div className="flex items-center gap-1 text-[10px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                <History className="h-3 w-3" />
                Dernière perf
              </div>
              <div className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                {lastPerf ? formatMeasurementSummary(lastPerf, selectedExercise) : '—'}
              </div>
              {lastPerf && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {formatDateShort(lastPerf.date)}
                </div>
              )}
            </div>
          </div>

          {/* Champs de saisie adaptatifs */}
          {selectedExercise.laterality === 'unilateral' ? (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-bold text-sky-700 dark:text-sky-400">
                    <span>Gauche (G)</span>
                    <span className="font-medium text-slate-400">
                      {formatUnit(selectedExercise.unit)}
                    </span>
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={leftInput}
                    onChange={(e) => setLeftInput(e.target.value)}
                    placeholder="0,0"
                    className="w-full rounded-2xl border-2 border-sky-200 bg-sky-50/40 px-4 py-4 text-center text-2xl font-extrabold text-slate-900 tabular-nums outline-none transition focus:border-sky-500 focus:bg-white dark:border-sky-800 dark:bg-sky-950/30 dark:text-white dark:focus:border-sky-500 dark:focus:bg-sky-950/60"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-bold text-orange-700 dark:text-orange-400">
                    <span>Droite (D)</span>
                    <span className="font-medium text-slate-400">
                      {formatUnit(selectedExercise.unit)}
                    </span>
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={rightInput}
                    onChange={(e) => setRightInput(e.target.value)}
                    placeholder="0,0"
                    className="w-full rounded-2xl border-2 border-orange-200 bg-orange-50/40 px-4 py-4 text-center text-2xl font-extrabold text-slate-900 tabular-nums outline-none transition focus:border-orange-500 focus:bg-white dark:border-orange-800 dark:bg-orange-950/30 dark:text-white dark:focus:border-orange-500 dark:focus:bg-orange-950/60"
                  />
                </div>
              </div>

              {(liveRatioPct !== null || liveAsymmetry !== null) && (
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold">
                  {liveRatioPct !== null && (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200">
                      Moy. : {formatNumber(liveRatioPct)} % PDC
                    </span>
                  )}
                  {liveAsymmetry !== null && (
                    <span
                      className={`rounded-full px-3 py-1 tabular-nums ${
                        liveAsymmetry.severity === 'balanced'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : liveAsymmetry.severity === 'mild'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                      }`}
                    >
                      Asymétrie : {formatNumber(liveAsymmetry.pct)} %
                      {liveAsymmetry.stronger !== 'Égal' ? ` (${liveAsymmetry.stronger} +fort)` : ''}
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div>
                <label className="mb-1 flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                  <span>
                    {selectedExercise.weightMode === 'bodyweight_plus_load'
                      ? 'Lest ajouté'
                      : selectedExercise.unit === 'reps'
                        ? 'Nombre de répétitions'
                        : selectedExercise.unit === 'sec'
                          ? 'Temps maintenu'
                          : 'Charge'}
                  </span>
                  <span>{formatUnit(selectedExercise.unit)}</span>
                </label>
                <input
                  type="text"
                  inputMode={selectedExercise.unit === 'reps' ? 'numeric' : 'decimal'}
                  value={valueInput}
                  onChange={(e) => setValueInput(e.target.value)}
                  placeholder={selectedExercise.unit === 'reps' ? '0' : '0,0'}
                  className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-4 text-center text-3xl font-extrabold text-slate-900 tabular-nums outline-none transition focus:border-orange-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-orange-500 dark:focus:bg-slate-900"
                />
              </div>

              {(liveTotalLoadKg !== null &&
                selectedExercise.weightMode === 'bodyweight_plus_load') ||
              liveRatioPct !== null ? (
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold">
                  {selectedExercise.weightMode === 'bodyweight_plus_load' &&
                    liveTotalLoadKg !== null && (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200">
                        Total : {formatNumber(liveTotalLoadKg)} kg
                      </span>
                    )}
                  {liveRatioPct !== null && (
                    <span className="rounded-full bg-orange-50 px-3 py-1 text-orange-700 tabular-nums dark:bg-orange-500/15 dark:text-orange-300">
                      {formatNumber(liveRatioPct)} % PDC
                    </span>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Sélecteur optionnel de répétitions pour 1RM estimée */}
          {selectedExercise.supportsRepsOverride && (
            <div className="space-y-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Répétitions
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setReps(r);
                        setCustomRepsOpen(false);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums transition ${
                        !customRepsOpen && reps === r
                          ? 'bg-orange-600 text-white'
                          : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
                      }`}
                    >
                      {r === 1 ? '1 (1RM)' : `${r}RM`}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setCustomRepsOpen(true);
                      setReps(Math.max(2, parseInt(customRepsInput, 10) || 2));
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      customRepsOpen
                        ? 'bg-orange-600 text-white'
                        : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
                    }`}
                  >
                    +
                  </button>
                </div>
              </div>

              {customRepsOpen && (
                <div className="flex items-center justify-end gap-2">
                  <span className="text-xs text-slate-500">Nombre de reps :</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={2}
                    max={30}
                    value={customRepsInput}
                    onChange={(e) => {
                      setCustomRepsInput(e.target.value);
                      const n = parseInt(e.target.value, 10);
                      if (n >= 2 && n <= 30) setReps(n);
                    }}
                    className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-xs font-bold tabular-nums dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              )}

              {reps > 1 && liveEstimated1RM !== null && (
                <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-center text-xs font-semibold text-amber-800 tabular-nums dark:bg-amber-500/15 dark:text-amber-300">
                  ~{formatNumber(liveEstimated1RM)} kg (1RM estimée · hors classement officiel 1RM)
                </p>
              )}
            </div>
          )}

          {/* Date & note repliable */}
          <div>
            <button
              type="button"
              onClick={() => setDetailsOpen((o) => !o)}
              className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              {detailsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              Date ({formatDateShort(date)}) &amp; note
            </button>
            {detailsOpen && (
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Note rapide (sensation, prise…)"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            )}
          </div>

          {formError && (
            <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              {formError}
            </div>
          )}

          {savedBanner && (
            <div
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold ${
                savedBanner.isPR
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                  : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
              }`}
            >
              {savedBanner.isPR ? (
                <Trophy className="h-4.5 w-4.5 text-amber-600 dark:text-amber-400" />
              ) : (
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
              )}
              {savedBanner.text}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-orange-600 py-4 text-base font-extrabold text-white shadow-sm transition hover:bg-orange-500 active:scale-[0.99] disabled:opacity-60"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </form>
      )}

      <AthleteFormModal
        open={newAthleteModalOpen}
        onClose={() => setNewAthleteModalOpen(false)}
        onSubmit={async (input) => {
          const ath = await createAthlete(input);
          setSelectedAthleteId(ath.id);
          showToast(`Profil ${getAthleteDisplayName(ath)} créé`, { tone: 'success' });
        }}
      />

      <DuplicateConfirmModal
        open={duplicateState !== null}
        athlete={selectedAthlete}
        exercise={selectedExercise}
        date={date}
        existing={duplicateState?.existing ?? null}
        newSummary={duplicateState?.newSummary ?? ''}
        onCancel={() => setDuplicateState(null)}
        onReplace={async () => {
          if (!duplicateState) return;
          const { existing, pendingInput } = duplicateState;
          setDuplicateState(null);
          await finalizeSave(pendingInput, 'replace', existing);
        }}
        onAddSecond={async () => {
          if (!duplicateState) return;
          const { pendingInput } = duplicateState;
          setDuplicateState(null);
          await finalizeSave(pendingInput, 'add');
        }}
      />
    </div>
  );
}
