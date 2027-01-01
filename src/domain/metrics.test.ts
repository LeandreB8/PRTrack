import { describe, expect, it } from 'vitest';
import type { Exercise, Measurement } from '../types/models';
import { parseDecimalInput } from './format';
import { gradeToScore } from './grades';
import {
  aggregateDailyBest,
  computeEpley1RM,
  getAsymmetry,
  getBodyweightRatioPct,
  getEffectiveScore,
  getProgressionPct,
} from './metrics';

const crimpExercise: Exercise = {
  id: 'ex-crimp',
  name: 'Réglette 20 mm',
  category: 'Doigts',
  movementGroup: 'Réglette 20 mm',
  unit: 'kg',
  laterality: 'unilateral',
  weightMode: 'external_load',
  supportsRepsOverride: false,
  protocol: 'Semi-arquée 5-7s',
  archived: false,
  sortOrder: 1,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const pullupExercise: Exercise = {
  id: 'ex-pullup',
  name: 'Tractions lestées (1RM)',
  category: 'Tirage',
  movementGroup: 'Tractions',
  unit: 'kg',
  laterality: 'bilateral',
  weightMode: 'bodyweight_plus_load',
  supportsRepsOverride: true,
  protocol: 'Amplitude complète',
  archived: false,
  sortOrder: 2,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

function makeMeasurement(partial: Partial<Measurement> & Pick<Measurement, 'id' | 'date'>): Measurement {
  return {
    athleteId: 'a1',
    exerciseId: 'ex-pullup',
    recordedAt: `${partial.date}T12:00:00Z`,
    createdAt: `${partial.date}T12:00:00Z`,
    updatedAt: `${partial.date}T12:00:00Z`,
    ...partial,
  };
}

describe('parseDecimalInput', () => {
  it('accepte virgule, point et espaces', () => {
    expect(parseDecimalInput('42,5')).toBe(42.5);
    expect(parseDecimalInput('42.5')).toBe(42.5);
    expect(parseDecimalInput('  18 ,75 ')).toBe(18.75);
    expect(parseDecimalInput('0')).toBe(0);
  });

  it('rejette les saisies vides ou invalides', () => {
    expect(parseDecimalInput('')).toBeNull();
    expect(parseDecimalInput('   ')).toBeNull();
    expect(parseDecimalInput('abc')).toBeNull();
    expect(parseDecimalInput('12,3,4')).toBeNull();
  });
});

describe('gradeToScore', () => {
  it('mappe Bloc et Voie sur la même échelle numérique', () => {
    expect(gradeToScore('4a')).toBe(1);
    expect(gradeToScore('4A')).toBe(1);
    expect(gradeToScore('6a+')).toBe(gradeToScore('6A+'));
    expect(gradeToScore('7B')!).toBeGreaterThan(gradeToScore('7A+')!);
    expect(gradeToScore('')).toBeNull();
    expect(gradeToScore('invalide')).toBeNull();
  });
});

describe('getBodyweightRatioPct', () => {
  it('calcule correctement external_load et bodyweight_plus_load', () => {
    expect(getBodyweightRatioPct(50, 70, 'external_load')).toBeCloseTo(71.43, 1);
    expect(getBodyweightRatioPct(35, 70, 'bodyweight_plus_load')).toBeCloseTo(150, 1);
  });

  it('retourne null si poids manquant ou bodyweight_only', () => {
    expect(getBodyweightRatioPct(50, null, 'external_load')).toBeNull();
    expect(getBodyweightRatioPct(50, undefined, 'bodyweight_plus_load')).toBeNull();
    expect(getBodyweightRatioPct(50, 0, 'external_load')).toBeNull();
    expect(getBodyweightRatioPct(15, 70, 'bodyweight_only')).toBeNull();
  });
});

describe('computeEpley1RM & getEffectiveScore', () => {
  it('calcule la 1RM estimée en charge externe', () => {
    expect(computeEpley1RM(60, 3, 'external_load')).toBeCloseTo(66, 1);
    expect(computeEpley1RM(60, 1, 'external_load')).toBe(60);
  });

  it('calcule la 1RM estimée en PDC + lest sur la charge totale', () => {
    // (70 + 30) * (1 + 3/30) - 70 = 110 - 70 = 40 kg de lest estimé
    expect(computeEpley1RM(30, 3, 'bodyweight_plus_load', 70)).toBeCloseTo(40, 1);
  });

  it('exclut les 1RM estimées du classement officiel si includeEstimated=false', () => {
    const est = makeMeasurement({
      id: 'm1',
      date: '2026-03-01',
      value: 30,
      reps: 3,
      bodyweightSnapshotKg: 70,
    });
    expect(getEffectiveScore(est, pullupExercise, false)).toBeNull();
    const included = getEffectiveScore(est, pullupExercise, true);
    expect(included).not.toBeNull();
    expect(included?.isEstimated).toBe(true);
    expect(included?.score).toBeCloseTo(40, 1);
  });
});

describe('getAsymmetry', () => {
  it('détecte équilibre, asymétrie modérée et forte', () => {
    const balanced = getAsymmetry(50, 51);
    expect(balanced?.severity).toBe('balanced');
    expect(balanced?.stronger).toBe('D');

    const mild = getAsymmetry(50, 46);
    expect(mild?.severity).toBe('mild');
    expect(mild?.stronger).toBe('G');

    const high = getAsymmetry(40, 50);
    expect(high?.severity).toBe('high');
    expect(high?.pct).toBeCloseTo(20, 1);
  });
});

describe('aggregateDailyBest', () => {
  it('ne conserve que le meilleur score par jour et trie chronologiquement', () => {
    const rows = [
      makeMeasurement({ id: 'm1', date: '2026-02-10', exerciseId: crimpExercise.id, valueLeft: 40, valueRight: 42 }),
      makeMeasurement({ id: 'm2', date: '2026-02-10', exerciseId: crimpExercise.id, valueLeft: 46, valueRight: 48 }),
      makeMeasurement({ id: 'm3', date: '2026-02-01', exerciseId: crimpExercise.id, valueLeft: 38, valueRight: 38 }),
    ];
    const best = aggregateDailyBest(rows, crimpExercise);
    expect(best).toHaveLength(2);
    expect(best[0].id).toBe('m3');
    expect(best[1].id).toBe('m2');
  });
});

describe('getProgressionPct', () => {
  it('calcule la progression relative entre première et dernière mesure', () => {
    expect(getProgressionPct([{ value: 50 }, { value: 55 }, { value: 60 }])).toBe(20);
    expect(getProgressionPct([{ value: 50 }])).toBeNull();
    expect(getProgressionPct([{ value: 0 }, { value: 10 }])).toBeNull();
  });
});
