import { describe, expect, it } from 'vitest';
import type { Athlete, Exercise, Measurement } from '../types/models';
import {
  buildBackupEnvelope,
  mergeDatasets,
  migrateBackupEnvelope,
  serializeMeasurementsCsv,
} from './backup';

const athleteBase: Athlete = {
  id: 'a1',
  firstName: 'Camille',
  bodyweightKg: 60,
  archived: false,
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z',
};

const exerciseBase: Exercise = {
  id: 'e1',
  name: 'Tractions lestées',
  category: 'Tirage',
  movementGroup: 'Tractions',
  unit: 'kg',
  laterality: 'bilateral',
  weightMode: 'bodyweight_plus_load',
  supportsRepsOverride: true,
  protocol: 'Menton au-dessus de la barre',
  archived: false,
  sortOrder: 1,
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z',
};

const measurementBase: Measurement = {
  id: 'm1',
  athleteId: 'a1',
  exerciseId: 'e1',
  date: '2026-02-01',
  recordedAt: '2026-02-01T18:00:00Z',
  value: 20,
  bodyweightSnapshotKg: 60,
  notes: 'Propre; sans élan',
  createdAt: '2026-02-01T18:00:00Z',
  updatedAt: '2026-02-01T18:00:00Z',
};

describe('backup envelope validation & migration', () => {
  it('valide une enveloppe PRTrack correcte', () => {
    const env = buildBackupEnvelope([athleteBase], [exerciseBase], [measurementBase]);
    const parsed = migrateBackupEnvelope(JSON.parse(JSON.stringify(env)));
    expect(parsed.app).toBe('PRTrack');
    expect(parsed.data.athletes).toHaveLength(1);
    expect(parsed.data.measurements).toHaveLength(1);
  });

  it('rejette un JSON invalide ou d’une autre app', () => {
    expect(() => migrateBackupEnvelope(null)).toThrow();
    expect(() => migrateBackupEnvelope({ app: 'Autre', data: {} })).toThrow();
    expect(() => migrateBackupEnvelope({ app: 'PRTrack', schemaVersion: 99, data: { athletes: [], exercises: [], measurements: [] } })).toThrow();
  });
});

describe('mergeDatasets', () => {
  it('garde la version la plus récente par id sans perdre les enregistrements locaux', () => {
    const local = {
      athletes: [athleteBase],
      exercises: [exerciseBase],
      measurements: [measurementBase],
    };
    const incoming = {
      athletes: [
        { ...athleteBase, bodyweightKg: 62, updatedAt: '2026-02-15T10:00:00Z' },
        { ...athleteBase, id: 'a2', firstName: 'Théo', updatedAt: '2026-02-15T10:00:00Z' },
      ],
      exercises: [],
      measurements: [
        { ...measurementBase, value: 99, updatedAt: '2025-12-01T00:00:00Z' }, // plus ancien -> ignoré
      ],
    };

    const merged = mergeDatasets(local, incoming);
    expect(merged.athletes).toHaveLength(2);
    expect(merged.athletes.find((a) => a.id === 'a1')?.bodyweightKg).toBe(62);
    expect(merged.exercises).toHaveLength(1);
    expect(merged.measurements[0].value).toBe(20);
  });
});

describe('serializeMeasurementsCsv', () => {
  it('ajoute le BOM UTF-8, le séparateur ; et échappe les points-virgules', () => {
    const csv = serializeMeasurementsCsv([measurementBase], [athleteBase], [exerciseBase]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"Propre; sans élan"');
    expect(csv).toContain('Camille');
    expect(csv).toContain('Tractions lestées');
  });
});
