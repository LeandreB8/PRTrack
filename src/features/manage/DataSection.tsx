import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import {
  exportJsonBackup,
  exportMeasurementsCsv,
  importJsonBackup,
  migrateBackupEnvelope,
} from '../../db/backup';
import { clearDemoData, loadDemoData } from '../../db/repository';
import {
  getSupabaseConfig,
  isEnvSupabaseConfigured,
  saveSupabaseConfig,
  syncNow,
  testSupabaseConnection,
} from '../../db/sync';
import { formatDateTimeShort } from '../../domain/format';
import { useUndoToast } from '../../hooks/useUndoToast';
import { SCHEMA_VERSION, type BackupEnvelope } from '../../types/models';

interface DataSectionProps {
  athleteCount: number;
  exerciseCount: number;
  measurementCount: number;
  hasDemoData: boolean;
  lastExportAt: string | null;
  lastSyncedAt: string | null;
}

export function DataSection({
  athleteCount,
  exerciseCount,
  measurementCount,
  hasDemoData,
  lastExportAt,
  lastSyncedAt,
}: DataSectionProps) {
  const { showToast } = useUndoToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [pendingImport, setPendingImport] = useState<BackupEnvelope | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importing, setImporting] = useState(false);

  const envConfigured = isEnvSupabaseConfigured();
  const existingCfg = getSupabaseConfig();
  const [showCloudForm, setShowCloudForm] = useState(false);
  const [supabaseUrl, setSupabaseUrl] = useState(existingCfg?.url ?? '');
  const [supabaseKey, setSupabaseKey] = useState(existingCfg?.anonKey ?? '');
  const [cloudBusy, setCloudBusy] = useState(false);

  const isExportOverdue =
    measurementCount > 0 &&
    (!lastExportAt || Date.now() - new Date(lastExportAt).getTime() > 14 * 86_400_000);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      const envelope = migrateBackupEnvelope(raw);
      setImportMode('merge');
      setPendingImport(envelope);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Fichier JSON invalide', { tone: 'danger' });
    }
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    setImporting(true);
    try {
      await importJsonBackup(pendingImport, importMode);
      setPendingImport(null);
      showToast(
        importMode === 'merge' ? 'Import fusionné sans perte !' : 'Sauvegarde restaurée !',
        { tone: 'success' }
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erreur import', { tone: 'danger' });
    } finally {
      setImporting(false);
    }
  };

  const handleSaveCloud = async () => {
    if (!supabaseUrl.trim() || !supabaseKey.trim()) {
      showToast('Renseignez l’URL et la clé anon Supabase', { tone: 'danger' });
      return;
    }
    setCloudBusy(true);
    try {
      await testSupabaseConnection({ url: supabaseUrl, anonKey: supabaseKey });
      saveSupabaseConfig({ url: supabaseUrl, anonKey: supabaseKey });
      window.dispatchEvent(new Event('prtrack-sync-config-changed'));
      const res = await syncNow();
      setShowCloudForm(false);
      showToast(`Cloud connecté ! (${res.pushed} envoyées, ${res.pulled} reçues)`, {
        tone: 'success',
      });
    } catch (err) {
      showToast(`Connexion impossible : ${err instanceof Error ? err.message : 'erreur'}`, {
        tone: 'danger',
      });
    } finally {
      setCloudBusy(false);
    }
  };

  const handleDisconnectCloud = () => {
    saveSupabaseConfig(null);
    setSupabaseUrl('');
    setSupabaseKey('');
    window.dispatchEvent(new Event('prtrack-sync-config-changed'));
    showToast('Mode local réactivé (données conservées)');
  };

  return (
    <div className="space-y-4">
      {/* Résumé de la base locale */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="h-4.5 w-4.5 text-orange-600" />
            <h3 className="font-bold text-slate-900 dark:text-slate-100">Base de données</h3>
          </div>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Schéma v{SCHEMA_VERSION}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 py-2.5 dark:bg-slate-800/70">
            <div className="text-lg font-extrabold text-slate-900 tabular-nums dark:text-white">
              {athleteCount}
            </div>
            <div className="text-[11px] font-medium text-slate-500">Profils</div>
          </div>
          <div className="rounded-xl bg-slate-50 py-2.5 dark:bg-slate-800/70">
            <div className="text-lg font-extrabold text-slate-900 tabular-nums dark:text-white">
              {exerciseCount}
            </div>
            <div className="text-[11px] font-medium text-slate-500">Exercices</div>
          </div>
          <div className="rounded-xl bg-slate-50 py-2.5 dark:bg-slate-800/70">
            <div className="text-lg font-extrabold text-slate-900 tabular-nums dark:text-white">
              {measurementCount}
            </div>
            <div className="text-[11px] font-medium text-slate-500">Mesures</div>
          </div>
        </div>
      </div>

      {/* Export / Import */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100">Sauvegardes &amp; Export</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {lastExportAt
                ? `Dernier export : ${formatDateTimeShort(lastExportAt)}`
                : 'Aucune sauvegarde exportée pour le moment.'}
            </p>
          </div>
          {isExportOverdue ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              À sauvegarder
            </span>
          ) : lastExportAt ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={async () => {
              await exportJsonBackup();
              showToast('Sauvegarde JSON téléchargée', { tone: 'success' });
            }}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-3 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900"
          >
            <Download className="h-4 w-4" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={async () => {
              await exportMeasurementsCsv();
              showToast('Export CSV (Excel) téléchargé', { tone: 'success' });
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Export CSV
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs font-bold text-slate-700 transition hover:border-orange-400 hover:bg-orange-50/50 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300"
        >
          <Upload className="h-4 w-4" />
          Importer une sauvegarde JSON
        </button>
      </div>

      {/* Synchronisation Cloud optionnelle (Supabase) */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cloud className={`h-4.5 w-4.5 ${existingCfg ? 'text-emerald-600' : 'text-slate-400'}`} />
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100">
                Synchronisation Cloud (optionnel)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {existingCfg
                  ? `Connecté à Supabase${lastSyncedAt ? ` · ${formatDateTimeShort(lastSyncedAt)}` : ''}`
                  : 'Actuellement en mode 100 % local sur cet appareil.'}
              </p>
            </div>
          </div>
        </div>

        {existingCfg && (
          <div className="flex gap-2">
            <button
              type="button"
              disabled={cloudBusy}
              onClick={async () => {
                setCloudBusy(true);
                try {
                  const res = await syncNow();
                  showToast(`Synchro terminée (${res.pushed} envoyées, ${res.pulled} reçues)`, {
                    tone: 'success',
                  });
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Erreur synchro', {
                    tone: 'danger',
                  });
                } finally {
                  setCloudBusy(false);
                }
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${cloudBusy ? 'animate-spin' : ''}`} />
              Synchroniser
            </button>
            {!envConfigured && (
              <button
                type="button"
                onClick={handleDisconnectCloud}
                className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Déconnecter
              </button>
            )}
          </div>
        )}

        {!envConfigured && (
          <div>
            <button
              type="button"
              onClick={() => setShowCloudForm((v) => !v)}
              className="text-xs font-semibold text-orange-600 hover:underline dark:text-orange-400"
            >
              {showCloudForm
                ? 'Masquer la configuration Supabase'
                : existingCfg
                  ? 'Modifier les identifiants Supabase'
                  : 'Configurer Supabase pour synchroniser téléphone & PC'}
            </button>

            {showCloudForm && (
              <div className="mt-3 space-y-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Exécutez d’abord <code>supabase/schema.sql</code> dans votre projet Supabase gratuit,
                  puis collez l’URL du projet et la clé publique <code>anon</code>.
                </p>
                <input
                  type="url"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  placeholder="https://xxxxx.supabase.co"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="text"
                  value={supabaseKey}
                  onChange={(e) => setSupabaseKey(e.target.value)}
                  placeholder="Clé anon publique Supabase"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900"
                />
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={handleSaveCloud}
                  className="w-full rounded-lg bg-orange-600 py-2 text-xs font-bold text-white transition hover:bg-orange-500 disabled:opacity-60"
                >
                  {cloudBusy ? 'Test en cours…' : 'Tester et activer la synchro'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Données de démonstration */}
      <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4.5 w-4.5 text-amber-500" />
          <h3 className="font-bold text-slate-900 dark:text-slate-100">Données d’exemple</h3>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Charge 4 grimpeurs et ~35 mesures réalistes sur 3 mois pour tester les graphiques,
          comparaisons et asymétries sans toucher à vos propres données.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              await loadDemoData();
              showToast('Données d’exemple chargées !', { tone: 'success' });
            }}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Charger l’exemple
          </button>
          {hasDemoData && (
            <button
              type="button"
              onClick={async () => {
                await clearDemoData();
                showToast('Données d’exemple supprimées');
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Retirer
            </button>
          )}
        </div>
      </div>

      {/* Modal confirmation import JSON */}
      <Modal
        open={pendingImport !== null}
        onClose={() => setPendingImport(null)}
        title="Importer une sauvegarde"
        subtitle={
          pendingImport
            ? `Export du ${formatDateTimeShort(pendingImport.exportedAt)} · Schéma v${pendingImport.schemaVersion}`
            : ''
        }
      >
        {pendingImport && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800">
              <div>
                <div className="text-base font-extrabold tabular-nums">
                  {pendingImport.data.athletes.length}
                </div>
                <div className="text-[11px] text-slate-500">Profils</div>
              </div>
              <div>
                <div className="text-base font-extrabold tabular-nums">
                  {pendingImport.data.exercises.length}
                </div>
                <div className="text-[11px] text-slate-500">Exercices</div>
              </div>
              <div>
                <div className="text-base font-extrabold tabular-nums">
                  {pendingImport.data.measurements.length}
                </div>
                <div className="text-[11px] text-slate-500">Mesures</div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                  className="mt-1 accent-orange-600"
                />
                <span className="text-xs">
                  <strong className="block font-bold text-slate-900 dark:text-white">
                    Fusionner sans perte (recommandé)
                  </strong>
                  Ajoute les nouvelles données et garde la version la plus récente en cas de conflit.
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/40 p-3 dark:border-rose-500/30 dark:bg-rose-500/5">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                  className="mt-1 accent-rose-600"
                />
                <span className="text-xs">
                  <strong className="block font-bold text-rose-700 dark:text-rose-300">
                    Tout remplacer
                  </strong>
                  Efface les données locales actuelles puis restaure exactement ce fichier.
                </span>
              </label>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={confirmImport}
                className="flex-1 rounded-xl bg-orange-600 py-3 text-sm font-bold text-white hover:bg-orange-500 disabled:opacity-60"
              >
                {importing ? 'Import…' : 'Confirmer'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
