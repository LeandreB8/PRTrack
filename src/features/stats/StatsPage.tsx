import { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import type { Athlete, Exercise, Measurement } from '../../types/models';
import { AthleteProgressView } from './AthleteProgressView';
import { CompareAthletesView } from './CompareAthletesView';
import { LeaderboardView } from './LeaderboardView';
import { ScatterView } from './ScatterView';

type StatsSubTab = 'leaderboard' | 'progress' | 'compare' | 'scatter';

interface StatsPageProps {
  athletes: Athlete[];
  exercises: Exercise[];
  measurements: Measurement[];
}

export function StatsPage({ athletes, exercises, measurements }: StatsPageProps) {
  const [subTab, setSubTab] = useState<StatsSubTab>('leaderboard');
  const [selectedExerciseId, setSelectedExerciseId] = useState(exercises[0]?.id ?? '');

  useEffect(() => {
    if (exercises.length > 0 && !exercises.some((e) => e.id === selectedExerciseId)) {
      setSelectedExerciseId(exercises[0].id);
    }
  }, [exercises, selectedExerciseId]);

  if (athletes.length === 0 || measurements.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-6 w-6" />}
        title="Pas encore de statistiques"
        description="Enregistrez quelques mesures dans Saisie (ou chargez le jeu d’exemple dans Gérer > Données) pour débloquer les graphiques et classements."
      />
    );
  }

  return (
    <div className="space-y-4">
      <SegmentedControl<StatsSubTab>
        size="sm"
        value={subTab}
        onChange={setSubTab}
        options={[
          { value: 'leaderboard', label: 'Classement' },
          { value: 'progress', label: 'Progression' },
          { value: 'compare', label: 'Comparer' },
          { value: 'scatter', label: 'Corrélation' },
        ]}
      />

      {subTab === 'leaderboard' && (
        <LeaderboardView
          athletes={athletes}
          exercises={exercises}
          measurements={measurements}
          selectedExerciseId={selectedExerciseId}
          onSelectExercise={setSelectedExerciseId}
        />
      )}

      {subTab === 'progress' && (
        <AthleteProgressView
          athletes={athletes}
          exercises={exercises}
          measurements={measurements}
          selectedExerciseId={selectedExerciseId}
          onSelectExercise={setSelectedExerciseId}
        />
      )}

      {subTab === 'compare' && (
        <CompareAthletesView
          athletes={athletes}
          exercises={exercises}
          measurements={measurements}
          selectedExerciseId={selectedExerciseId}
          onSelectExercise={setSelectedExerciseId}
        />
      )}

      {subTab === 'scatter' && (
        <ScatterView
          athletes={athletes}
          exercises={exercises}
          measurements={measurements}
          selectedExerciseId={selectedExerciseId}
          onSelectExercise={setSelectedExerciseId}
        />
      )}
    </div>
  );
}
