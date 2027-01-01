# Architecture : fichiers, versions, hors connexion

À lire avant de toucher à `app.js`, `sw.js`, `index.html` ou à la publication. JavaScript sans framework : pas de compilation, les fichiers du dépôt sont ceux du site.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `style.css`, `app.js` | L'app (JavaScript sans framework, tout dans une IIFE). `APP_VERSION` en haut de `app.js`. |
| `sw.js` | Service worker (hors ligne). `VERSION` à augmenter à chaque publication ; `SHELL_FILES` liste les fichiers à garder en cache. |
| `cloud.js`, `firebase-config.js` | Comptes (Firebase Auth), sauvegarde de la progression (Firestore), notifications (FCM). |
| `words.json` | Vocabulaire de la classe. |
| `lexique.json` | Sens des mots qu'on touche et qui ne sont pas au programme. Voir `docs/contenu/formats.md`. |
| `grammar.json` | Leçons, questions sur les règles, phrases à traduire, audio du conjugueur. |
| `devoirs.json` | Liste des devoirs de la semaine (page Réviser). |
| `lecture.json`, `lecture/<id>.bin` | Textes du livre chiffrés avec le code de classe (`tools/lecture.mjs`). Seuls les titres sont lisibles. |
| `lecture/plus.bin` | Contenus en préparation, chiffrés avec un autre code (`tools/avance.mjs`, voir plus bas). |
| `coran.json`, `tools/coran.mjs` | Passages du Coran au programme (texte exact du mushaf). **Jamais de verset tapé ou corrigé à la main** : toujours l'outil. |
| `assets.json` | Empreintes des sons, polices, photos, icônes et textes (`node tools/empreintes.mjs` avant chaque publication). |
| `audio/` | Prononciations (`<id>.mp4`). |
| `tools/generate_audio.py` | Voix de synthèse arabe pour les mots de `words.json`. |
| `tools/best_of.py` | Plusieurs prises par texte, Whisper garde la plus claire (leçons, phrases, conjugaisons). |
| `tools/send-reminders.mjs`, `tools/campagnes.json`, `.github/workflows/rappels.yml` | Notifications de rappel (GitHub Actions réveillé toutes les 15 min par cron-job.org ; la planification GitHub seule ne passait que ~3 fois par jour). |
| `tools/tests/check.mjs` | Vérification automatique avant publication. |
| `ecoute/`, `tools/tests/ecoute.mjs` | L'écoute de la lecture à voix haute (« Réciter ») et son test. Modèle Tilawa (MIT), sur le téléphone. Licences dans `ecoute/LICENCES.txt`. Voir `docs/pratique/reciter.md`. |
| `tools/tests/sync.mjs` | Test de la synchronisation des séances (fausse base Firestore, deux appareils, lectures comptées). À lancer après toute modification de `cloud.js` ou de `Cloud` dans `app.js`. |
| `photos/` | Grandes photos de fond (webp), voir `ecrans.md`. |
| `fonts/`, `icons/`, `manifest.webmanifest` | Polices hébergées avec l'app, icône et informations d'installation. |
| `tools/silma/`, `tools/podcast/` | Voix arabe SILMA (voir `docs/audio/voix.md`) et podcasts de révision (voir `docs/audio/podcast.md`). |
| `tools/tests/erreurs.mjs` | Test du retour des erreurs de grammaire. |
| `tools/tests/mots.mjs` | Test des mots à toucher, de l'écoute du hadith et de la liste personnelle. À lancer après toute modification de ces écrans. |
| `tools/tests/avance.mjs` | Test des contenus en préparation : rien sans la clé, et rien de mêlé au reste. À lancer avec `mots.mjs`. |

## Nom et icône

Nom affiché : **Révisions La Madrassa** (« Révisions LM » sous l'icône, مُرَاجَعَة dans l'en-tête), depuis le 15 décembre 2026. L'adresse et le dépôt gardent `vocabulaire-lm-1eSN`. Icône (choisie par Sammy le 15 décembre) : livre ouvert blanc avec marque-page rouge et « LM », sur fond bleu `#1F3E94` ; version maskable réduite dans le cercle central ; `icons/badge-96.png` = livre blanc sur fond transparent pour la barre de notification Android.

## Se repérer dans `app.js`

Une seule fonction englobante (IIFE), découpée par des titres en commentaire : `grep -n "^/\* --" app.js` donne le plan. Objets par écran : `LEC` (textes du livre), `COR` (Coran), `REC` (Réciter), `Cloud` (comptes et synchronisation).

## Publier sans rien casser

Chaque modification envoyée sur la branche `main` est republiée automatiquement en une à deux minutes. Les élèves reçoivent la nouvelle version à la prochaine ouverture, et leur progression est conservée.

Pour ne rien casser :

- **Garde la même adresse** (même compte GitHub). La progression est liée à l'adresse du site : changer de pseudo GitHub ou d'hébergeur la ferait repartir de zéro.
- **Ne renomme pas les clés de stockage** définies en haut de `app.js` (`vocab-arabe-…`).
- **À chaque publication** : augmente `APP_VERSION` (`app.js`) et `VERSION` (`sw.js`), puis lance `node tools/empreintes.mjs`, qui réécrit `assets.json` (l'empreinte de chaque son, police et icône). Sans nouvelle `VERSION`, les élèves gardent l'ancienne app ; sans nouvelles empreintes, un son corrigé n'est pas repris.

Avec Claude Code, il suffit d'ouvrir le dépôt et de décrire la modification voulue : Claude modifie les fichiers, tu testes, puis tu pousses. `CLAUDE.md` lui donne les règles et le plan de `docs/`.

Avant de publier, lance la vérification automatique : `node tools/tests/check.mjs` (la première fois : `npm install --no-save playwright` puis `npx playwright install chromium`). Elle contrôle les fichiers audio, les erreurs JavaScript sur chaque écran et chacun des exercices générés.

Pour les phrases et les formes conjuguées, `tools/best_of.py` fait plusieurs prises de prononciation et garde la plus claire grâce à la reconnaissance vocale (mode d'emploi en tête du script).

## Sans connexion

L'app s'ouvre toujours depuis le téléphone, sans attendre le réseau. Une nouvelle version se télécharge en arrière-plan : un bandeau « Nouvelle version prête » propose de l'appliquer, et elle s'applique seule quand on revient dans l'app en dehors d'une séance. Les sons, polices, photos et icônes restent dans un cache permanent (`vocab-files-1`) : seuls ceux dont l'empreinte a changé sont retéléchargés.

L'app marche sans réseau (avion, métro). Le service worker garde l'app, le vocabulaire et les leçons ; au démarrage, l'app télécharge aussi en arrière-plan tous les fichiers audio (mots, leçons, conjugueur, phrases) et les polices. Dans Réglages, le bloc « Sans connexion » indique si tout est prêt et propose « Tout télécharger maintenant ». Hors connexion, un badge le signale en haut de l'écran.

La progression est toujours enregistrée d'abord sur l'appareil. Pour un élève connecté, Firestore garde les envois en attente (cache persistant) et les transmet au retour du réseau, même si l'app a été fermée entre-temps ; au démarrage suivant, l'app fusionne de toute façon l'appareil et le compte (la révision la plus récente l'emporte). Un message confirme la synchronisation quand la connexion revient.

Ne marchent qu'avec internet : l'alphabet et la dictée (sites externes), le classement et « Demander une explication ».

### Côté code

- **ouverture depuis le cache** : `sw.js` sert toute une version d'un bloc ; nouvelle version = bandeau « Nouvelle version prête » ou application au retour dans l'app ;

## Liens directs

Dans l'app : `#reviser`, `#semaine-N`, `#examen`, `#grammaire`, `#grammaire-<leçon>` (par exemple `#grammaire-waqf`), `#conjugaison`, `#conjugaison-<id du verbe>`, `#pratique`, `#traduction`, `#feuille-blanche`, `#chrono`, `#ressources`, `#alphabet`, `#dictee`.

Ajoutés ensuite : `#lecture`, `#lecture-<id>`, `#reciter-<id>` (texte du livre ou passage du Coran), `#coran`, `#coran-<id>`, `#classe-<code>` (invitation aux textes du livre).

## Contenus en préparation

`lecture/plus.bin` réunit des contenus pas encore donnés à la classe (mots, lexique, sourates, texte, leçon et ses questions, sons), chiffrés avec un code de 24 signes qui n'est **pas** le code de classe. Le dépôt étant public, ne jamais écrire ailleurs (commit, doc, journal) ni ce code ni ce que le lot contient. Dans `app.js` : objet `AV`, fonctions `av…`.

- Ouvert par le lien `#avance-<code>`, ou le code collé dans la recherche de « Mots », sur un compte connecté. La clé est rangée dans ce compte (`profile.avance`) et le suit ; déconnexion ou autre compte : tout disparaît de l'appareil. Sans la clé, rien ne s'affiche et le fichier n'est pas téléchargé.
- À part du reste : `state.avance` n'est jamais dans `state.words`, les leçons du lot ne sont pas dans `grammarLessons()` (les chercher avec `lessonById`), les bonnes réponses ne donnent pas de points.
- Passer un contenu à la classe : le publier normalement **avec le même identifiant**. Il remplace celui du lot et la progression suit. Retirer ensuite l'élément du lot.
- Fabriquer le lot : mode d'emploi en tête de `tools/avance.mjs`, puis `node tools/empreintes.mjs`.
