import type { Athlete } from '../types/models';

export const BOULDER_GRADES: readonly string[] = [
  '4A', '4A+', '4B', '4B+', '4C', '4C+',
  '5A', '5A+', '5B', '5B+', '5C', '5C+',
  '6A', '6A+', '6B', '6B+', '6C', '6C+',
  '7A', '7A+', '7B', '7B+', '7C', '7C+',
  '8A', '8A+', '8B', '8B+', '8C', '8C+',
  '9A',
];

export const ROUTE_GRADES: readonly string[] = [
  '4a', '4a+', '4b', '4b+', '4c', '4c+',
  '5a', '5a+', '5b', '5b+', '5c', '5c+',
  '6a', '6a+', '6b', '6b+', '6c', '6c+',
  '7a', '7a+', '7b', '7b+', '7c', '7c+',
  '8a', '8a+', '8b', '8b+', '8c', '8c+',
  '9a', '9a+', '9b', '9b+', '9c',
];

const GRADE_SCORE_MAP: Record<string, number> = {};
ROUTE_GRADES.forEach((g, index) => {
  GRADE_SCORE_MAP[g.toLowerCase()] = index + 1;
});
BOULDER_GRADES.forEach((g, index) => {
  GRADE_SCORE_MAP[g.toLowerCase()] = index + 1;
});

/**
 * Convertit une cotation française (Bloc ou Voie) en score numérique comparable.
 * Ex: "4a" / "4A" -> 1, "6a+" / "6A+" -> 14, "7A" / "7a" -> 19.
 */
export function gradeToScore(grade?: string | null): number | null {
  if (!grade) return null;
  const normalized = grade.trim().toLowerCase().replace(/\s+/g, '');
  if (!normalized) return null;
  return GRADE_SCORE_MAP[normalized] ?? null;
}

/**
 * Convertit un score numérique en cotation affichable pour les axes de graphiques.
 */
export function scoreToGrade(score: number, discipline: 'boulder' | 'route'): string {
  const table = discipline === 'boulder' ? BOULDER_GRADES : ROUTE_GRADES;
  const index = Math.round(score) - 1;
  if (index < 0) return table[0];
  if (index >= table.length) return table[table.length - 1];
  return table[index];
}

/**
 * Récupère le score de niveau d'un grimpeur selon la discipline et le palier.
 */
export function getAthleteClimbingScore(
  athlete: Athlete,
  discipline: 'boulder' | 'route' | 'best',
  tier: 'regular' | 'max'
): number | null {
  const boulderGrade = tier === 'regular' ? athlete.boulderRegularGrade : athlete.boulderMaxGrade;
  const routeGrade = tier === 'regular' ? athlete.routeRegularGrade : athlete.routeMaxGrade;

  if (discipline === 'boulder') return gradeToScore(boulderGrade);
  if (discipline === 'route') return gradeToScore(routeGrade);

  const bScore = gradeToScore(boulderGrade);
  const rScore = gradeToScore(routeGrade);
  if (bScore === null && rScore === null) return null;
  if (bScore === null) return rScore;
  if (rScore === null) return bScore;
  return Math.max(bScore, rScore);
}
