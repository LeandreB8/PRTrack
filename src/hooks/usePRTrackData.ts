import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { DEMO_ID_PREFIX } from '../db/seeds';
import { getAthleteDisplayName } from '../domain/format';
import type { Athlete, Exercise, Measurement } from '../types/models';

export interface PRTrackDataState {
  athletes: Athlete[];
  activeAthletes: Athlete[];
  exercises: Exercise[];
  activeExercises: Exercise[];
  measurements: Measurement[];
  hasDemoData: boolean;
  lastExportAt: string | null;
  lastSyncedAt: string | null;
  isLoading: boolean;
}

/**
 * Abonnement réactif à la base locale IndexedDB (Dexie).
 * Toute création/modification/suppression met automatiquement l'interface à jour.
 */
export function usePRTrackData(): PRTrackDataState {
  const result = useLiveQuery(async () => {
    const [rawAthletes, rawExercises, rawMeasurements, lastExportRow, lastSyncRow] =
      await Promise.all([
        db.athletes.toArray(),
        db.exercises.toArray(),
        db.measurements.toArray(),
        db.meta.get('lastExportAt'),
        db.meta.get('lastSyncedAt'),
      ]);

    const athletes = rawAthletes
      .filter((a) => !a.deletedAt)
      .sort((a, b) => getAthleteDisplayName(a).localeCompare(getAthleteDisplayName(b), 'fr'));

    const exercises = rawExercises
      .filter((e) => !e.deletedAt)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'fr'));

    const measurements = rawMeasurements
      .filter((m) => !m.deletedAt)
      .sort((a, b) => b.date.localeCompare(a.date) || b.recordedAt.localeCompare(a.recordedAt));

    const hasDemoData =
      athletes.some((a) => a.id.startsWith(DEMO_ID_PREFIX)) ||
      measurements.some((m) => m.id.startsWith(DEMO_ID_PREFIX));

    return {
      athletes,
      activeAthletes: athletes.filter((a) => !a.archived),
      exercises,
      activeExercises: exercises.filter((e) => !e.archived),
      measurements,
      hasDemoData,
      lastExportAt: lastExportRow?.value ?? null,
      lastSyncedAt: lastSyncRow?.value ?? null,
    };
  }, []);

  if (!result) {
    return {
      athletes: [],
      activeAthletes: [],
      exercises: [],
      activeExercises: [],
      measurements: [],
      hasDemoData: false,
      lastExportAt: null,
      lastSyncedAt: null,
      isLoading: true,
    };
  }

  return { ...result, isLoading: false };
}
