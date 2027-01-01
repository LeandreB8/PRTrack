import type { Exercise, Measurement, WeightMode } from '../types/models';
import { formatNumber, formatUnit, getLocalDateOffsetDays } from './format';

/**
 * Retourne la valeur brute scalaire d'une mesure :
 * - bilatéral : value
 * - unilatéral : moyenne des côtés renseignés (ou le côté unique présent)
 */
export function getScalarScore(m: Measurement, ex: Exercise): number | null {
  if (ex.laterality === 'unilateral') {
    const hasL = typeof m.valueLeft === 'number' && Number.isFinite(m.valueLeft);
    const hasR = typeof m.valueRight === 'number' && Number.isFinite(m.valueRight);
    if (hasL && hasR) return (m.valueLeft! + m.valueRight!) / 2;
    if (hasL) return m.valueLeft!;
    if (hasR) return m.valueRight!;
    return null;
  }
  return typeof m.value === 'number' && Number.isFinite(m.value) ? m.value : null;
}

/**
 * Indique si une mesure représente une 1RM estimée (reps > 1 sur un exercice de force en kg).
 */
export function isEstimated1RM(m: Measurement, ex: Exercise): boolean {
  return ex.supportsRepsOverride && ex.unit === 'kg' && (m.reps ?? 1) > 1;
}

/**
 * Calcule la 1RM estimée (formule d'Epley).
 * Pour les exercices en "poids_corps_plus_lest", l'estimation porte sur la charge totale (PDC + lest)
 * puis on retire le PDC pour retrouver le lest équivalent.
 */
export function computeEpley1RM(
  loadKg: number,
  reps: number,
  weightMode: WeightMode,
  bodyweightKg?: number | null
): number {
  if (reps <= 1) return loadKg;
  if (weightMode === 'bodyweight_plus_load' && bodyweightKg && bodyweightKg > 0) {
    const total = bodyweightKg + loadKg;
    const estTotal = total * (1 + reps / 30);
    return Math.round((estTotal - bodyweightKg) * 10) / 10;
  }
  return Math.round(loadKg * (1 + reps / 30) * 10) / 10;
}

/**
 * Retourne la 1RM estimée d'une mesure (ou le score brut si déjà 1RM réelle).
 */
export function getEstimated1RM(m: Measurement, ex: Exercise): number | null {
  const raw = getScalarScore(m, ex);
  if (raw === null) return null;
  if (!isEstimated1RM(m, ex)) return raw;
  return computeEpley1RM(raw, m.reps ?? 1, ex.weightMode, m.bodyweightSnapshotKg);
}

/**
 * Retourne le score exploitable pour les classements et graphiques.
 * Si includeEstimated=false, les mesures multi-reps (1RM estimées) retournent null
 * afin de ne pas polluer les classements officiels en 1RM réelle.
 */
export function getEffectiveScore(
  m: Measurement,
  ex: Exercise,
  includeEstimated: boolean
): { score: number; isEstimated: boolean } | null {
  const estimated = isEstimated1RM(m, ex);
  if (estimated && !includeEstimated) return null;
  const score = estimated ? getEstimated1RM(m, ex) : getScalarScore(m, ex);
  if (score === null) return null;
  return { score, isEstimated: estimated };
}

/**
 * Charge totale déplacée/tirée en kg (pour le mode PDC + lest).
 */
export function getTotalLoadKg(
  rawKg: number,
  bodyweightKg: number | null | undefined,
  weightMode: WeightMode
): number | null {
  if (weightMode === 'bodyweight_only') return null;
  if (weightMode === 'external_load') return rawKg;
  if (!bodyweightKg || bodyweightKg <= 0) return null;
  return bodyweightKg + rawKg;
}

/**
 * Ratio poids/puissance exprimé en % du poids de corps (% PDC).
 * Retourne null si le poids de corps n'est pas renseigné (ne bloque jamais l'application).
 */
export function getBodyweightRatioPct(
  rawKg: number,
  bodyweightKg: number | null | undefined,
  weightMode: WeightMode
): number | null {
  if (weightMode === 'bodyweight_only') return null;
  if (bodyweightKg == null || bodyweightKg <= 0) return null;
  if (weightMode === 'bodyweight_plus_load') {
    return ((bodyweightKg + rawKg) / bodyweightKg) * 100;
  }
  return (rawKg / bodyweightKg) * 100;
}

export interface AsymmetryResult {
  diff: number;
  pct: number;
  stronger: 'G' | 'D' | 'Égal';
  severity: 'balanced' | 'mild' | 'high';
}

/**
 * Calcule l'asymétrie Gauche / Droite.
 * % = |D - G| / max(G, D) * 100
 */
export function getAsymmetry(
  left?: number | null,
  right?: number | null
): AsymmetryResult | null {
  if (typeof left !== 'number' || typeof right !== 'number') return null;
  if (!Number.isFinite(left) || !Number.isFinite(right)) return null;
  const maxVal = Math.max(left, right);
  if (maxVal <= 0) return null;
  const diff = Math.abs(right - left);
  const pct = (diff / maxVal) * 100;
  const stronger = diff < 0.05 ? 'Égal' : right > left ? 'D' : 'G';
  const severity = pct < 5 ? 'balanced' : pct <= 10 ? 'mild' : 'high';
  return {
    diff: Math.round(diff * 10) / 10,
    pct: Math.round(pct * 10) / 10,
    stronger,
    severity,
  };
}

/**
 * Agrège une liste de mesures en ne gardant que la meilleure valeur de chaque jour.
 * Retourne un tableau trié par date croissante (pour les graphiques).
 */
export function aggregateDailyBest(
  measurements: Measurement[],
  ex: Exercise,
  includeEstimated = false
): Measurement[] {
  const bestByDate = new Map<string, { m: Measurement; score: number }>();

  for (const m of measurements) {
    if (m.deletedAt) continue;
    const eff = getEffectiveScore(m, ex, includeEstimated);
    if (!eff) continue;
    const current = bestByDate.get(m.date);
    if (!current || eff.score > current.score) {
      bestByDate.set(m.date, { m, score: eff.score });
    }
  }

  return Array.from(bestByDate.entries())
    .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
    .map(([, entry]) => entry.m);
}

/**
 * Retourne la meilleure mesure selon les options (période, 1RM estimées, brut vs ratio % PDC).
 */
export function getBestMeasurement(
  measurements: Measurement[],
  ex: Exercise,
  options: { includeEstimated?: boolean; sinceDays?: number; byRatio?: boolean } = {}
): Measurement | null {
  const { includeEstimated = false, sinceDays, byRatio = false } = options;
  const cutoffDate = sinceDays ? getLocalDateOffsetDays(-sinceDays) : null;

  let best: Measurement | null = null;
  let bestRank = -Infinity;

  for (const m of measurements) {
    if (m.deletedAt) continue;
    if (cutoffDate && m.date < cutoffDate) continue;
    const eff = getEffectiveScore(m, ex, includeEstimated);
    if (!eff) continue;

    let rank = eff.score;
    if (byRatio) {
      const ratio = getBodyweightRatioPct(eff.score, m.bodyweightSnapshotKg, ex.weightMode);
      if (ratio === null) continue;
      rank = ratio;
    }

    if (rank > bestRank) {
      bestRank = rank;
      best = m;
    }
  }

  return best;
}

/**
 * Progression relative (%) entre le premier et le dernier point d'une série quotidienne.
 */
export function getProgressionPct(dailySeries: { value: number }[]): number | null {
  if (dailySeries.length < 2) return null;
  const first = dailySeries[0].value;
  const last = dailySeries[dailySeries.length - 1].value;
  if (!Number.isFinite(first) || !Number.isFinite(last) || first <= 0) return null;
  return Math.round(((last - first) / first) * 1000) / 10;
}

/**
 * Résumé textuel court et lisible d'une mesure.
 */
export function formatMeasurementSummary(m: Measurement, ex: Exercise): string {
  const unitLabel = formatUnit(ex.unit);
  if (ex.laterality === 'unilateral') {
    const parts: string[] = [];
    if (typeof m.valueLeft === 'number') parts.push(`G ${formatNumber(m.valueLeft)} ${unitLabel}`);
    if (typeof m.valueRight === 'number') parts.push(`D ${formatNumber(m.valueRight)} ${unitLabel}`);
    return parts.join(' · ') || '—';
  }

  const raw = m.value;
  if (typeof raw !== 'number') return '—';
  const prefix = ex.weightMode === 'bodyweight_plus_load' && raw > 0 ? '+' : '';
  if (isEstimated1RM(m, ex)) {
    const est = getEstimated1RM(m, ex);
    return `${prefix}${formatNumber(raw)} ${unitLabel} × ${m.reps} (~${formatNumber(est ?? raw)} ${unitLabel})`;
  }
  return `${prefix}${formatNumber(raw)} ${unitLabel}`;
}
