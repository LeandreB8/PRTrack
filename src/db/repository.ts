import { db } from './database';
import { createDemoDataset, DEMO_ID_PREFIX } from './seeds';
import { isSyncConfigured, scheduleSync } from './sync';
import type {
  Athlete,
  AthleteInput,
  Exercise,
  ExerciseInput,
  Measurement,
  MeasurementInput,
} from '../types/models';

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// --- Profils / Grimpeurs ---

export async function createAthlete(input: AthleteInput): Promise<Athlete> {
  const now = new Date().toISOString();
  const athlete: Athlete = {
    id: createId('ath'),
    firstName: input.firstName.trim(),
    lastName: input.lastName?.trim() || undefined,
    nickname: input.nickname?.trim() || undefined,
    bodyweightKg: input.bodyweightKg,
    birthYear: input.birthYear,
    sex: input.sex,
    heightCm: input.heightCm,
    armSpanCm: input.armSpanCm,
    dominantHand: input.dominantHand,
    climbingStartYear: input.climbingStartYear,
    primaryDiscipline: input.primaryDiscipline,
    boulderRegularGrade: input.boulderRegularGrade?.trim() || undefined,
    boulderMaxGrade: input.boulderMaxGrade?.trim() || undefined,
    routeRegularGrade: input.routeRegularGrade?.trim() || undefined,
    routeMaxGrade: input.routeMaxGrade?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    archived: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.athletes.put(athlete);
  scheduleSync();
  return athlete;
}

/**
 * Met à jour un profil.
 * IMPORTANT : ne modifie jamais `bodyweightSnapshotKg` sur les mesures historiques,
 * afin que les anciens ratios poids/puissance restent exacts.
 */
export async function updateAthlete(id: string, patch: Partial<AthleteInput>): Promise<Athlete | null> {
  const existing = await db.athletes.get(id);
  if (!existing) return null;

  const updated: Athlete = {
    ...existing,
    ...patch,
    firstName: patch.firstName !== undefined ? patch.firstName.trim() : existing.firstName,
    lastName: patch.lastName !== undefined ? patch.lastName.trim() || undefined : existing.lastName,
    nickname: patch.nickname !== undefined ? patch.nickname.trim() || undefined : existing.nickname,
    notes: patch.notes !== undefined ? patch.notes.trim() || undefined : existing.notes,
    updatedAt: new Date().toISOString(),
  };
  await db.athletes.put(updated);
  scheduleSync();
  return updated;
}

export async function setAthleteArchived(id: string, archived: boolean): Promise<void> {
  const existing = await db.athletes.get(id);
  if (!existing) return;
  await db.athletes.put({
    ...existing,
    archived,
    updatedAt: new Date().toISOString(),
  });
  scheduleSync();
}

// --- Catalogue d'exercices ---

export async function createExercise(input: ExerciseInput): Promise<Exercise> {
  const now = new Date().toISOString();
  const maxOrder = await db.exercises
    .toArray()
    .then((rows) => rows.reduce((max, e) => Math.max(max, e.sortOrder), 0));

  const exercise: Exercise = {
    id: createId('ex'),
    name: input.name.trim(),
    shortName: input.shortName?.trim() || undefined,
    category: input.category.trim() || 'Autre',
    movementGroup: input.movementGroup.trim() || input.name.trim(),
    variantLabel: input.variantLabel?.trim() || undefined,
    unit: input.unit,
    laterality: input.laterality,
    weightMode: input.weightMode,
    supportsRepsOverride: input.supportsRepsOverride,
    protocol: input.protocol.trim(),
    archived: false,
    sortOrder: input.sortOrder ?? maxOrder + 10,
    createdAt: now,
    updatedAt: now,
  };
  await db.exercises.put(exercise);
  scheduleSync();
  return exercise;
}

export async function updateExercise(id: string, patch: Partial<ExerciseInput>): Promise<Exercise | null> {
  const existing = await db.exercises.get(id);
  if (!existing) return null;

  const updated: Exercise = {
    ...existing,
    ...patch,
    name: patch.name !== undefined ? patch.name.trim() : existing.name,
    shortName:
      patch.shortName !== undefined ? patch.shortName.trim() || undefined : existing.shortName,
    category: patch.category !== undefined ? patch.category.trim() || 'Autre' : existing.category,
    movementGroup:
      patch.movementGroup !== undefined
        ? patch.movementGroup.trim() || existing.name
        : existing.movementGroup,
    variantLabel:
      patch.variantLabel !== undefined
        ? patch.variantLabel.trim() || undefined
        : existing.variantLabel,
    protocol: patch.protocol !== undefined ? patch.protocol.trim() : existing.protocol,
    updatedAt: new Date().toISOString(),
  };
  await db.exercises.put(updated);
  scheduleSync();
  return updated;
}

export async function setExerciseArchived(id: string, archived: boolean): Promise<void> {
  const existing = await db.exercises.get(id);
  if (!existing) return;
  await db.exercises.put({
    ...existing,
    archived,
    updatedAt: new Date().toISOString(),
  });
  scheduleSync();
}

// --- Mesures ---

export async function findSameDayMeasurements(
  athleteId: string,
  exerciseId: string,
  date: string
): Promise<Measurement[]> {
  const rows = await db.measurements
    .where('[athleteId+exerciseId+date]')
    .equals([athleteId, exerciseId, date])
    .toArray();
  return rows.filter((m) => !m.deletedAt);
}

/**
 * Ajoute une nouvelle mesure en copiant silencieusement le poids actuel du profil
 * dans `bodyweightSnapshotKg`.
 */
export async function addMeasurement(input: MeasurementInput): Promise<Measurement> {
  const now = new Date().toISOString();
  const athlete = await db.athletes.get(input.athleteId);
  const bwSnapshot =
    input.bodyweightSnapshotKg !== undefined
      ? input.bodyweightSnapshotKg
      : athlete?.bodyweightKg;

  const measurement: Measurement = {
    id: createId('m'),
    athleteId: input.athleteId,
    exerciseId: input.exerciseId,
    date: input.date,
    recordedAt: now,
    value: input.value,
    valueLeft: input.valueLeft,
    valueRight: input.valueRight,
    reps: input.reps && input.reps > 1 ? Math.round(input.reps) : undefined,
    bodyweightSnapshotKg: bwSnapshot,
    notes: input.notes?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
  };
  await db.measurements.put(measurement);
  scheduleSync();
  return measurement;
}

/**
 * Remplace une mesure existante (règle 1 mesure/jour) et retourne l'ancien snapshot
 * pour permettre le bouton "Annuler" (Undo).
 */
export async function replaceMeasurement(
  existingId: string,
  input: MeasurementInput
): Promise<{ previous: Measurement; updated: Measurement } | null> {
  const previous = await db.measurements.get(existingId);
  if (!previous) return null;

  const now = new Date().toISOString();
  const athlete = await db.athletes.get(input.athleteId);
  const bwSnapshot =
    input.bodyweightSnapshotKg !== undefined
      ? input.bodyweightSnapshotKg
      : athlete?.bodyweightKg ?? previous.bodyweightSnapshotKg;

  const updated: Measurement = {
    ...previous,
    date: input.date,
    recordedAt: now,
    value: input.value,
    valueLeft: input.valueLeft,
    valueRight: input.valueRight,
    reps: input.reps && input.reps > 1 ? Math.round(input.reps) : undefined,
    bodyweightSnapshotKg: bwSnapshot,
    notes: input.notes?.trim() || undefined,
    updatedAt: now,
    deletedAt: undefined,
  };

  await db.measurements.put(updated);
  scheduleSync();
  return { previous, updated };
}

export async function updateMeasurement(
  id: string,
  patch: Partial<Omit<MeasurementInput, 'athleteId' | 'exerciseId'>>
): Promise<Measurement | null> {
  const existing = await db.measurements.get(id);
  if (!existing) return null;

  const updated: Measurement = {
    ...existing,
    date: patch.date ?? existing.date,
    value: patch.value !== undefined ? patch.value : existing.value,
    valueLeft: patch.valueLeft !== undefined ? patch.valueLeft : existing.valueLeft,
    valueRight: patch.valueRight !== undefined ? patch.valueRight : existing.valueRight,
    reps:
      patch.reps !== undefined
        ? patch.reps && patch.reps > 1
          ? Math.round(patch.reps)
          : undefined
        : existing.reps,
    bodyweightSnapshotKg:
      patch.bodyweightSnapshotKg !== undefined
        ? patch.bodyweightSnapshotKg
        : existing.bodyweightSnapshotKg,
    notes: patch.notes !== undefined ? patch.notes.trim() || undefined : existing.notes,
    updatedAt: new Date().toISOString(),
  };

  await db.measurements.put(updated);
  scheduleSync();
  return updated;
}

/**
 * Suppression logique (tombstone) pour permettre Undo et une synchronisation cloud fiable.
 */
export async function softDeleteMeasurement(id: string): Promise<Measurement | null> {
  const existing = await db.measurements.get(id);
  if (!existing) return null;
  const now = new Date().toISOString();
  await db.measurements.put({
    ...existing,
    deletedAt: now,
    updatedAt: now,
  });
  scheduleSync();
  return existing;
}

/**
 * Restaure un snapshot précédent après une suppression ou un remplacement (bouton Annuler).
 */
export async function restoreMeasurement(previous: Measurement): Promise<void> {
  await db.measurements.put({
    ...previous,
    deletedAt: undefined,
    updatedAt: new Date().toISOString(),
  });
  scheduleSync();
}

// --- Données d'exemple (démo) ---

export async function loadDemoData(): Promise<void> {
  const { athletes, measurements } = createDemoDataset();
  await db.transaction('rw', db.athletes, db.measurements, async () => {
    await db.athletes.bulkPut(athletes);
    await db.measurements.bulkPut(measurements);
  });
  scheduleSync();
}

export async function clearDemoData(): Promise<void> {
  const syncEnabled = isSyncConfigured();
  const now = new Date().toISOString();

  await db.transaction('rw', db.athletes, db.measurements, async () => {
    const demoAthletes = (await db.athletes.toArray()).filter((a) =>
      a.id.startsWith(DEMO_ID_PREFIX)
    );
    const demoMeasurements = (await db.measurements.toArray()).filter((m) =>
      m.id.startsWith(DEMO_ID_PREFIX)
    );

    if (syncEnabled) {
      await db.athletes.bulkPut(
        demoAthletes.map((a) => ({ ...a, deletedAt: now, updatedAt: now }))
      );
      await db.measurements.bulkPut(
        demoMeasurements.map((m) => ({ ...m, deletedAt: now, updatedAt: now }))
      );
    } else {
      await db.athletes.bulkDelete(demoAthletes.map((a) => a.id));
      await db.measurements.bulkDelete(demoMeasurements.map((m) => m.id));
    }
  });

  if (syncEnabled) {
    scheduleSync();
  }
}

// --- Métadonnées ---

export async function getLastExportAt(): Promise<string | null> {
  const row = await db.meta.get('lastExportAt');
  return row?.value ?? null;
}

export async function setLastExportAt(iso: string): Promise<void> {
  await db.meta.put({ key: 'lastExportAt', value: iso });
}
