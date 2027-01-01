# PRTrack — Suivi de force & performances (Escalade & Musculation)

**PRTrack** est une application web **mobile-first et installable sur téléphone (PWA)**, conçue pour être **100 % gratuite**, ultra-rapide à utiliser à la salle d’escalade (même hors connexion) et sans système de compte ni mot de passe.

---

## 1. Choix d’architecture (en clair)

- **Interface web moderne** : React 19 + TypeScript + Tailwind CSS v4 + Vite. Léger, rapide sur smartphone, facile à maintenir et à faire évoluer.
- **PWA (Progressive Web App)** : `vite-plugin-pwa` génère automatiquement le manifest et le service worker pour installer PRTrack sur l’écran d’accueil iPhone / Android et l’ouvrir même sans réseau à la salle.
- **Base de données locale prioritaire (Local-First)** : **Dexie (IndexedDB)** stocke toutes les données directement dans le navigateur du téléphone/PC. Zéro serveur obligatoire, zéro latence, fonctionne hors ligne.
- **Synchronisation cloud optionnelle (100 % gratuite)** : **Supabase** (PostgreSQL gratuit) peut être activé plus tard sans changer une ligne de code, simplement en renseignant l’URL et la clé publique `anon` dans `Gérer > Données` (ou via `.env`).
- **Graphiques interactifs** : **Recharts** pour les courbes de progression, comparaisons multi-grimpeurs, évolution de l’asymétrie G/D et nuage de points force relative vs niveau d’escalade.

---

## 2. Organisation du projet (qui fait quoi ?)

```text
PRTrack/
├── index.html                   # Point d'entrée HTML (français, PWA, mobile)
├── vite.config.ts               # Config Vite + Tailwind + PWA (icônes, hors-ligne)
├── package.json                 # Dépendances et scripts (dev, build, test)
├── .env.example                 # Modèle des variables Supabase (optionnelles)
├── supabase/
│   └── schema.sql               # Script SQL à coller dans Supabase (si synchro cloud)
├── public/
│   ├── icon.svg                 # Logo vectoriel PRTrack
│   ├── pwa-192x192.png          # Icône PWA Android/Chrome
│   ├── pwa-512x512.png          # Icône PWA haute définition
│   └── apple-touch-icon.png     # Icône écran d'accueil iPhone
└── src/
    ├── main.tsx                 # Démarrage de React
    ├── App.tsx                  # Coquille principale (barre haute, 4 onglets, thème)
    ├── index.css                # Styles Tailwind v4 + mode sombre + safe-areas mobile
    ├── types/
    │   └── models.ts            # Définition de tous les types + SCHEMA_VERSION
    ├── domain/                  # Calculs purs (sans interface, testés automatiquement)
    │   ├── grades.ts            # Correspondance cotations Bloc/Voie <-> score numérique
    │   ├── format.ts            # Dates locales, virgule/point mobile, Ape Index, noms
    │   ├── metrics.ts           # % PDC, Epley 1RM (~), asymétrie G/D, meilleur du jour
    │   └── metrics.test.ts      # Tests unitaires de tous les calculs
    ├── db/                      # Persistance, seeds, sauvegardes & synchro
    │   ├── database.ts          # Schéma IndexedDB (Dexie) + migrations futures
    │   ├── seeds.ts             # 8 exercices pré-remplis + données d'exemple (demo-)
    │   ├── repository.ts        # Fonctions CRUD + copie silencieuse du poids profil
    │   ├── backup.ts            # Export/Import JSON versionné + Export CSV (Excel)
    │   ├── backup.test.ts       # Tests unitaires export/import et fusion sans perte
    │   └── sync.ts              # Synchronisation cloud Supabase (optionnelle)
    ├── hooks/                   # Hooks React réutilisables
    │   ├── usePRTrackData.ts    # Lecture réactive de la base locale
    │   ├── useLocalStorage.ts   # Mémorisation (dernier grimpeur, exo, thème, mode)
    │   └── useUndoToast.tsx     # Notifications avec bouton « Annuler » (Undo)
    ├── components/              # Composants d'interface génériques
    │   ├── TopBar.tsx           # Logo, bouton synchro cloud et mode clair/sombre
    │   ├── BottomNav.tsx        # Navigation mobile 4 onglets
    │   ├── UndoToast.tsx        # Barre flottante « Annuler » après suppression/remplacement
    │   └── ui/                  # Modal (bottom-sheet), SegmentedControl, EmptyState
    └── features/                # Les 4 écrans de l'application
        ├── quick-entry/         # Onglet 1 : Saisie rapide, protocole, doublons
        ├── stats/               # Onglet 2 : Classement, progression, comparaison, nuage
        ├── history/             # Onglet 3 : Historique filtrable, édition, suppression
        └── manage/              # Onglet 4 : Profils, catalogue d'exos, export/synchro
```

---

## 3. Règles métier importantes (protéger vos données)

- **Snapshot du poids corporel** : chaque nouvelle mesure copie silencieusement le poids actuel du profil dans `bodyweightSnapshotKg`. Si un grimpeur change de poids dans 6 mois, ses anciens ratios `% PDC` restent exacts.
- **Poids manquant non bloquant** : si aucun poids n’est renseigné, la saisie fonctionne normalement (les ratios `% PDC` sont simplement masqués).
- **1RM réelle vs estimée** : sur les exercices compatibles (ex. tractions lestées, développé couché), saisir `reps > 1` calcule une 1RM estimée (formule d’Epley) affichée avec `~`, exclue par défaut des classements officiels en 1RM réelle.
- **Archivage au lieu de suppression** : archiver un profil ou un exercice le retire de la saisie sans jamais casser l’historique ni les statistiques.
- **Évolution sans perte** :
  - `src/types/models.ts` contient `SCHEMA_VERSION`.
  - Pour ajouter un champ plus tard, on ajoute `this.version(2).stores(...).upgrade(...)` dans `src/db/database.ts` et un cas de migration dans `migrateBackupEnvelope()` (`src/db/backup.ts`). Les anciennes données et anciennes sauvegardes JSON restent 100 % compatibles.

---

## 4. Tester en local

Prérequis : **Node.js** (v18+ recommandé).

```bash
# 1. Installer les dépendances (une seule fois)
npm install

# 2. Lancer l'application en local (accessible dans le navigateur)
npm run dev

# 3. Lancer les tests unitaires des calculs et sauvegardes
npm run test

# 4. Vérifier les types TypeScript et générer la version de production
npm run build
```

---

## 5. Déploiement gratuit (GitHub → Vercel ou Cloudflare Pages)

Le site généré est **100 % statique** (HTML/CSS/JS) : il s’héberge gratuitement à vie sur **Vercel** ou **Cloudflare Pages**.

1. Crée un compte gratuit sur [GitHub](https://github.com) et crée un nouveau dépôt privé ou public nommé `PRTrack`.
2. Depuis ce dossier, envoie le code sur GitHub :
   ```bash
   git init
   git add .
   git commit -m "Version 1 PRTrack"
   git branch -M main
   git remote add origin https://github.com/TON-PSEUDO/PRTrack.git
   git push -u origin main
   ```
3. Crée un compte gratuit sur [Vercel](https://vercel.com) (ou [Cloudflare Pages](https://pages.cloudflare.com)) avec ton compte GitHub.
4. Clique sur **Add New Project** → sélectionne `PRTrack`.
   - Framework détecté automatiquement : **Vite**
   - Build command : `npm run build`
   - Output directory : `dist`
5. Clique sur **Deploy** : tu obtiens en ~30 secondes une URL HTTPS gratuite (ex. `https://prtrack-xxx.vercel.app`).
6. À chaque future modification envoyée sur GitHub (`git push`), le site en ligne se met à jour **tout seul**.

### (Optionnel) Synchroniser téléphone & PC via Supabase

1. Crée un projet gratuit sur [Supabase](https://supabase.com).
2. Ouvre **SQL Editor** → **New query** → colle le contenu de `supabase/schema.sql` → clique sur **Run**.
3. Récupère l’**URL du projet** et la clé publique **anon** dans **Project Settings > API**.
4. Dans PRTrack, va dans **Gérer > Données > Synchronisation Cloud**, colle ces deux valeurs et clique sur **Tester et activer la synchro** (ou ajoute-les comme variables d’environnement `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans Vercel).

### Installer sur téléphone (PWA)

- **iPhone (Safari)** : ouvre l’URL → bouton **Partager** → **Sur l’écran d’accueil**.
- **Android (Chrome)** : ouvre l’URL → menu `⋮` → **Installer l’application** (ou **Ajouter à l’écran d’accueil**).

---

## 6. Faire évoluer PRTrack plus tard

1. **Avant une grosse évolution**, fais un **Export JSON** dans `Gérer > Données` (par sécurité).
2. Décris ce que tu veux ajouter (ex. « ajoute un exercice chronométré », « ajoute un filtre par âge dans le classement »).
3. Après modification du code : teste en local avec `npm run dev` et `npm run test`.
4. Publie avec :
   ```bash
   git add .
   git commit -m "Ajout de ..."
   git push
   ```
   Vercel / Cloudflare Pages redéploie automatiquement sans perte de données.
