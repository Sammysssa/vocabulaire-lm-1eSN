# Notifications de rappel

À lire avant de toucher à `tools/campagnes.json`, `tools/send-reminders.mjs` ou `.github/workflows/rappels.yml`.

## En bref

- `tools/campagnes.json` :
  - `campagnes` : messages datés, prioritaires ;
  - `hebdo` : un message par jour de la semaine, aujourd'hui la feuille blanche le mardi et les devoirs le samedi ;
  - options d'un message : `heure` (envoi à partir de cette heure au lieu de celle de l'élève ; 9 pour le samedi), `titre`, `siDevoirs` (seulement si `devoirs.json` a une liste encore à faire) ;
  - `sauf` : dates à sauter, par exemple les vacances.
- Les élèves choisissent leur heure dans l'app ; un seul message par élève et par jour. Seuls quelques élèves ont activé les notifications.
- Pour tester : onglet Actions du dépôt > « Rappels de révision » > Run workflow, en cochant « test ».

## En détail

Chaque élève connecté peut activer, dans les réglages, un rappel quotidien à l'heure de son choix. Il ne le reçoit que s'il a des cartes à réviser. Sur iPhone, l'app doit être installée sur l'écran d'accueil (iOS 16.4 ou plus récent).

- Le téléphone s'inscrit auprès de Firebase Cloud Messaging ; son jeton est rangé dans `users/<uid>.notif`.
- La tâche `.github/workflows/rappels.yml` lance `tools/send-reminders.mjs`. Elle est réveillée toutes les 15 minutes par cron-job.org (job « Rappels de révision – Vocabulaire arabe 1eSN », appel POST à `https://api.github.com/repos/Sammysssa/vocabulaire-lm-1eSN/actions/workflows/rappels.yml/dispatches` avec `{"ref":"main"}`, clé GitHub à grain fin « poste-de-kenza cron-job.org », permission Actions en lecture et écriture). La planification GitHub (4 fois par heure) reste en secours, mais GitHub saute la plupart des passages. Le script lit la progression de chaque élève inscrit, compte les cartes à réviser et envoie la notification.
- Le script a besoin du secret GitHub `FIREBASE_SERVICE_ACCOUNT` : le contenu du fichier JSON obtenu dans la console Firebase (Paramètres du projet, Comptes de service, « Générer une nouvelle clé privée »). Ne mets jamais ce fichier dans le dépôt.
- Pour tester : onglet Actions du dépôt, « Rappels de révision », « Run workflow », en cochant la case de test.
- GitHub suspend les tâches planifiées d'un dépôt resté sans modification pendant 60 jours. L'ajout hebdomadaire du vocabulaire suffit à les garder actives.
- Messages spéciaux (par exemple une semaine de consolidation sans nouveau contenu) : ajoute dans `tools/campagnes.json` une campagne avec son titre et un message par jour (date à Paris, au format `AAAA-MM-JJ`). Ces jours-là, le message remplace le rappel habituel : il part à l'heure choisie par chaque élève, même sans carte à réviser, une seule fois par jour. Le champ `lien` ouvre l'app au bon endroit quand on touche la notification : `#reviser`, `#semaine-2`, `#examen`, `#grammaire` (toutes les leçons) ou `#grammaire-phrase` (une leçon, par son identifiant), `#traduction`, `#feuille-blanche` ou `#pratique`.
- Messages de chaque semaine : la liste `hebdo` de `tools/campagnes.json` donne un message par jour de la semaine (`lundi`, `mardi`…). Aujourd'hui, chaque mardi, le lendemain du cours, la notification propose la feuille blanche, et chaque samedi elle rappelle les devoirs. Les dates listées dans `sauf` (vacances, cours annulé) sont sautées. Un message daté de `campagnes` passe avant.
- Options d'un message (daté ou hebdo) : `heure` fixe l'heure d'envoi (par exemple `9` : à partir de 9 h, heure de l'élève) au lieu de l'heure choisie par l'élève ; `titre` remplace le titre ; `siDevoirs: true` n'envoie le message que si `devoirs.json` contient une liste encore à faire (date `pour` pas encore passée). Le rappel du samedi utilise les trois : 9 h, « Devoirs pour lundi », et rien si la liste n'a pas été mise à jour.
