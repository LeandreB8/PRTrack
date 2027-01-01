import {
  SCHEMA_VERSION,
  type Athlete,
  type BackupEnvelope,
  type Exercise,
  type Measurement,
  type PRTrackDataset,
} from '../types/models';
import { getAsymmetry, getBodyweightRatioPct, getEstimated1RM, isEstimated1RM } from '../domain/metrics';
import { formatNumber, getAthleteDisplayName, getTodayLocalDate } from '../domain/format';
import { db } from './database';
import { setLastExportAt } from './repository';
import { scheduleSync } from './sync';

export function buildBackupEnvelope(
  athletes: Athlete[],
  exercises: Exercise[],
  measurements: Measurement[]
): BackupEnvelope {
  return {
    app: 'PRTrack',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      athletes,
      exercises,
      measurements,
    },
  };
}

/**
 * Valide et migre un fichier de sauvegarde JSON vers la dernière version du schéma.
 * Permet d'importer sans erreur d'anciens exports même si le schéma évolue plus tard.
 */
export function migrateBackupEnvelope(raw: unknown): BackupEnvelope {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Le fichier JSON est vide ou invalide.');
  }
  const obj = raw as Record<string, unknown>;
  if (obj.app !== 'PRTrack') {
    throw new Error('Ce fichier ne semble pas être une sauvegarde PRTrack.');
  }
  const version = typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 1;
  if (version > SCHEMA_VERSION) {
    throw new Error(
      `Ce fichier utilise une version plus récente (v${version}). Mettez à jour PRTrack avant d’importer.`
    );
  }
  const data = obj.data as Record<string, unknown> | undefined;
  if (!data || !Array.isArray(data.athletes) || !Array.isArray(data.exercises) || !Array.isArray(data.measurements)) {
    throw new Error('La structure des données dans le fichier JSON est incomplète.');
  }

  // Point d'extension pour les futures migrations de sauvegardes :
  // switch (version) { case 1: ... }

  return {
    app: 'PRTrack',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    data: {
      athletes: data.athletes as Athlete[],
      exercises: data.exercises as Exercise[],
      measurements: data.measurements as Measurement[],
    },
  };
}

function mergeByIdLWW<T extends { id: string; updatedAt: string }>(local: T[], incoming: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of local) {
    map.set(item.id, item);
  }
  for (const item of incoming) {
    const existing = map.get(item.id);
    if (!existing || item.updatedAt > existing.updatedAt) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

/**
 * Fusion pure sans perte entre deux jeux de données (la version la plus récente gagne par id).
 */
export function mergeDatasets(local: PRTrackDataset, incoming: PRTrackDataset): PRTrackDataset {
  return {
    athletes: mergeByIdLWW(local.athletes, incoming.athletes),
    exercises: mergeByIdLWW(local.exercises, incoming.exercises),
    measurements: mergeByIdLWW(local.measurements, incoming.measurements),
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[;"\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Génère un CSV compatible Excel français (BOM UTF-8 + séparateur point-virgule).
 */
export function serializeMeasurementsCsv(
  measurements: Measurement[],
  athletes: Athlete[],
  exercises: Exercise[]
): string {
  const athleteMap = new Map(athletes.map((a) => [a.id, a]));
  const exerciseMap = new Map(exercises.map((e) => [e.id, e]));

  const headers = [
    'Date',
    'Grimpeur',
    'Poids profil snapshot (kg)',
    'Exercice',
    'Catégorie',
    'Unité',
    'Valeur',
    'Gauche',
    'Droite',
    'Reps',
    '1RM estimée',
    '% PDC',
    'Asymétrie %',
    'Notes',
  ];

  const rows = measurements
    .filter((m) => !m.deletedAt)
    .sort((a, b) => b.date.localeCompare(a.date) || b.recordedAt.localeCompare(a.recordedAt))
    .map((m) => {
      const athlete = athleteMap.get(m.athleteId);
      const ex = exerciseMap.get(m.exerciseId);
      if (!ex) return null;

      const isEst = isEstimated1RM(m, ex);
      const est = isEst ? getEstimated1RM(m, ex) : null;
      const primaryScore =
        ex.laterality === 'unilateral'
          ? m.valueLeft != null && m.valueRight != null
            ? (m.valueLeft + m.valueRight) / 2
            : m.valueLeft ?? m.valueRight ?? null
          : m.value ?? null;
      const ratio =
        primaryScore != null
          ? getBodyweightRatioPct(est ?? primaryScore, m.bodyweightSnapshotKg, ex.weightMode)
          : null;
      const asym =
        ex.laterality === 'unilateral' ? getAsymmetry(m.valueLeft, m.valueRight) : null;

      return [
        m.date,
        athlete ? getAthleteDisplayName(athlete) : m.athleteId,
        m.bodyweightSnapshotKg != null ? formatNumber(m.bodyweightSnapshotKg) : '',
        ex.name,
        ex.category,
        ex.unit,
        m.value != null ? formatNumber(m.value) : '',
        m.valueLeft != null ? formatNumber(m.valueLeft) : '',
        m.valueRight != null ? formatNumber(m.valueRight) : '',
        m.reps ?? '',
        est != null ? formatNumber(est) : '',
        ratio != null ? formatNumber(ratio) : '',
        asym != null ? formatNumber(asym.pct) : '',
        m.notes ?? '',
      ]
        .map(escapeCsvCell)
        .join(';');
    })
    .filter((line): line is string => line !== null);

  return `\uFEFF${[headers.map(escapeCsvCell).join(';'), ...rows].join('\r\n')}`;
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportJsonBackup(): Promise<void> {
  const [athletes, exercises, measurements] = await Promise.all([
    db.athletes.toArray(),
    db.exercises.toArray(),
    db.measurements.toArray(),
  ]);
  const envelope = buildBackupEnvelope(athletes, exercises, measurements);
  const filename = `prtrack-sauvegarde-${getTodayLocalDate()}.json`;
  triggerDownload(JSON.stringify(envelope, null, 2), filename, 'application/json;charset=utf-8');
  await setLastExportAt(new Date().toISOString());
}

export async function exportMeasurementsCsv(): Promise<void> {
  const [athletes, exercises, measurements] = await Promise.all([
    db.athletes.toArray(),
    db.exercises.toArray(),
    db.measurements.toArray(),
  ]);
  const csv = serializeMeasurementsCsv(measurements, athletes, exercises);
  const filename = `prtrack-mesures-${getTodayLocalDate()}.csv`;
  triggerDownload(csv, filename, 'text/csv;charset=utf-8');
  await setLastExportAt(new Date().toISOString());
}

export async function importJsonBackup(
  envelope: BackupEnvelope,
  mode: 'merge' | 'replace'
): Promise<PRTrackDataset> {
  let result: PRTrackDataset;

  await db.transaction('rw', db.athletes, db.exercises, db.measurements, async () => {
    if (mode === 'replace') {
      await Promise.all([db.athletes.clear(), db.exercises.clear(), db.measurements.clear()]);
      await Promise.all([
        db.athletes.bulkPut(envelope.data.athletes),
        db.exercises.bulkPut(envelope.data.exercises),
        db.measurements.bulkPut(envelope.data.measurements),
      ]);
      result = envelope.data;
    } else {
      const [localAthletes, localExercises, localMeasurements] = await Promise.all([
        db.athletes.toArray(),
        db.exercises.toArray(),
        db.measurements.toArray(),
      ]);
      result = mergeDatasets(
        { athletes: localAthletes, exercises: localExercises, measurements: localMeasurements },
        envelope.data
      );
      await Promise.all([
        db.athletes.bulkPut(result.athletes),
        db.exercises.bulkPut(result.exercises),
        db.measurements.bulkPut(result.measurements),
      ]);
    }
  });

  scheduleSync();
  return result!;
}
