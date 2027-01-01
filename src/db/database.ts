import Dexie, { type Table } from 'dexie';
import type { AppMeta, Athlete, Exercise, Measurement } from '../types/models';
import { getDefaultExercises } from './seeds';

/**
 * Base locale IndexedDB via Dexie.
 *
 * Comment faire évoluer le schéma sans perdre les données :
 * Pour une future v2, conservez version(1) telle quelle et ajoutez en dessous :
 *
 *   this.version(2).stores({
 *     athletes: '...',
 *     exercises: '...',
 *     measurements: '...',
 *     meta: 'key',
 *   }).upgrade(async (tx) => {
 *     // Exemple : initialiser un nouveau champ sur les mesures existantes
 *     await tx.table('measurements').toCollection().modify((m) => {
 *       m.nouveauChamp ??= valeurParDefaut;
 *     });
 *   });
 */
export class PRTrackDatabase extends Dexie {
  athletes!: Table<Athlete, string>;
  exercises!: Table<Exercise, string>;
  measurements!: Table<Measurement, string>;
  meta!: Table<AppMeta, string>;

  constructor() {
    super('prtrack_db');
    this.version(1).stores({
      athletes: 'id, archived, updatedAt, deletedAt',
      exercises: 'id, category, movementGroup, archived, sortOrder, updatedAt, deletedAt',
      measurements:
        'id, athleteId, exerciseId, date, [athleteId+exerciseId+date], recordedAt, updatedAt, deletedAt',
      meta: 'key',
    });
  }
}

export const db = new PRTrackDatabase();

let seedPromise: Promise<void> | null = null;

/**
 * Insère les 8 exercices par défaut une seule fois au premier lancement.
 * Idempotent et sûr même en React StrictMode (double montage en dev).
 */
export function ensureSeedData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      await db.transaction('rw', db.exercises, db.meta, async () => {
        const alreadySeeded = await db.meta.get('seededExercisesV1');
        if (alreadySeeded) return;

        const existingCount = await db.exercises.count();
        if (existingCount === 0) {
          await db.exercises.bulkPut(getDefaultExercises());
        }
        await db.meta.put({ key: 'seededExercisesV1', value: new Date().toISOString() });
      });
    })();
  }
  return seedPromise;
}
