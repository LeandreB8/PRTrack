import type { Athlete, Exercise, Measurement } from '../types/models';
import { getLocalDateOffsetDays } from '../domain/format';

/**
 * Catalogue d'exercices pré-rempli au premier démarrage.
 * Ces identifiants stables évitent les doublons lors des réinitialisations ou imports.
 */
export function getDefaultExercises(nowIso = new Date().toISOString()): Exercise[] {
  return [
    {
      id: 'ex-crimp-20mm',
      name: 'Réglette 20 mm (YY Vertical Penta)',
      shortName: 'Réglette 20 mm',
      category: 'Doigts',
      movementGroup: 'Réglette 20 mm',
      unit: 'kg',
      laterality: 'unilateral',
      weightMode: 'external_load',
      supportsRepsOverride: false,
      protocol:
        'Prise semi-arquée (half crimp, doigts fléchis à ~90° sans bloquer le pouce). Tirage progressif et maintien contrôlé de 5 à 7 secondes sans à-coup. 3 min de repos entre essais max.',
      archived: false,
      sortOrder: 10,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ex-grip-dyno',
      name: 'Poigne (Dynamomètre)',
      shortName: 'Poigne (Dyno)',
      category: 'Doigts',
      movementGroup: 'Poigne',
      unit: 'kg',
      laterality: 'unilateral',
      weightMode: 'external_load',
      supportsRepsOverride: false,
      protocol:
        'Debout, bras tendu le long du corps sans le coller au buste, poignet neutre. Serrage maximal progressif de 3 secondes. 2 essais max par main avec 2 min de repos.',
      archived: false,
      sortOrder: 20,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ex-pullup-1rm',
      name: 'Tractions lestées (1RM)',
      shortName: 'Tractions lestées',
      category: 'Tirage',
      movementGroup: 'Tractions',
      variantLabel: 'Lesté (kg)',
      unit: 'kg',
      laterality: 'bilateral',
      weightMode: 'bodyweight_plus_load',
      supportsRepsOverride: true,
      protocol:
        'Départ bras tendus (dead hang), épaules actives, sans élan ni kipping. Menton clairement au-dessus de la barre. Indiquez uniquement la charge ajoutée (lest).',
      archived: false,
      sortOrder: 30,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ex-pullup-max',
      name: 'Tractions max',
      shortName: 'Tractions max',
      category: 'Tirage',
      movementGroup: 'Tractions',
      variantLabel: 'Max (reps)',
      unit: 'reps',
      laterality: 'bilateral',
      weightMode: 'bodyweight_only',
      supportsRepsOverride: false,
      protocol:
        'Prise pronation largeur d’épaules. Descente bras tendus entre chaque répétition, menton au-dessus de la barre, sans à-coup. Arrêt dès que la technique se dégrade.',
      archived: false,
      sortOrder: 31,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ex-dip-1rm',
      name: 'Dips lestés (1RM)',
      shortName: 'Dips lestés',
      category: 'Poussée',
      movementGroup: 'Dips',
      variantLabel: 'Lesté (kg)',
      unit: 'kg',
      laterality: 'bilateral',
      weightMode: 'bodyweight_plus_load',
      supportsRepsOverride: true,
      protocol:
        'Départ coudes verrouillés en haut. Descente contrôlée jusqu’à épaules sous ou au niveau des coudes (~90°), puis remontée complète. Indiquez uniquement le lest ajouté.',
      archived: false,
      sortOrder: 40,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ex-dip-max',
      name: 'Dips max',
      shortName: 'Dips max',
      category: 'Poussée',
      movementGroup: 'Dips',
      variantLabel: 'Max (reps)',
      unit: 'reps',
      laterality: 'bilateral',
      weightMode: 'bodyweight_only',
      supportsRepsOverride: false,
      protocol:
        'Amplitude complète sans rebond en bas, verrouillage propre des coudes en haut. Une seule série continue sans poser les pieds.',
      archived: false,
      sortOrder: 41,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ex-pushup-max',
      name: 'Pompes max',
      shortName: 'Pompes max',
      category: 'Poussée',
      movementGroup: 'Pompes',
      variantLabel: 'Max (reps)',
      unit: 'reps',
      laterality: 'bilateral',
      weightMode: 'bodyweight_only',
      supportsRepsOverride: false,
      protocol:
        'Gainage strict (corps aligné sans creuser les lombaires). Poitrine frôle le sol, bras tendus en haut. Pause courte autorisée en planche haute uniquement.',
      archived: false,
      sortOrder: 50,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ex-bench-1rm',
      name: 'Développé couché (1RM)',
      shortName: 'Développé couché',
      category: 'Poussée',
      movementGroup: 'Développé couché',
      unit: 'kg',
      laterality: 'bilateral',
      weightMode: 'external_load',
      supportsRepsOverride: true,
      protocol:
        'Fesses collées au banc, pieds ancrés au sol. Descente contrôlée jusqu’à toucher la poitrine sans rebond, poussée jusqu’à verrouillage. Pareur recommandé sur les max.',
      archived: false,
      sortOrder: 60,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export const DEMO_ID_PREFIX = 'demo-';

/**
 * Jeu de données d'exemple réaliste (préfixe "demo-") pour tester les graphiques,
 * classements et corrélations immédiatement, puis supprimer proprement en un clic.
 */
export function createDemoDataset(): { athletes: Athlete[]; measurements: Measurement[] } {
  const nowIso = new Date().toISOString();

  const athletes: Athlete[] = [
    {
      id: 'demo-athlete-lucas',
      firstName: 'Lucas',
      lastName: 'Martin',
      nickname: 'Lucas',
      bodyweightKg: 72,
      birthYear: 1996,
      sex: 'M',
      heightCm: 178,
      armSpanCm: 184,
      dominantHand: 'right',
      climbingStartYear: 2019,
      primaryDiscipline: 'boulder',
      boulderRegularGrade: '7A',
      boulderMaxGrade: '7B+',
      routeRegularGrade: '7a',
      routeMaxGrade: '7b',
      notes: 'Grimpeur exemple (donnée de démo)',
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-athlete-chloe',
      firstName: 'Chloé',
      lastName: 'Bernard',
      nickname: 'Chloé',
      bodyweightKg: 58,
      birthYear: 1998,
      sex: 'F',
      heightCm: 165,
      armSpanCm: 167,
      dominantHand: 'right',
      climbingStartYear: 2020,
      primaryDiscipline: 'mixed',
      boulderRegularGrade: '6C',
      boulderMaxGrade: '7A+',
      routeRegularGrade: '7a+',
      routeMaxGrade: '7b+',
      notes: 'Grimpeuse exemple (donnée de démo)',
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-athlete-enzo',
      firstName: 'Enzo',
      lastName: 'Petit',
      nickname: 'Enzo',
      bodyweightKg: 66,
      birthYear: 2000,
      sex: 'M',
      heightCm: 173,
      armSpanCm: 172,
      dominantHand: 'left',
      climbingStartYear: 2022,
      primaryDiscipline: 'route',
      boulderRegularGrade: '6A+',
      boulderMaxGrade: '6B+',
      routeRegularGrade: '6b',
      routeMaxGrade: '6c',
      notes: 'Grimpeur exemple (donnée de démo)',
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-athlete-maya',
      firstName: 'Maya',
      lastName: 'Leroy',
      nickname: 'Maya',
      bodyweightKg: 61,
      birthYear: 1994,
      sex: 'F',
      heightCm: 169,
      armSpanCm: 174,
      dominantHand: 'right',
      climbingStartYear: 2017,
      primaryDiscipline: 'boulder',
      boulderRegularGrade: '7B',
      boulderMaxGrade: '7C',
      routeRegularGrade: '7b+',
      routeMaxGrade: '7c+',
      notes: 'Grimpeuse exemple (donnée de démo)',
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const m = (
    suffix: string,
    athleteId: string,
    exerciseId: string,
    daysAgo: number,
    payload: Partial<Measurement>
  ): Measurement => {
    const date = getLocalDateOffsetDays(-daysAgo);
    const recordedAt = new Date(Date.now() - daysAgo * 86_400_000).toISOString();
    return {
      id: `${DEMO_ID_PREFIX}m-${suffix}`,
      athleteId,
      exerciseId,
      date,
      recordedAt,
      createdAt: recordedAt,
      updatedAt: recordedAt,
      ...payload,
    };
  };

  const measurements: Measurement[] = [
    // Réglette 20 mm — Lucas (légère progression + légère baisse d'asymétrie)
    m('1', 'demo-athlete-lucas', 'ex-crimp-20mm', 82, { valueLeft: 44, valueRight: 49, bodyweightSnapshotKg: 73.5 }),
    m('2', 'demo-athlete-lucas', 'ex-crimp-20mm', 54, { valueLeft: 47, valueRight: 50.5, bodyweightSnapshotKg: 73 }),
    m('3', 'demo-athlete-lucas', 'ex-crimp-20mm', 28, { valueLeft: 49, valueRight: 52, bodyweightSnapshotKg: 72.5 }),
    m('4', 'demo-athlete-lucas', 'ex-crimp-20mm', 4, { valueLeft: 51, valueRight: 53.5, bodyweightSnapshotKg: 72 }),

    // Réglette 20 mm — Chloé
    m('5', 'demo-athlete-chloe', 'ex-crimp-20mm', 75, { valueLeft: 34, valueRight: 36, bodyweightSnapshotKg: 58.5 }),
    m('6', 'demo-athlete-chloe', 'ex-crimp-20mm', 42, { valueLeft: 36.5, valueRight: 37.5, bodyweightSnapshotKg: 58 }),
    m('7', 'demo-athlete-chloe', 'ex-crimp-20mm', 10, { valueLeft: 39, valueRight: 39.5, bodyweightSnapshotKg: 58 }),

    // Réglette 20 mm — Enzo
    m('8', 'demo-athlete-enzo', 'ex-crimp-20mm', 65, { valueLeft: 32, valueRight: 29, bodyweightSnapshotKg: 66 }),
    m('9', 'demo-athlete-enzo', 'ex-crimp-20mm', 32, { valueLeft: 34, valueRight: 31.5, bodyweightSnapshotKg: 66 }),
    m('10', 'demo-athlete-enzo', 'ex-crimp-20mm', 6, { valueLeft: 36.5, valueRight: 34, bodyweightSnapshotKg: 66 }),

    // Réglette 20 mm — Maya
    m('11', 'demo-athlete-maya', 'ex-crimp-20mm', 70, { valueLeft: 47, valueRight: 48, bodyweightSnapshotKg: 61.5 }),
    m('12', 'demo-athlete-maya', 'ex-crimp-20mm', 35, { valueLeft: 49.5, valueRight: 50, bodyweightSnapshotKg: 61 }),
    m('13', 'demo-athlete-maya', 'ex-crimp-20mm', 3, { valueLeft: 52, valueRight: 52.5, bodyweightSnapshotKg: 61 }),

    // Poigne dynamomètre
    m('14', 'demo-athlete-lucas', 'ex-grip-dyno', 45, { valueLeft: 55, valueRight: 58, bodyweightSnapshotKg: 72.5 }),
    m('15', 'demo-athlete-lucas', 'ex-grip-dyno', 5, { valueLeft: 57.5, valueRight: 60.5, bodyweightSnapshotKg: 72 }),
    m('16', 'demo-athlete-chloe', 'ex-grip-dyno', 12, { valueLeft: 38, valueRight: 39.5, bodyweightSnapshotKg: 58 }),
    m('17', 'demo-athlete-maya', 'ex-grip-dyno', 9, { valueLeft: 45, valueRight: 46, bodyweightSnapshotKg: 61 }),
    m('18', 'demo-athlete-enzo', 'ex-grip-dyno', 7, { valueLeft: 44, valueRight: 41, bodyweightSnapshotKg: 66 }),

    // Tractions lestées (1RM + exemple 3RM estimée)
    m('19', 'demo-athlete-lucas', 'ex-pullup-1rm', 78, { value: 32.5, bodyweightSnapshotKg: 73.5 }),
    m('20', 'demo-athlete-lucas', 'ex-pullup-1rm', 40, { value: 37.5, bodyweightSnapshotKg: 72.5 }),
    m('21', 'demo-athlete-lucas', 'ex-pullup-1rm', 14, { value: 30, reps: 3, bodyweightSnapshotKg: 72, notes: 'Série 3RM propre' }),
    m('22', 'demo-athlete-lucas', 'ex-pullup-1rm', 2, { value: 40, bodyweightSnapshotKg: 72 }),
    m('23', 'demo-athlete-chloe', 'ex-pullup-1rm', 50, { value: 18, bodyweightSnapshotKg: 58 }),
    m('24', 'demo-athlete-chloe', 'ex-pullup-1rm', 11, { value: 22.5, bodyweightSnapshotKg: 58 }),
    m('25', 'demo-athlete-maya', 'ex-pullup-1rm', 48, { value: 28, bodyweightSnapshotKg: 61 }),
    m('26', 'demo-athlete-maya', 'ex-pullup-1rm', 8, { value: 32, bodyweightSnapshotKg: 61 }),
    m('27', 'demo-athlete-enzo', 'ex-pullup-1rm', 25, { value: 15, bodyweightSnapshotKg: 66 }),

    // Tractions max (reps)
    m('28', 'demo-athlete-lucas', 'ex-pullup-max', 20, { value: 19, bodyweightSnapshotKg: 72 }),
    m('29', 'demo-athlete-chloe', 'ex-pullup-max', 16, { value: 14, bodyweightSnapshotKg: 58 }),
    m('30', 'demo-athlete-maya', 'ex-pullup-max', 15, { value: 18, bodyweightSnapshotKg: 61 }),
    m('31', 'demo-athlete-enzo', 'ex-pullup-max', 13, { value: 11, bodyweightSnapshotKg: 66 }),

    // Dips lestés & Développé couché
    m('32', 'demo-athlete-lucas', 'ex-dip-1rm', 30, { value: 45, bodyweightSnapshotKg: 72.5 }),
    m('33', 'demo-athlete-enzo', 'ex-dip-1rm', 19, { value: 25, bodyweightSnapshotKg: 66 }),
    m('34', 'demo-athlete-maya', 'ex-bench-1rm', 21, { value: 57.5, bodyweightSnapshotKg: 61 }),
    m('35', 'demo-athlete-lucas', 'ex-bench-1rm', 18, { value: 92.5, bodyweightSnapshotKg: 72 }),
  ];

  return { athletes, measurements };
}
