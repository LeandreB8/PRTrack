import { useState } from 'react';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import type { Athlete, Exercise, Measurement } from '../../types/models';
import { AthletesSection } from './AthletesSection';
import { DataSection } from './DataSection';
import { ExercisesSection } from './ExercisesSection';

type ManageTab = 'athletes' | 'exercises' | 'data';

interface ManagePageProps {
  athletes: Athlete[];
  exercises: Exercise[];
  measurements: Measurement[];
  hasDemoData: boolean;
  lastExportAt: string | null;
  lastSyncedAt: string | null;
}

export function ManagePage({
  athletes,
  exercises,
  measurements,
  hasDemoData,
  lastExportAt,
  lastSyncedAt,
}: ManagePageProps) {
  const [subTab, setSubTab] = useState<ManageTab>('athletes');

  return (
    <div className="space-y-4">
      <SegmentedControl<ManageTab>
        value={subTab}
        onChange={setSubTab}
        options={[
          { value: 'athletes', label: `Profils (${athletes.filter((a) => !a.archived).length})` },
          { value: 'exercises', label: `Exercices (${exercises.filter((e) => !e.archived).length})` },
          { value: 'data', label: 'Données' },
        ]}
      />

      {subTab === 'athletes' && (
        <AthletesSection athletes={athletes} measurements={measurements} />
      )}

      {subTab === 'exercises' && <ExercisesSection exercises={exercises} />}

      {subTab === 'data' && (
        <DataSection
          athleteCount={athletes.length}
          exerciseCount={exercises.length}
          measurementCount={measurements.length}
          hasDemoData={hasDemoData}
          lastExportAt={lastExportAt}
          lastSyncedAt={lastSyncedAt}
        />
      )}
    </div>
  );
}
