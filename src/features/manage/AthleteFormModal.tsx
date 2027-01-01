import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../../components/ui/Modal';
import { BOULDER_GRADES, ROUTE_GRADES } from '../../domain/grades';
import { formatNumber, parseDecimalInput } from '../../domain/format';
import type { Athlete, AthleteInput, Discipline, DominantHand, Sex } from '../../types/models';

interface AthleteFormModalProps {
  open: boolean;
  onClose: () => void;
  athlete?: Athlete | null;
  onSubmit: (input: AthleteInput) => Promise<void>;
}

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-orange-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-orange-500 dark:focus:bg-slate-900';
const labelCls = 'mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400';

export function AthleteFormModal({ open, onClose, athlete, onSubmit }: AthleteFormModalProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nickname, setNickname] = useState('');
  const [bodyweight, setBodyweight] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [sex, setSex] = useState<Sex | ''>('');
  const [heightCm, setHeightCm] = useState('');
  const [armSpanCm, setArmSpanCm] = useState('');
  const [dominantHand, setDominantHand] = useState<DominantHand | ''>('');
  const [climbingStartYear, setClimbingStartYear] = useState('');
  const [primaryDiscipline, setPrimaryDiscipline] = useState<Discipline | ''>('');
  const [boulderRegularGrade, setBoulderRegularGrade] = useState('');
  const [boulderMaxGrade, setBoulderMaxGrade] = useState('');
  const [routeRegularGrade, setRouteRegularGrade] = useState('');
  const [routeMaxGrade, setRouteMaxGrade] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFirstName(athlete?.firstName ?? '');
    setLastName(athlete?.lastName ?? '');
    setNickname(athlete?.nickname ?? '');
    setBodyweight(athlete?.bodyweightKg != null ? String(athlete.bodyweightKg).replace('.', ',') : '');
    setBirthYear(athlete?.birthYear != null ? String(athlete.birthYear) : '');
    setSex(athlete?.sex ?? '');
    setHeightCm(athlete?.heightCm != null ? String(athlete.heightCm).replace('.', ',') : '');
    setArmSpanCm(athlete?.armSpanCm != null ? String(athlete.armSpanCm).replace('.', ',') : '');
    setDominantHand(athlete?.dominantHand ?? '');
    setClimbingStartYear(
      athlete?.climbingStartYear != null ? String(athlete.climbingStartYear) : ''
    );
    setPrimaryDiscipline(athlete?.primaryDiscipline ?? '');
    setBoulderRegularGrade(athlete?.boulderRegularGrade ?? '');
    setBoulderMaxGrade(athlete?.boulderMaxGrade ?? '');
    setRouteRegularGrade(athlete?.routeRegularGrade ?? '');
    setRouteMaxGrade(athlete?.routeMaxGrade ?? '');
    setNotes(athlete?.notes ?? '');
  }, [open, athlete]);

  const parsedHeight = parseDecimalInput(heightCm);
  const parsedSpan = parseDecimalInput(armSpanCm);
  const apePreview =
    parsedHeight && parsedSpan && parsedHeight > 0 && parsedSpan > 0
      ? Math.round((parsedSpan - parsedHeight) * 10) / 10
      : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!firstName.trim()) {
      setError('Le prénom est obligatoire.');
      return;
    }

    const bw = bodyweight.trim() ? parseDecimalInput(bodyweight) : undefined;
    if (bodyweight.trim() && (bw == null || bw <= 0 || bw > 300)) {
      setError('Poids invalide (entre 1 et 300 kg).');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        firstName: firstName.trim(),
        lastName: lastName.trim() || undefined,
        nickname: nickname.trim() || undefined,
        bodyweightKg: bw ?? undefined,
        birthYear: birthYear.trim() ? Number(birthYear) : undefined,
        sex: sex || undefined,
        heightCm: parsedHeight ?? undefined,
        armSpanCm: parsedSpan ?? undefined,
        dominantHand: dominantHand || undefined,
        climbingStartYear: climbingStartYear.trim() ? Number(climbingStartYear) : undefined,
        primaryDiscipline: primaryDiscipline || undefined,
        boulderRegularGrade: boulderRegularGrade || undefined,
        boulderMaxGrade: boulderMaxGrade || undefined,
        routeRegularGrade: routeRegularGrade || undefined,
        routeMaxGrade: routeMaxGrade || undefined,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={athlete ? 'Modifier le profil' : 'Nouveau grimpeur'}
      subtitle="Aucun compte ni mot de passe requis."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Section Identité */}
        <section className="space-y-3">
          <h3 className="text-xs font-bold tracking-wider text-slate-400 uppercase">Identité</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Prénom *</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ex: Alex"
                className={inputCls}
                autoFocus={!athlete}
              />
            </div>
            <div>
              <label className={labelCls}>Nom</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Optionnel"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Pseudo (affiché en priorité)</label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Ex: AlexB"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Sexe</label>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as Sex | '')}
                className={inputCls}
              >
                <option value="">—</option>
                <option value="M">Homme</option>
                <option value="F">Femme</option>
                <option value="other">Autre</option>
              </select>
            </div>
          </div>
        </section>

        {/* Section Mensurations */}
        <section className="space-y-3">
          <h3 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
            Mensurations &amp; profil
          </h3>
          <div>
            <label className={labelCls}>Poids corporel actuel (kg)</label>
            <input
              type="text"
              inputMode="decimal"
              value={bodyweight}
              onChange={(e) => setBodyweight(e.target.value)}
              placeholder="Ex: 70,5"
              className={`${inputCls} tabular-nums`}
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Copié silencieusement dans chaque nouveau test. Modifier ce poids ne change jamais les
              anciens ratios.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Taille (cm)</label>
              <input
                type="text"
                inputMode="decimal"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="Ex: 175"
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label className={labelCls}>Envergure (cm)</label>
              <input
                type="text"
                inputMode="decimal"
                value={armSpanCm}
                onChange={(e) => setArmSpanCm(e.target.value)}
                placeholder="Ex: 180"
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>
          {apePreview !== null && (
            <p className="text-xs font-semibold text-sky-700 dark:text-sky-400">
              Ape Index calculé : {apePreview > 0 ? `+${formatNumber(apePreview)}` : formatNumber(apePreview)} cm
            </p>
          )}

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className={labelCls}>Année naiss.</label>
              <input
                type="number"
                inputMode="numeric"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                placeholder="1997"
                min={1920}
                max={2025}
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label className={labelCls}>Début escalade</label>
              <input
                type="number"
                inputMode="numeric"
                value={climbingStartYear}
                onChange={(e) => setClimbingStartYear(e.target.value)}
                placeholder="2021"
                min={1950}
                max={2030}
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label className={labelCls}>Main dom.</label>
              <select
                value={dominantHand}
                onChange={(e) => setDominantHand(e.target.value as DominantHand | '')}
                className={inputCls}
              >
                <option value="">—</option>
                <option value="right">Droite</option>
                <option value="left">Gauche</option>
                <option value="ambidextrous">Ambi</option>
              </select>
            </div>
          </div>
        </section>

        {/* Section Niveau Escalade */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Niveau d’escalade
            </h3>
            <select
              value={primaryDiscipline}
              onChange={(e) => setPrimaryDiscipline(e.target.value as Discipline | '')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="">Discipline principale</option>
              <option value="boulder">Bloc</option>
              <option value="route">Voie</option>
              <option value="mixed">Mixte</option>
            </select>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Régulier = réussi ~80 % du temps en 1 à 3 essais. Max = projet ou perf récente.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Bloc régulier</label>
              <select
                value={boulderRegularGrade}
                onChange={(e) => setBoulderRegularGrade(e.target.value)}
                className={inputCls}
              >
                <option value="">—</option>
                {BOULDER_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Bloc max (projet)</label>
              <select
                value={boulderMaxGrade}
                onChange={(e) => setBoulderMaxGrade(e.target.value)}
                className={inputCls}
              >
                <option value="">—</option>
                {BOULDER_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Voie régulière</label>
              <select
                value={routeRegularGrade}
                onChange={(e) => setRouteRegularGrade(e.target.value)}
                className={inputCls}
              >
                <option value="">—</option>
                {ROUTE_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Voie max (projet)</label>
              <select
                value={routeMaxGrade}
                onChange={(e) => setRouteMaxGrade(e.target.value)}
                className={inputCls}
              >
                <option value="">—</option>
                {ROUTE_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <div>
          <label className={labelCls}>Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Blessures passées, objectifs…"
            className={inputCls}
          />
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-xl bg-orange-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-500 disabled:opacity-60"
          >
            {saving ? 'Enregistrement…' : athlete ? 'Mettre à jour' : 'Créer le profil'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
