import type { Athlete, Discipline, DominantHand, ExerciseUnit, Sex } from '../types/models';

/**
 * Retourne la date locale du jour au format YYYY-MM-DD (évite le décalage UTC de toISOString()).
 */
export function getTodayLocalDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Retourne une date locale décalée de N jours (négatif pour le passé).
 */
export function getLocalDateOffsetDays(days: number, from: Date = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return getTodayLocalDate(d);
}

/**
 * Parse une saisie numérique mobile en acceptant la virgule (",") et le point (".").
 * Retourne null si la saisie est vide ou invalide.
 */
export function parseDecimalInput(raw: string): number | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!cleaned) return null;
  // Autorise entier ou décimal (avec signe optionnel pour lest négatif si besoin futur).
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return null;
  return parsed;
}

/**
 * Formate un nombre au format français (ex: 42.5 -> "42,5").
 */
export function formatNumber(value: number, maxDecimals = 1): string {
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

export function formatUnit(unit: ExerciseUnit): string {
  if (unit === 'kg') return 'kg';
  if (unit === 'reps') return 'reps';
  return 's';
}

export function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/**
 * Format court pour graphiques et badges (ex: "12 avr.").
 */
export function formatDateShort(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  const currentYear = new Date().getFullYear();
  if (date.getFullYear() === currentYear) {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date);
  }
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
  }).format(date);
}

/**
 * Format d'en-tête de groupe pour l'historique ("Aujourd'hui", "Hier", "lun. 28 déc.").
 */
export function formatDateGroupHeader(isoDate: string): string {
  const today = getTodayLocalDate();
  if (isoDate === today) return "Aujourd'hui";
  const yesterday = getLocalDateOffsetDays(-1);
  if (isoDate === yesterday) return 'Hier';

  const date = parseLocalDate(isoDate);
  const currentYear = new Date().getFullYear();
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== currentYear ? { year: 'numeric' } : {}),
  }).format(date);
}

export function formatDateTimeShort(isoDateTime: string): string {
  const d = new Date(isoDateTime);
  if (Number.isNaN(d.getTime())) return isoDateTime;
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function getAthleteDisplayName(athlete: Athlete): string {
  const nickname = athlete.nickname?.trim();
  if (nickname) return nickname;
  const full = [athlete.firstName, athlete.lastName].filter(Boolean).join(' ').trim();
  return full || 'Sans nom';
}

export function getAthleteFullName(athlete: Athlete): string {
  const full = [athlete.firstName, athlete.lastName].filter(Boolean).join(' ').trim();
  if (athlete.nickname?.trim() && full && athlete.nickname.trim().toLowerCase() !== full.toLowerCase()) {
    return `${athlete.nickname.trim()} (${full})`;
  }
  return full || athlete.nickname?.trim() || 'Sans nom';
}

export function getAthleteSearchText(athlete: Athlete): string {
  return [athlete.firstName, athlete.lastName, athlete.nickname]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export function getAthleteInitials(athlete: Athlete): string {
  const name = getAthleteDisplayName(athlete);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

/**
 * Calcule l'Ape Index (envergure - taille).
 */
export function getApeIndex(athlete: Athlete): { diffCm: number; ratio: number } | null {
  if (!athlete.heightCm || !athlete.armSpanCm || athlete.heightCm <= 0 || athlete.armSpanCm <= 0) {
    return null;
  }
  return {
    diffCm: Math.round((athlete.armSpanCm - athlete.heightCm) * 10) / 10,
    ratio: athlete.armSpanCm / athlete.heightCm,
  };
}

export function formatSexLabel(sex?: Sex): string {
  if (sex === 'M') return 'Homme';
  if (sex === 'F') return 'Femme';
  if (sex === 'other') return 'Autre';
  return 'Non renseigné';
}

export function formatDisciplineLabel(discipline?: Discipline): string {
  if (discipline === 'boulder') return 'Bloc';
  if (discipline === 'route') return 'Voie';
  if (discipline === 'mixed') return 'Mixte';
  return 'Non renseignée';
}

export function formatHandLabel(hand?: DominantHand): string {
  if (hand === 'right') return 'Droitier';
  if (hand === 'left') return 'Gaucher';
  if (hand === 'ambidextrous') return 'Ambidextre';
  return 'Non renseignée';
}
