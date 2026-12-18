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
| `audio/` | Prononciations (`<id>.mp4`). |
| `tools/generate_audio.py` | Voix de synthèse arabe pour les mots de `words.json`. |
| `tools/best_of.py` | Plusieurs prises par texte, Whisper garde la plus claire (leçons, phrases, conjugaisons). |
| `tools/send-reminders.mjs`, `tools/campagnes.json`, `.github/workflows/rappels.yml` | Notifications de rappel (GitHub Actions réveillé toutes les 15 min par cron-job.org ; la planification GitHub seule ne passait que ~3 fois par jour). |
| `tools/tests/check.mjs` | Vérification automatique avant publication. |
| `tools/tests/sync.mjs` | Test de la synchronisation des séances (fausse base Firestore, deux appareils, lectures comptées). À lancer après toute modification de `cloud.js` ou de `Cloud` dans `app.js`. |
| `vocabulaire-arabe/` | **Ancienne copie de l'app** (20 octobre), ajoutée par erreur lors d'un envoi. Elle est publiée sur le site mais n'est pas utilisée. Demander à Sammy avant de la supprimer. |

## L'app aujourd'hui (version 1.17.0)

Nom affiché : **Révisions La Madrassa** (« Révisions LM » sous l'icône, مُرَاجَعَة dans l'en-tête), depuis le 15 décembre 2026. L'adresse et le dépôt gardent `vocabulaire-lm-1eSN`. Icône (choisie par Sammy le 15 décembre) : livre ouvert blanc avec marque-page rouge et « LM », sur fond bleu `#1F3E94` ; version maskable réduite dans le cercle central ; `icons/badge-96.png` = livre blanc sur fond transparent pour la barre de notification Android.

Onglets : **Réviser** (révision espacée, examen, devoirs, sélecteur Vocabulaire / Grammaire / Conjugaison / Coran / Tarbiya), **Vocabulaire** (liste par semaine, fiches), **Leçons** (anciennement Grammaire ; quatre parties : Grammaire, Conjugaison avec le conjugueur, Coran, Tarbiya ; exercices en mode Entraînement ou Examen chronométré), **Pratique** (traduction sur feuille, feuille blanche, lecture chronométrée, alphabet, dictée, ressources), **Progrès** (statistiques, maîtrise des mots et de chaque leçon, travail sur feuille, classement).

Autres éléments :
- **cartes à deux formes** (demande de Sammy, 18 décembre) : un nom avec `plural` montre singulier et pluriel, un verbe avec `pres` passé et présent, côte à côte et en gros ; la forme à trouver est cachée sous un « ? » (la seconde en arabe → français, les deux en français → arabe). Même affichage sur la fiche du mot ; en petit dans la liste et la feuille blanche ;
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

**Vacances de Noël 2026** : pas de cours le 21 et le 28 décembre, reprise le lundi 4 janvier 2027. La classe passe en **2e année** : Coran (Al-Fâtiha, An-Nâs, An-Naba), Atalamou 3 (livre orange, textes de lecture), Tarbiya (livre vert).

**2e année, semaine 11 (pour le 4 janvier)** :
- vocabulaire : le tableau 1 (جَدْوَلٌ ١) d'Atalamou 3, page 8 : 28 mots, dont 27 nouveaux (`s11-…` ; أَكَلَ / يَأْكُلُ était déjà `s4-akala`). Les verbes irréguliers ont leur passé dans `ar` et leur présent dans `pres` (كَانَ et يَكُونُ, مَاتَ et يَمُوتُ, أَحَبَّ et يُحِبُّ, عَلَّمَ et يُعَلِّمُ, دَارَ et يَدُورُ, تَزَوَّجَ et يَتَزَوَّجُ). Ils n'ont pas de `pc` : ce sont des cartes de vocabulaire, sans exercice de conjugaison (`grammarVerbs()` ne garde que les verbes qui ont `pc`). Pluriels dans `plural` ;
- Tarbiya, leçon 1 (`arkan`) : le hadith des piliers de l'islam, en gras dans le livre, à savoir par cœur et à écrire sans faute. Bloc `arlines` (lignes numérotées : `ar`, `fr`, et `source` pour le bloc), pièges d'orthographe, 16 questions, `retenir` pour la feuille blanche ;
- Atalamou 3, texte 1 (أَدَبُ الْأَكْلِ وَالشُّرْبِ, 1re partie) : lecture fluide en moins d'une minute. **Le texte du livre n'est pas recopié dans l'app** (droits d'auteur, et les élèves ont le livre) : le devoir renvoie au chrono de lecture, qui donne des conseils de lecture (`READ_TIPS` : ﷺ, رَضِيَ اللّٰهُ عَنْهُ, tanwîn ـًا, lettres solaires).

## Ajouter une semaine : la marche à suivre

1. **Lire** les photos. Transcrire chaque mot **avec toutes les voyelles**, vérifier la racine et le sens, et repérer les erreurs.
2. **`words.json`** (un mot = une forme dans `ar` ; le pluriel va dans `plural`, le présent dans `pres`, car la carte de révision les demande à part) : identifiant `sN-mot` (par exemple `s5-nahr`), `week`, `ar`, `fr` (« un/une … » pour les noms), `root`, `type`, `note` si utile, `plural` (pluriel, affiché sur la fiche), `noPoss: true` pour un nom à ne pas mettre au possessif dans les exercices (« ma mort », « ma fois »), et `added` à la date de publication (par exemple `"2026-11-04T08:00:00+01:00"`). Les noms en « un/une … » sans `noPoss` servent aux exercices de possessifs et de prépositions. Pour un verbe, ajouter aussi :
   - `pc` : passé composé par personne ;
   - `pres` : la forme « il » au présent, avec la voyelle de la 3e lettre donnée par le professeur ;
   - `pr` : traductions pour `3m 3f 2m 2f 1 1p` ;
   - `trans` : vrai s'il prend un complément.
3. **Les compléments** : ajouter dans `grammar.json` → `traduction.objets` les compléments qui ont du sens avec le verbe, et dans `traduction.sujets` les noms qui peuvent faire l'action. Ils servent aux phrases générées.
4. **`grammar.json`** :
   - leçons : blocs `h`, `text`, `note`, `rows`, `conj`, `svo`… Mettre `"section": "conjugaison"` pour une leçon de conjugaison et `added` sur les nouveaux titres ;
   - liste `retenir` avec le numéro de `week` (elle sert aussi à la feuille blanche) ;
   - `rules` : questions sur les règles (`lesson`, `q`, `a`, `wrong`, `why`, `ar`, `num` pour le passé).
5. **`devoirs.json`** : nouvel `id`, date `pour` (le lundi suivant, 19 h) et `items`.
6. **Audio** (voir plus bas). Chaque chemin `audio/...` cité dans les JSON doit exister.
7. **Version** : augmenter `APP_VERSION` (`app.js`) et `VERSION` (`sw.js`) ; ajouter tout nouveau fichier à `SHELL_FILES`.
8. **Vérifier** :
   - `node tools/tests/check.mjs` doit afficher « Tout est bon. » ;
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

- Voix : **Piper « miro V2 »** (arabe), modifiée pour régler la durée de chaque son (`tools/generate_audio.py`, modèle téléchargé dans `tools/.models`). Prérequis : `espeak-ng`, `ffmpeg`, `pip install onnx onnxruntime soundfile numpy sherpa-onnx`.
- Mots : `python tools/generate_audio.py` (ou avec des identifiants). Champ `say` quand la prononciation doit différer de l'écriture, par exemple `نَبِيٌّ` → `say: "نَبِيْيُنْ"`.
- Phrases, formes de leçon, conjugaisons : `python tools/best_of.py <sortie> <éléments.json>` (format dans l'en-tête du script). Whisper réécoute chaque prise et garde la meilleure ; pour une forme conjuguée, ajouter `"person"` pour exiger que les lettres du sujet s'entendent. **Sous 0,86 : douteux**. Mieux vaut une case muette qu'une prononciation fausse.
- Défauts connus de la voix :
  - ر entendu ل : essayer `"r": [1.0, 1.5, 2.0]` ;
  - voyelle avant une chadda perdue (le script remet la chadda d'abord) ;
  - tanwîn mal lu (corrigé dans `spoken_text`) ;
  - le تْ final parfois avalé.
- Conjugueur : l'audio de chaque case est dans `grammar.json` → `conjugueur.audio`. Pour « il » au passé, c'est l'audio du mot.
- La voix ne prononce pas bien ث (on entend « s ») : ne pas générer d'audio avec ث sans le faire valider.
- Mots de la semaine 11 restés muets (prononciation douteuse) : أُمٌّ, يَدٌ, بَعْدَ, مَعَ, مَرَّةٌ (entendu « marrâtun », trop proche du pluriel), كَثِيرٌ (ث) et ـهُ / ـهَا. Pour les noms à tanwîn, `best_of.py` note mieux avec `"check"` écrit comme on l'entend (`"ولدن"` pour وَلَدٌ).
- 15 cases du conjugueur sont muettes aujourd'hui :
  - كَتَبَتْ ;
  - كَسَرَ : tu (fille) au présent ;
  - جَلَسَ : جَلَسَتَا, جَلَسْتُنَّ ;
  - سَجَدَ : سَجَدْتَ, سَجَدْتُ, سَجَدُوا, سَجَدْتُنَّ ;
  - مَسَحَ : مَسَحَا, مَسَحَتَا ;
  - بَخِلَ : بَخِلَتْ, بَخِلْتُ, بَخِلْنَ, بَخِلْتُمْ, بَخِلْتُنَّ.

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
- Les cases du conjugueur restées muettes : réessayer avec d'autres réglages, ou les laisser ainsi.
- **Voix SILMA TTS** : validée par Sammy le 17 décembre sur la démo (« nettement meilleure »). Accès à huggingface.co ouvert le 18 décembre (Paramètres de l'organisation Volta Groupe > Capacités > Exécution de code > Domaines supplémentaires autorisés : `huggingface.co`, `*.huggingface.co`, `*.hf.co`). Scripts dans `tools/silma/` (`gen.py` génère les prises, `pick.py` garde la meilleure avec Whisper et encode en AAC). Points appris :
  - la voix de référence de la démo dure 8,5 s : SILMA la coupe et lance un gros Whisper (mémoire saturée) ; on utilise ses 4,8 premières secondes (`tools/silma/ref.wav`) ;
  - le prétraitement de SILMA ajoute 1 s de silence après la référence, et la fin des mots isolés est alors coupée (كَتَبَتْ → « كتب ») : `gen.py` passe la référence telle quelle ;
  - `force_tashkeel=False` et sans normaliseur : nos textes sont déjà vocalisés ;
  - environ 20 s par prise sur 2 cœurs (16 étapes, comme la démo) ; tout régénérer (≈ 250 fichiers, 2 prises) prend environ 3 heures ;
  - Whisper juge mal les mots isolés très courts (أُمٌّ entendu « أ ») : l'écoute de Sammy fait foi.
  Le 18 décembre, page d'écoute de 20 exemples (artefact « Nouvelle voix arabe : écoute ») envoyée à Sammy. **En attente de son avis** avant de tout générer et de remplacer `audio/`. Si c'est validé : une prise séparée pour le passé et le présent des verbes du tableau 1 (champ à ajouter, par exemple `presAudio`, à lire dans `formsGrid`), au lieu d'un seul son qui dit les deux.
- Vocabulaire de 2e année : Sammy envoie les photos (colonnes de droite et de gauche). Ne pas extraire les données de l'appli Madrassah de Mehdi Kermad sans son accord.
