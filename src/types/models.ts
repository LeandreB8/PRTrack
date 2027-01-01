/**
 * Modèles de données principaux de PRTrack.
 *
 * Règle de versionnage :
 * Si la structure évolue dans le futur, incrémentez SCHEMA_VERSION et ajoutez
 * une fonction de migration dans src/db/database.ts (Dexie) et src/db/backup.ts (import JSON).
 * Les données existantes ne seront jamais perdues.
 */

export const SCHEMA_VERSION = 1;

export type Sex = 'M' | 'F' | 'other';
export type DominantHand = 'right' | 'left' | 'ambidextrous';
export type Discipline = 'boulder' | 'route' | 'mixed';

export type ExerciseUnit = 'kg' | 'reps' | 'sec';
export type Laterality = 'unilateral' | 'bilateral';
export type WeightMode = 'external_load' | 'bodyweight_plus_load' | 'bodyweight_only';

export interface Athlete {
  id: string;
  firstName: string;
  lastName?: string;
  nickname?: string;
  /** Poids actuel du grimpeur (kg). Copié silencieusement dans chaque nouvelle mesure. */
  bodyweightKg?: number;
  birthYear?: number;
  sex?: Sex;
  heightCm?: number;
  armSpanCm?: number;
  dominantHand?: DominantHand;
  climbingStartYear?: number;
  primaryDiscipline?: Discipline;
  /** Niveau bloc consolidé (~80 % de réussite en 1 à 3 essais). Ex: "6B+" */
  boulderRegularGrade?: string;
  /** Niveau bloc max récent (projet / flash chanceux). Ex: "7A" */
  boulderMaxGrade?: string;
  /** Niveau voie consolidé (~80 % de réussite). Ex: "6b+" */
  routeRegularGrade?: string;
  /** Niveau voie max récent. Ex: "7a" */
  routeMaxGrade?: string;
  notes?: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface Exercise {
  id: string;
  name: string;
  shortName?: string;
  /** Catégorie libre (Doigts, Tirage, Poussée, Jambes, Gainage…). */
  category: string;
  /** Permet de grouper les variantes (ex: "Tractions" regroupe lesté + max reps). */
  movementGroup: string;
  /** Libellé court affiché sur le switch de variante (ex: "Lesté (kg)", "Max (reps)"). */
  variantLabel?: string;
  unit: ExerciseUnit;
  laterality: Laterality;
  weightMode: WeightMode;
  /** Active le sélecteur optionnel de reps (ex: 2RM, 3RM) avec estimation de 1RM (~). */
  supportsRepsOverride: boolean;
  /** Règles exactes du test affichées en mode lecture rapide. */
  protocol: string;
  archived: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface Measurement {
  id: string;
  athleteId: string;
  exerciseId: string;
  /** Date locale au format YYYY-MM-DD (ex: "2026-04-12"). */
  date: string;
  /** Horodatage ISO précis pour trier les saisies et les "5 derniers testés". */
  recordedAt: string;
  /** Valeur principale pour les exercices bilatéraux. */
  value?: number;
  /** Valeur main/bras gauche pour les exercices unilatéraux. */
  valueLeft?: number;
  /** Valeur main/bras droit pour les exercices unilatéraux. */
  valueRight?: number;
  /** Nombre de répétitions (uniquement si > 1 pour les exercices 1RM). */
  reps?: number;
  /** Snapshot du poids corporel du profil au moment du test (kg). */
  bodyweightSnapshotKg?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface PRTrackDataset {
  athletes: Athlete[];
  exercises: Exercise[];
  measurements: Measurement[];
}

export interface BackupEnvelope {
  app: 'PRTrack';
  schemaVersion: number;
  exportedAt: string;
  data: PRTrackDataset;
}

export interface AppMeta {
  key: string;
  value: string;
}

export interface AthleteInput {
  firstName: string;
  lastName?: string;
  nickname?: string;
  bodyweightKg?: number;
  birthYear?: number;
  sex?: Sex;
  heightCm?: number;
  armSpanCm?: number;
  dominantHand?: DominantHand;
  climbingStartYear?: number;
  primaryDiscipline?: Discipline;
  boulderRegularGrade?: string;
  boulderMaxGrade?: string;
  routeRegularGrade?: string;
  routeMaxGrade?: string;
  notes?: string;
}

export interface ExerciseInput {
  name: string;
  shortName?: string;
  category: string;
  movementGroup: string;
  variantLabel?: string;
  unit: ExerciseUnit;
  laterality: Laterality;
  weightMode: WeightMode;
  supportsRepsOverride: boolean;
  protocol: string;
  sortOrder?: number;
}

export interface MeasurementInput {
  athleteId: string;
  exerciseId: string;
  date: string;
  value?: number;
  valueLeft?: number;
  valueRight?: number;
  reps?: number;
  /** Optionnel : si non fourni lors d'une création, le poids actuel du profil est copié automatiquement. */
  bodyweightSnapshotKg?: number;
  notes?: string;
}
