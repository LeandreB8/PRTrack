import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { db } from './database';
import type { Athlete, Exercise, Measurement } from '../types/models';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

const STORAGE_CONFIG_KEY = 'prtrack_supabase_config';
const META_LAST_SYNC_KEY = 'lastSyncedAt';

export function getSupabaseConfig(): SupabaseConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseConfig>;
      if (parsed.url?.trim() && parsed.anonKey?.trim()) {
        return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim() };
      }
    }
  } catch {
    // ignore storage errors
  }

  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (envUrl?.trim() && envKey?.trim()) {
    return { url: envUrl.trim(), anonKey: envKey.trim() };
  }

  return null;
}

export function isEnvSupabaseConfigured(): boolean {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  return Boolean(envUrl?.trim() && envKey?.trim());
}

export function saveSupabaseConfig(config: SupabaseConfig | null): void {
  if (!config) {
    localStorage.removeItem(STORAGE_CONFIG_KEY);
  } else {
    localStorage.setItem(
      STORAGE_CONFIG_KEY,
      JSON.stringify({ url: config.url.trim(), anonKey: config.anonKey.trim() })
    );
  }
  cachedClient = null;
  cachedClientKey = '';
}

export function isSyncConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

let cachedClient: SupabaseClient | null = null;
let cachedClientKey = '';

function getClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  const key = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedClientKey === key) return cachedClient;
  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: { persistSession: false },
  });
  cachedClientKey = key;
  return cachedClient;
}

export async function getLastSyncedAt(): Promise<string | null> {
  const row = await db.meta.get(META_LAST_SYNC_KEY);
  return row?.value ?? null;
}

// --- Conversions camelCase <-> snake_case pour PostgreSQL / Supabase ---

function athleteToRow(a: Athlete) {
  return {
    id: a.id,
    first_name: a.firstName,
    last_name: a.lastName ?? null,
    nickname: a.nickname ?? null,
    bodyweight_kg: a.bodyweightKg ?? null,
    birth_year: a.birthYear ?? null,
    sex: a.sex ?? null,
    height_cm: a.heightCm ?? null,
    arm_span_cm: a.armSpanCm ?? null,
    dominant_hand: a.dominantHand ?? null,
    climbing_start_year: a.climbingStartYear ?? null,
    primary_discipline: a.primaryDiscipline ?? null,
    boulder_regular_grade: a.boulderRegularGrade ?? null,
    boulder_max_grade: a.boulderMaxGrade ?? null,
    route_regular_grade: a.routeRegularGrade ?? null,
    route_max_grade: a.routeMaxGrade ?? null,
    notes: a.notes ?? null,
    archived: a.archived,
    created_at: a.createdAt,
    updated_at: a.updatedAt,
    deleted_at: a.deletedAt ?? null,
  };
}

function rowToAthlete(r: Record<string, unknown>): Athlete {
  return {
    id: String(r.id),
    firstName: String(r.first_name ?? ''),
    lastName: r.last_name != null ? String(r.last_name) : undefined,
    nickname: r.nickname != null ? String(r.nickname) : undefined,
    bodyweightKg: r.bodyweight_kg != null ? Number(r.bodyweight_kg) : undefined,
    birthYear: r.birth_year != null ? Number(r.birth_year) : undefined,
    sex: r.sex != null ? (String(r.sex) as Athlete['sex']) : undefined,
    heightCm: r.height_cm != null ? Number(r.height_cm) : undefined,
    armSpanCm: r.arm_span_cm != null ? Number(r.arm_span_cm) : undefined,
    dominantHand:
      r.dominant_hand != null ? (String(r.dominant_hand) as Athlete['dominantHand']) : undefined,
    climbingStartYear: r.climbing_start_year != null ? Number(r.climbing_start_year) : undefined,
    primaryDiscipline:
      r.primary_discipline != null
        ? (String(r.primary_discipline) as Athlete['primaryDiscipline'])
        : undefined,
    boulderRegularGrade:
      r.boulder_regular_grade != null ? String(r.boulder_regular_grade) : undefined,
    boulderMaxGrade: r.boulder_max_grade != null ? String(r.boulder_max_grade) : undefined,
    routeRegularGrade: r.route_regular_grade != null ? String(r.route_regular_grade) : undefined,
    routeMaxGrade: r.route_max_grade != null ? String(r.route_max_grade) : undefined,
    notes: r.notes != null ? String(r.notes) : undefined,
    archived: Boolean(r.archived),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    deletedAt: r.deleted_at != null ? String(r.deleted_at) : undefined,
  };
}

function exerciseToRow(e: Exercise) {
  return {
    id: e.id,
    name: e.name,
    short_name: e.shortName ?? null,
    category: e.category,
    movement_group: e.movementGroup,
    variant_label: e.variantLabel ?? null,
    unit: e.unit,
    laterality: e.laterality,
    weight_mode: e.weightMode,
    supports_reps_override: e.supportsRepsOverride,
    protocol: e.protocol,
    archived: e.archived,
    sort_order: e.sortOrder,
    created_at: e.createdAt,
    updated_at: e.updatedAt,
    deleted_at: e.deletedAt ?? null,
  };
}

function rowToExercise(r: Record<string, unknown>): Exercise {
  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    shortName: r.short_name != null ? String(r.short_name) : undefined,
    category: String(r.category ?? 'Autre'),
    movementGroup: String(r.movement_group ?? r.name ?? ''),
    variantLabel: r.variant_label != null ? String(r.variant_label) : undefined,
    unit: String(r.unit ?? 'kg') as Exercise['unit'],
    laterality: String(r.laterality ?? 'bilateral') as Exercise['laterality'],
    weightMode: String(r.weight_mode ?? 'external_load') as Exercise['weightMode'],
    supportsRepsOverride: Boolean(r.supports_reps_override),
    protocol: String(r.protocol ?? ''),
    archived: Boolean(r.archived),
    sortOrder: Number(r.sort_order ?? 100),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    deletedAt: r.deleted_at != null ? String(r.deleted_at) : undefined,
  };
}

function measurementToRow(m: Measurement) {
  return {
    id: m.id,
    athlete_id: m.athleteId,
    exercise_id: m.exerciseId,
    date: m.date,
    recorded_at: m.recordedAt,
    value: m.value ?? null,
    value_left: m.valueLeft ?? null,
    value_right: m.valueRight ?? null,
    reps: m.reps ?? null,
    bodyweight_snapshot_kg: m.bodyweightSnapshotKg ?? null,
    notes: m.notes ?? null,
    created_at: m.createdAt,
    updated_at: m.updatedAt,
    deleted_at: m.deletedAt ?? null,
  };
}

function rowToMeasurement(r: Record<string, unknown>): Measurement {
  return {
    id: String(r.id),
    athleteId: String(r.athlete_id),
    exerciseId: String(r.exercise_id),
    date: String(r.date),
    recordedAt: String(r.recorded_at),
    value: r.value != null ? Number(r.value) : undefined,
    valueLeft: r.value_left != null ? Number(r.value_left) : undefined,
    valueRight: r.value_right != null ? Number(r.value_right) : undefined,
    reps: r.reps != null ? Number(r.reps) : undefined,
    bodyweightSnapshotKg:
      r.bodyweight_snapshot_kg != null ? Number(r.bodyweight_snapshot_kg) : undefined,
    notes: r.notes != null ? String(r.notes) : undefined,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    deletedAt: r.deleted_at != null ? String(r.deleted_at) : undefined,
  };
}

export interface SyncResult {
  pushed: number;
  pulled: number;
  syncedAt: string;
}

type SyncState = { status: 'idle' | 'syncing' | 'error'; error?: string; syncedAt?: string };
type SyncListener = (state: SyncState) => void;
const listeners = new Set<SyncListener>();
let currentSyncState: SyncState = { status: 'idle' };

export function getSyncState(): SyncState {
  return currentSyncState;
}

export function subscribeSyncStatus(listener: SyncListener): () => void {
  listeners.add(listener);
  listener(currentSyncState);
  return () => {
    listeners.delete(listener);
  };
}

function emitSyncStatus(state: SyncState) {
  currentSyncState = state;
  listeners.forEach((fn) => fn(state));
}

const SYNC_TIMEOUT_MS = 15_000;

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

let activeSyncPromise: Promise<SyncResult> | null = null;

export async function testSupabaseConnection(config: SupabaseConfig): Promise<void> {
  const client = createClient(config.url.trim(), config.anonKey.trim(), {
    auth: { persistSession: false },
  });
  const { error } = await client.from('exercises').select('id').limit(1);
  if (error) throw new Error(error.message);
}

/**
 * Synchronisation bidirectionnelle simple (last-write-wins sur updatedAt).
 * Ne supprime jamais de données localement : les suppressions passent par deletedAt.
 */
export async function syncNow(): Promise<SyncResult> {
  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  const client = getClient();
  if (!client) {
    throw new Error('Supabase n’est pas configuré.');
  }

  emitSyncStatus({ status: 'syncing' });

  const run = async (): Promise<SyncResult> => {
    const lastSyncedAt = await getLastSyncedAt();
    const syncStartedAt = new Date().toISOString();

    const [localAthletes, localExercises, localMeasurements] = await Promise.all([
      lastSyncedAt
        ? db.athletes.where('updatedAt').above(lastSyncedAt).toArray()
        : db.athletes.toArray(),
      lastSyncedAt
        ? db.exercises.where('updatedAt').above(lastSyncedAt).toArray()
        : db.exercises.toArray(),
      lastSyncedAt
        ? db.measurements.where('updatedAt').above(lastSyncedAt).toArray()
        : db.measurements.toArray(),
    ]);

    let pushed = 0;

    if (localAthletes.length > 0) {
      const { error } = await client.from('athletes').upsert(localAthletes.map(athleteToRow));
      if (error) throw new Error(`Athletes push: ${error.message}`);
      pushed += localAthletes.length;
    }

    if (localExercises.length > 0) {
      const { error } = await client.from('exercises').upsert(localExercises.map(exerciseToRow));
      if (error) throw new Error(`Exercises push: ${error.message}`);
      pushed += localExercises.length;
    }

    if (localMeasurements.length > 0) {
      const { error } = await client
        .from('measurements')
        .upsert(localMeasurements.map(measurementToRow));
      if (error) throw new Error(`Measurements push: ${error.message}`);
      pushed += localMeasurements.length;
    }

    // Pull des nouveautés distantes
    let aQuery = client.from('athletes').select('*');
    let eQuery = client.from('exercises').select('*');
    let mQuery = client.from('measurements').select('*');
    if (lastSyncedAt) {
      aQuery = aQuery.gt('updated_at', lastSyncedAt);
      eQuery = eQuery.gt('updated_at', lastSyncedAt);
      mQuery = mQuery.gt('updated_at', lastSyncedAt);
    }

    const [aRes, eRes, mRes] = await Promise.all([aQuery, eQuery, mQuery]);
    if (aRes.error) throw new Error(`Athletes pull: ${aRes.error.message}`);
    if (eRes.error) throw new Error(`Exercises pull: ${eRes.error.message}`);
    if (mRes.error) throw new Error(`Measurements pull: ${mRes.error.message}`);

    const remoteAthletes = (aRes.data ?? []).map(rowToAthlete);
    const remoteExercises = (eRes.data ?? []).map(rowToExercise);
    const remoteMeasurements = (mRes.data ?? []).map(rowToMeasurement);

    let pulled = 0;

    await db.transaction('rw', db.athletes, db.exercises, db.measurements, db.meta, async () => {
      for (const remote of remoteAthletes) {
        const local = await db.athletes.get(remote.id);
        if (!local || remote.updatedAt > local.updatedAt) {
          await db.athletes.put(remote);
          pulled++;
        }
      }
      for (const remote of remoteExercises) {
        const local = await db.exercises.get(remote.id);
        if (!local || remote.updatedAt > local.updatedAt) {
          await db.exercises.put(remote);
          pulled++;
        }
      }
      for (const remote of remoteMeasurements) {
        const local = await db.measurements.get(remote.id);
        if (!local || remote.updatedAt > local.updatedAt) {
          await db.measurements.put(remote);
          pulled++;
        }
      }
      await db.meta.put({ key: META_LAST_SYNC_KEY, value: syncStartedAt });
    });

    emitSyncStatus({ status: 'idle', syncedAt: syncStartedAt });
    return { pushed, pulled, syncedAt: syncStartedAt };
  };

  activeSyncPromise = withTimeout(
    run(),
    SYNC_TIMEOUT_MS,
    'Délai de synchro dépassé (vérifiez la connexion)'
  )
    .catch((err) => {
      const message = err instanceof Error ? err.message : 'Erreur de synchronisation';
      emitSyncStatus({ status: 'error', error: message });
      throw err;
    })
    .finally(() => {
      activeSyncPromise = null;
    });

  return activeSyncPromise;
}

let syncTimer: number | null = null;

/**
 * Planifie une synchronisation discrète 2 secondes après une modification locale.
 */
export function scheduleSync(): void {
  if (!isSyncConfigured() || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return;
  }
  if (syncTimer !== null) {
    window.clearTimeout(syncTimer);
  }
  syncTimer = window.setTimeout(() => {
    syncTimer = null;
    void syncNow().catch(() => {
      // Erreur déjà remontée aux écouteurs d'état ; l'appli continue localement.
    });
  }, 2000);
}
