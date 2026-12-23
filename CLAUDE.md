# Révisions La Madrassa (ex-« Vocabulaire arabe 1eSN ») : consignes pour Claude

Ce fichier est lu automatiquement par Claude Code. Il résume ce qu'il faut savoir pour continuer le projet. Le fonctionnement détaillé des fichiers de données est dans `README.md`.

## Le projet

- Application web installable (PWA) de révision pour la classe d'arabe **1eSN 2026-2027 de La Madrassa**. Sammy, élève de la classe, la construit avec Claude depuis septembre 2026 pour lui et ses camarades.
- En ligne : https://sammysssa.github.io/vocabulaire-lm-1eSN/ (GitHub Pages, branche `main`, racine du dépôt). Publier = pousser sur `main` ; le déploiement prend 1 à 2 minutes.
- Le professeur est appelé « le Moualim ». Le cours a lieu le **lundi soir** : une « semaine » de l'app va du lundi 19 h au lundi 19 h (heure de Paris).

## Ce que Sammy attend à chaque échange

Chaque semaine, il envoie le contenu du cours : photos du cahier ou du livre, diapositives du professeur, règles en texte, devoirs, parfois le résumé d'un camarade.

1. **Expliquer et valider** les règles, en français, simplement, avec des exemples arabes vocalisés.
2. **Corriger ce qui est faux** (dans ses notes, le résumé d'un camarade ou une traduction) et le dire clairement dans la réponse, avec la bonne version. Ne jamais intégrer une erreur telle quelle.
3. **Intégrer** dans l'app (vocabulaire, leçons, exercices, audio, devoirs) et **publier**.
4. **Proposer** des améliorations quand c'est utile ; il aime qu'on lui donne un avis franc.

Toujours répondre **en français**. Pour une tâche dans le navigateur, si une action plante, réessayer ou recharger la page et continuer plutôt que s'arrêter.

## Interdits

- Ne pas réintroduire d'écoute de toute la collection `sessions` à chaque ouverture : c'est ce qui a épuisé le quota gratuit de lectures Firestore (voir README, « Historique des séances »).
- Ne **jamais** mettre la clé du compte de service Firebase dans le dépôt : elle vit uniquement dans le secret GitHub `FIREBASE_SERVICE_ACCOUNT`. `firebase-config.js` contient la configuration web publique, c'est normal.
- Ne **jamais** mettre dans le dépôt (ni ici, ni dans un commit) le **code de classe**, ni un texte du livre en clair : dépôt et site sont publics. Le demander à Sammy quand il faut ajouter ou corriger un texte.
- Ne pas créer de compte ni taper de mot de passe à la place de Sammy.
- Ne pas supprimer ou réécrire l'historique Firestore des élèves.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `style.css`, `app.js` | L'app (JavaScript sans framework, tout dans une IIFE). `APP_VERSION` en haut de `app.js`. |
| `sw.js` | Service worker (hors ligne). `VERSION` à augmenter à chaque publication ; `SHELL_FILES` liste les fichiers à garder en cache. |
| `cloud.js`, `firebase-config.js` | Comptes (Firebase Auth), sauvegarde de la progression (Firestore), notifications (FCM). |
| `words.json` | Vocabulaire. |
| `grammar.json` | Leçons, questions sur les règles, phrases à traduire, audio du conjugueur. |
| `devoirs.json` | Liste des devoirs de la semaine (page Réviser). |
| `lecture.json`, `lecture/<id>.bin` | Textes du livre chiffrés avec le code de classe (`tools/lecture.mjs`). Seuls les titres sont lisibles. |
| `coran.json`, `tools/coran.mjs` | Passages du Coran au programme (texte exact du mushaf). **Jamais de verset tapé ou corrigé à la main** : toujours l'outil. |
| `assets.json` | Empreintes des sons, polices, icônes et textes (`node tools/empreintes.mjs` avant chaque publication). |
| `audio/` | Prononciations (`<id>.mp4`). |
| `tools/generate_audio.py` | Voix de synthèse arabe pour les mots de `words.json`. |
| `tools/best_of.py` | Plusieurs prises par texte, Whisper garde la plus claire (leçons, phrases, conjugaisons). |
| `tools/send-reminders.mjs`, `tools/campagnes.json`, `.github/workflows/rappels.yml` | Notifications de rappel (GitHub Actions réveillé toutes les 15 min par cron-job.org ; la planification GitHub seule ne passait que ~3 fois par jour). |
| `tools/tests/check.mjs` | Vérification automatique avant publication. |
| `ecoute/`, `tools/tests/ecoute.mjs` | L'écoute de la lecture à voix haute (« Réciter ») et son test. Modèle Tilawa (MIT), sur le téléphone. Voir README, « Réciter ». |
| `tools/tests/sync.mjs` | Test de la synchronisation des séances (fausse base Firestore, deux appareils, lectures comptées). À lancer après toute modification de `cloud.js` ou de `Cloud` dans `app.js`. |
| `vocabulaire-arabe/` | **Ancienne copie de l'app** (20 octobre), ajoutée par erreur lors d'un envoi. Elle est publiée sur le site mais n'est pas utilisée. Demander à Sammy avant de la supprimer. |

## L'app aujourd'hui (version 1.22.0)

Nom affiché : **Révisions La Madrassa** (« Révisions LM » sous l'icône, مُرَاجَعَة dans l'en-tête), depuis le 15 décembre 2026. L'adresse et le dépôt gardent `vocabulaire-lm-1eSN`. Icône (choisie par Sammy le 15 décembre) : livre ouvert blanc avec marque-page rouge et « LM », sur fond bleu `#1F3E94` ; version maskable réduite dans le cercle central ; `icons/badge-96.png` = livre blanc sur fond transparent pour la barre de notification Android.

Onglets : **Réviser** (révision espacée, examen, devoirs, sélecteur Vocabulaire / Grammaire / Conjugaison / Coran / Tarbiya), **Vocabulaire** (liste par semaine, fiches), **Leçons** (anciennement Grammaire ; quatre parties : Grammaire, Conjugaison avec le conjugueur, Coran, Tarbiya ; exercices en mode Entraînement ou Examen chronométré), **Pratique** (traduction sur feuille, feuille blanche, lecture chronométrée, alphabet, dictée, ressources), **Progrès** (statistiques, maîtrise des mots et de chaque leçon, travail sur feuille, classement).

Depuis la 1.19 et la 1.20 (23 décembre, validées par Sammy : « Mets en place ces modifications et mets aussi en place les suggestions ») :
- **accueil** : la révision du jour en premier (`todayQueue()`), 10 mots nouveaux par jour réglables, devoirs repliés, tuiles `.go-tiles` (ne pas réutiliser `.tiles` / `.tile`, qui sont les tuiles d'exercice : la 1.19.0 les avait cassées) ;
- **ouverture depuis le cache** : `sw.js` sert toute une version d'un bloc ; nouvelle version = bandeau « Nouvelle version prête » ou application au retour dans l'app ;
- **erreurs de grammaire qui reviennent** : `gramNote`, `gramDue`, `startGrammarReview` ; clés `g:<leçon>:<question>` dans la progression, case `g` ; J+1, puis 3 et 7 jours, puis acquise. Séance de leçon `revue`. Le rappel du jour (`tools/send-reminders.mjs`) les compte et respecte le nombre de mots nouveaux (`notif.newPerDay`) ;
- **premier accueil** (`renderWelcome`) : installer, compte, dix cartes ;
- **Progrès** : série, niveau des mots, « À revoir », classement ; le reste dans « Voir le détail » (`#moreStats`) ;
- **textes du livre** (Pratique, `renderLecture`, objet `LEC`) : Écouter, Comprendre, Chrono ; chiffrés, ouverts à un élève **connecté** (demande de Sammy, `lecSigned`) avec le code de classe ou le lien `#classe-<code>` ; la clé suit le compte (`profile.classe`). Premier texte : `a3-t1` ;
- **Coran au programme** (1.21, demande de Sammy du 23 décembre : tout avoir dans l'app plutôt que d'aller sur Muqri, avec Al-Husary et Al-Husary mu’allim seulement, sur les sourates des devoirs) : `renderCoran`, objet `COR`, liens `#coran-<id>`. Récitations lues sur everyayah.com verset par verset et gardées sur le téléphone (`coran-audio-1`). Muqri reste dans Ressources pour les autres sourates.

- **Réciter** (1.22, demande de Sammy du 23 décembre, « un peu comme Tarteel ») : onglet des textes du livre, `renderReciter`, objet `REC`, liens `#reciter-<id>`. Suivi mot à mot par un modèle de 40 Mo téléchargé à la demande, sans envoyer la voix. Très fiable pour la place et les mots sautés, partiel pour les voyelles, faible pour les lettres proches : ne jamais promettre davantage dans l'app. Attention aux noms de classes CSS courts : `.rp` est la fenêtre de signalement. Suite possible, proposée à Sammy : la même chose sur les passages du Coran (la référence `ref-v3.json` de Tilawa donne les sons du mushaf).

Autres éléments :
- **cartes à deux formes** (demande de Sammy, 18 décembre) : un nom avec `plural` montre singulier et pluriel, un verbe avec `pres` passé et présent, côte à côte et en gros ; la forme à trouver est cachée sous un « ? » (la seconde en arabe → français, les deux en français → arabe). Chaque case porte sa traduction exacte (demande du 19 décembre) : `frPast` / `frPres` pour les verbes du tableau 1 (sinon `pc.3m` / `pr.3m`), `frPlural` pour les noms ; le haut de la carte montre le sens général sans parenthèse (« être »). Même affichage sur la fiche du mot ; en petit dans la liste et la feuille blanche ;
- comptes et synchronisation ; fonctionnement complet sans connexion (Réglages > « Sans connexion », tous les audios pré-téléchargés, envois en attente gardés par Firestore) ;
- notifications à l'heure choisie par chaque élève, et le samedi à 9 h un rappel des devoirs ;
- signalement d'erreurs (enregistré dans Firestore `reports`, les comptes de la collection `admins` sont prévenus par notification et les voient dans Réglages) ;
- bouton « Demander une explication » qui prépare une question pour Claude ou ChatGPT ;
- badges « Nouveau » sur ce qui a un champ `added` de la semaine en cours ;
- lecture chronométrée (Pratique) : objectif 30 s, 1 min, 2 min ou sans ; enregistrement de sa voix pour se réécouter (reste sur le téléphone, effacé en quittant la page) ; temps gardés sur l'appareil (`vocab-arabe-chrono`) ;
- page Ressources (Pratique) : liens d'écoute du Coran (Muqri, YouTube page par page, Quran.com), dictionnaires en ligne, contrôle de vocabulaire, appli Madrassah de Mehdi Kermad, mode d'emploi du dictionnaire Abdel-Nour rédigé par nous. Les liens sont dans `RESOURCES` (app.js) ;
- annonce « Nouveau » affichée une fois : `ANNOUNCE` dans app.js (changer son `id` pour la suivante) ;
- liens directs : `#reviser`, `#semaine-N`, `#examen`, `#grammaire`, `#grammaire-<leçon>` (par exemple `#grammaire-waqf`), `#conjugaison`, `#conjugaison-<id du verbe>`, `#pratique`, `#traduction`, `#feuille-blanche`, `#chrono`, `#ressources`, `#alphabet`, `#dictee`.

Programme vu jusqu'à la semaine 10 (le cours du 9 novembre a été annulé ; ceux du 16 novembre au 7 décembre n'ont porté que sur la lecture, l'écriture et la dictée) :
- 22 mots ;
- les lettres du livre : ن، ه، ث، ق (pages 38 à 44), ش (page 46), ف (page 50) et ز (page 52 a priori ; semaine 7), ط et ع (pages 54 et 56, leçons 23 et 24 ; semaine 8, avec les dictées du site https://dictee-elatarbiyah.fr/), غ et ذ (semaine 9), ص، ض et ظ (semaine 10 ; pages non précisées pour ces deux semaines), et la leçon 20 sur les lettres solaires et lunaires (page 48). **Pas de fiche dans l'app** pour les lettres ni pour la leçon 20 : Sammy préfère, tout est dans le cahier ; elles figurent seulement dans les devoirs ;
- le nom (tanwîn, ال, prépositions) ;
- les pronoms possessifs et les pronoms attachés ;
- le passé (singulier, duel, pluriel), avec les deux premières lignes du tableau à connaître par cœur ;
- la phrase verbale (verbe, sujet, complément ; deux soukoun) ;
- le présent, première colonne.

- **Coran** (semaine 11) : leçon `waqf`, « Les signes d'arrêt et de liaison » (م، قلى، ج، صلى، لا, le petit س, les points ∴ ∴, ۩ et ۞), 14 questions. Bloc de leçon `signs` : `mark`, `tone` (`stop` rouge, `wait` orange, `go` vert, `pause` bleu, `info` gris), `name`, `ar`, `fr`.

**Vacances de Noël 2026** : pas de cours le 21 et le 28 décembre, reprise le lundi 4 janvier 2027. `NO_CLASS_MONDAYS` (app.js) liste les lundis sans cours : la semaine de l'app ne repart pas ces jours-là, donc le classement et les badges « Nouveau » courent du 14 décembre au 4 janvier 19 h (demande de Sammy du 20 décembre). À compléter à chaque vacances, en même temps que `sauf` dans `tools/campagnes.json`. La classe passe en **2e année** : Coran (Al-Fâtiha, An-Nâs, An-Naba), Atalamou 3 (livre orange, textes de lecture), Tarbiya (livre vert).

**2e année, semaine 11 (pour le 4 janvier)** :
- vocabulaire : le tableau 1 (جَدْوَلٌ ١) d'Atalamou 3, page 8 : 28 mots, dont 27 nouveaux (`s11-…` ; أَكَلَ / يَأْكُلُ était déjà `s4-akala`). Les verbes irréguliers ont leur passé dans `ar` et leur présent dans `pres` (كَانَ et يَكُونُ, مَاتَ et يَمُوتُ, أَحَبَّ et يُحِبُّ, عَلَّمَ et يُعَلِّمُ, دَارَ et يَدُورُ, تَزَوَّجَ et يَتَزَوَّجُ). Ils n'ont pas de `pc` : ce sont des cartes de vocabulaire, sans exercice de conjugaison (`grammarVerbs()` ne garde que les verbes qui ont `pc`). Pluriels dans `plural` ;
- Tarbiya, leçon 1 (`arkan`) : le hadith des piliers de l'islam, en gras dans le livre, à savoir par cœur et à écrire sans faute. Bloc `arlines` (lignes numérotées : `ar`, `fr`, et `source` pour le bloc), pièges d'orthographe, 16 questions, `retenir` pour la feuille blanche ;
- Atalamou 3, texte 1 (أَدَبُ الْأَكْلِ وَالشُّرْبِ, 1re partie) : lecture fluide en moins d'une minute. Le devoir ouvre `#lecture-a3-t1`. Le texte n'est dans le dépôt que chiffré (voir « Interdits ») ; la page Lecture chronométrée reste pour les autres lectures, avec ses conseils (`READ_TIPS`).

## Ajouter une semaine : la marche à suivre

1. **Lire** les photos. Transcrire chaque mot **avec toutes les voyelles**, vérifier la racine et le sens, et repérer les erreurs.
2. **`words.json`** (un mot = une forme dans `ar` ; le pluriel va dans `plural`, le présent dans `pres`, car la carte de révision les demande à part) : identifiant `sN-mot` (par exemple `s5-nahr`), `week`, `ar`, `fr` (« un/une … » pour les noms), `frPlural` (« des … ») pour un nom qui a un pluriel, `frPast` et `frPres` pour un verbe sans `pc`, `root`, `type`, `note` si utile, `plural` (pluriel, affiché sur la fiche), `noPoss: true` pour un nom à ne pas mettre au possessif dans les exercices (« ma mort », « ma fois »), et `added` à la date de publication (par exemple `"2026-11-04T08:00:00+01:00"`). Les noms en « un/une … » sans `noPoss` servent aux exercices de possessifs et de prépositions. Pour un verbe, ajouter aussi :
   - `pc` : passé composé par personne ;
   - `pres` : la forme « il » au présent, avec la voyelle de la 3e lettre donnée par le professeur ;
   - `pr` : traductions pour `3m 3f 2m 2f 1 1p` ;
   - `trans` : vrai s'il prend un complément.
3. **Les compléments** : ajouter dans `grammar.json` → `traduction.objets` les compléments qui ont du sens avec le verbe, et dans `traduction.sujets` les noms qui peuvent faire l'action. Ils servent aux phrases générées.
4. **`grammar.json`** :
   - leçons : blocs `h`, `text`, `note`, `rows`, `conj`, `svo`… Mettre `"section": "conjugaison"` pour une leçon de conjugaison et `added` sur les nouveaux titres ;
   - liste `retenir` avec le numéro de `week` (elle sert aussi à la feuille blanche) ;
   - `rules` : questions sur les règles (`lesson`, `q`, `a`, `wrong`, `why`, `ar`, `num` pour le passé).
5. **`devoirs.json`** : nouvel `id`, date `pour` (le lundi suivant, 19 h) et `items`. **Pour chaque passage du Coran donné en devoir** : l'ajouter avec `tools/coran.mjs`, puis mettre le lien `#coran-<id>` (il apparaît alors dans « À préparer »).
6. **Audio** (voir plus bas). Chaque chemin `audio/...` cité dans les JSON doit exister.
7. **Version** : augmenter `APP_VERSION` (`app.js`) et `VERSION` (`sw.js`) ; ajouter tout nouveau fichier à `SHELL_FILES` ; lancer `node tools/empreintes.mjs` (réécrit `assets.json`, sinon un son corrigé n'est pas repris par les téléphones).
8. **Vérifier** :
   - `node tools/tests/check.mjs` doit afficher « Tout est bon. » (et `erreurs.mjs` si on touche aux exercices, `ecoute.mjs` si on touche à `ecoute/`) ;
   - regarder les nouveaux écrans à 360-390 px de large, en thème clair et sombre (captures Playwright) ;
   - contrôler l'affichage de l'arabe dans le texte français.
9. **README** à jour si le fonctionnement change.
10. **Publier** : commit en français, push sur `main`, puis contrôler le site en ligne.
11. **Répondre à Sammy** :
    - les règles expliquées ;
    - les corrections ;
    - ce qui a changé dans l'app ;
    - les questions éventuelles, peu nombreuses.

## Choix pédagogiques déjà faits (à garder cohérents)

- **Lettres rouges = sujets**, comme dans le livre : rien en rouge pour فَعَلَ et فَعَلَتْ (le تْ marque seulement le féminin), seulement le ا de فَعَلَتَا, seulement le و de فَعَلُوا (le alif est affiché sans couleur). Au présent, le préfixe est en rouge, ainsi que ـِينَ.
- **Personnes** dans le code (`PERS`) : `3m 3f 2m 2f 1`, duel `3md 3fd 2d`, pluriel `3mp 3fp 2mp 2fp 1p`. Le duel se traduit comme le pluriel. Les libellés précisent « (deux) » et « (trois ou plus) ».
- **Phrases à traduire**, dans le style du professeur :
  - « Vous (masculin) », « Tu (féminin) », « Ils (deux) » ;
  - « Ils » ou « Elles » sans précision = trois ou plus.
- **Présent** :
  - préfixe avec fatha, soukoun sur la 2e lettre, voyelle de la 3e lettre propre au verbe, damma finale ;
  - damma sur le préfixe pour un verbe de 4 lettres ;
  - tu (fille) : تَفْعَلِينَ ;
  - أَنَا + أْ → آ (آكُلُ) ;
  - تَـ sert pour « elle » et « tu (garçon) ».
- **Deux soukoun de suite** interdits : تْ devient تِ devant ال, et ـتُمْ devient ـتُمُ.
- **ه = lettre de l'absent** (هُوَ، هِيَ، هُمَا، هُمْ، هُنَّ).
- **Complément indéfini** : tanwîn ـً (avec un alif, sauf après ة). Un résumé d'élève disait « damma » : c'est faux.
- **Article ال** : soukoun sur le ل devant une lettre lunaire (الْقَلَمُ, écrit ainsi partout dans l'app via `withAl`) ; devant une lettre solaire, rien sur le ل et chadda sur la lettre (الشَّمْسُ).
- **Lettres** : « tha » = ث (thâ). Confirmé : ط n'arrive qu'en semaine 8 (leçon 23).

## Pièges d'affichage de l'arabe

- Dans un texte français, toujours passer par `arWrap()` (isole chaque passage arabe dans un `<bdi>`). Si on utilise `esc()` seul, une racine comme « ك ت ب » s'affiche à l'envers.
- Éviter la virgule latine ou « : » entre deux passages arabes dans une même phrase (l'ordre peut s'inverser) : écrire « et » ou « mais », ou reformuler.
- Les couleurs à l'intérieur d'un mot utilisent des liaisons invisibles (`splitHtml`, `JOINS_NEXT`) : passer par ces fonctions plutôt que des `<span>` nus.
- La ligature **لا** ne doit jamais être coupée entre deux `<span>` (sinon lam et alif s'affichent séparés) : `splitHtml` s'en charge (`keepLamAlif`), le ل prend alors la couleur de l'alif.
- Les intitulés français longs des tableaux (interlocuteur(s)) portent un trait d'union conditionnel (U+00AD) pour couper proprement sur téléphone.

## L'audio

- **Voix principale depuis le 19 décembre 2026 : SILMA TTS** (validée par Sammy), scripts dans `tools/silma/` :
  - `python tools/silma/gen.py <prises> <éléments.json> --takes 2` : éléments `[{"id", "say", "person"?, "check"?}]`, une prise ≈ 17 à 25 s sur 2 cœurs ; `--k0 2 --seed0 1010` pour des prises de plus avec d'autres graines (une graine donnée redonne la même prise) ;
  - `python tools/silma/pick.py <prises> <éléments.json> <sortie>` (avec `PYTHONPATH=tools`) : Whisper note chaque prise comme `best_of.py`, saute les prises muettes, pénalise une fin coupée, encode en AAC ;
  - installation et accès réseau : en-tête de `gen.py` (Python 3.12 avec uv ; huggingface.co autorisé dans les paramètres de l'organisation Volta Groupe).
- Réglages importants de `gen.py` :
  - **voyelle finale gardée** : SILMA remplace par défaut la dernière voyelle par un soukoun (prononciation de pause), ce qui rendait كَتَبْتُ, كَتَبْتَ et كَتَبْتِ identiques ; `normalize_last_word` est neutralisé ;
  - **vitesse 0,75** : sinon le tanwîn final (كِتَابٌ, أُمٌّ) est coupé, et c'est plus clair pour apprendre ;
  - référence = 4,8 premières secondes de la voix de la démo + 0,3 s de silence (`tools/silma/ref.wav`), passée sans le prétraitement de SILMA (qui ajoute 1 s de silence et coupe la fin des mots isolés) ;
  - textes déjà vocalisés : `force_tashkeel=False`, pas de normaliseur ; pour un tanwîn, `check` écrit comme on l'entend (`ولدن`).
- Règle de remplacement (`tools/silma/apply.py`) : note ≥ 0,86 → nouvelle voix ; sinon, s'il existait un audio, la nouvelle voix doit faire au moins aussi bien que l'ancienne réécoutée par Whisper ; une case muette ne prend la nouvelle voix qu'à 0,67 pour un mot isolé, 0,86 pour une forme conjuguée.
- Résultat du 19 décembre : 256 sons refaits avec SILMA, 33 gardent l'ancienne voix Piper (surtout le duel : كَتَبَا, سَجَدَتَا… entendus sans le ā final par Whisper ; et بَخِلَ, entendu avec ح), 8 cases du conjugueur restent muettes : جَلَسَتَا, مَسَحَا, مَسَحَتَا, بَخِلَتْ, بَخِلْتُ, بَخِلْنَ, بَخِلْتُمْ, بَخِلْتُنَّ. Les verbes du tableau 1 ont maintenant un son pour le passé (`audio`) et un pour le présent (`presAudio`) ; leur champ `say` (qui disait les deux) a été retiré. Le 20 décembre, les 6 pluriels ont reçu leur son (`pluralAudio`, `audio/<id>-pl.mp4`) : **chaque mot à deux formes doit avoir deux sons**, à vérifier à chaque nouveau mot (une forme sans son = remarque de Sammy).
- Ancienne voix, en secours : **Piper « miro V2 »** (`tools/generate_audio.py`, `tools/best_of.py`). Prérequis : `espeak-ng`, `ffmpeg`, `pip install onnx onnxruntime soundfile numpy sherpa-onnx`. Champ `say` quand la prononciation doit différer de l'écriture pour cette voix (`دِيكُنْ`, `نَبِيْيُنْ`) ; SILMA lit `ar`. Défauts connus de Piper : ر entendu ل, voyelle avant une chadda perdue, tanwîn mal lu, تْ final avalé, ث entendu « s ».
- Conjugueur : l'audio de chaque case est dans `grammar.json` → `conjugueur.audio` ; pour « il » au passé, c'est l'audio du mot. **Mieux vaut une case muette qu'une prononciation fausse.**
- Toujours muet : ـهُ / ـهَا (suffixe seul, rien à prononcer).

## Notifications

- `tools/campagnes.json` :
  - `campagnes` : messages datés, prioritaires ;
  - `hebdo` : un message par jour de la semaine, aujourd'hui la feuille blanche le mardi et les devoirs le samedi ;
  - options d'un message : `heure` (envoi à partir de cette heure au lieu de celle de l'élève ; 9 pour le samedi), `titre`, `siDevoirs` (seulement si `devoirs.json` a une liste encore à faire) ;
  - `sauf` : dates à sauter, par exemple les vacances.
- Les élèves choisissent leur heure dans l'app ; un seul message par élève et par jour. Seuls quelques élèves ont activé les notifications.
- Pour tester : onglet Actions du dépôt > « Rappels de révision » > Run workflow, en cochant « test ».

## Questions en attente pour Sammy

- Supprimer l'ancienne copie `vocabulaire-arabe/` ?
- Voix SILMA : Sammy n'a pas noté la page d'écoute, il a dit « Go pour la suite » (18 décembre). Lui signaler les 33 sons gardés en ancienne voix et les 8 cases muettes ; s'il entend un son faux, le refaire avec d'autres graines (`--k0`, `--seed0`) ou le remettre muet.
- Texte 1 d'Atalamou 3 : l'école est d'accord (Sammy, 23 décembre). Choix fait pour lui : fichier chiffré avec un code de classe plutôt que Firestore (pas de règles à changer, marche hors connexion, pas de lecture facturée). Connexion obligatoire en plus du code depuis la 1.20.1, contrôlée par l'app et non par le serveur. Page privée de Sammy : artefact « Texte 1 : lecture », avec un onglet **Traduire** (23 décembre) : il écrit sa traduction phrase par phrase, Claude la corrige sur son propre compte (indices d'abord, réponses sur demande). C'est volontairement hors de l'app : une correction par IA n'y est pas possible sans clé ni coût. Lui proposer la même chose pour chaque nouveau texte. Lecture suivie avec SILMA : une phrase par prise, vitesse 0,88, fins de phrase à la pause (soukoun), formules ﷺ et رضي الله عنه écrites en entier.
- **À tester par Sammy sur un vrai iPhone** : ouverture, son en mode avion, premier accueil, lecture des textes, et surtout « Réciter » (micro, vitesse, chaleur du téléphone, avec sa propre voix). Tout a été vérifié sur téléphone simulé seulement.
- Vocabulaire de 2e année : Sammy envoie les photos (colonnes de droite et de gauche). Ne pas extraire les données de l'appli Madrassah de Mehdi Kermad sans son accord.
