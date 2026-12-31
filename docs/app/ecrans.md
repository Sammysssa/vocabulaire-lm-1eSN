# Les écrans et ce qu'ils font

À lire avant de changer une page, une carte de révision ou les statistiques. Les exercices sur papier et la lecture sont dans `docs/pratique/`.

## Vue d'ensemble

Onglets (nom affiché, puis `data-tab`) : **Aujourd'hui** (`review` : révision du jour, devoirs, examen, défilement), **Mots** (`list` : liste par semaine, fiches), **Leçons** (`grammar` : Grammaire, Conjugaison avec le conjugueur, Coran, Tarbiya ; exercices en Entraînement ou Examen chronométré), **Pratique** (`reader` : traduction sur feuille, feuille blanche, lecture chronométrée, alphabet, dictée, ressources), **Progrès** (`stats` : statistiques, maîtrise, classement).

## Le design (depuis la 1.24)

- **Principe** : une grande photo, un gros chiffre, une seule action principale par écran. Bleu LM pour agir, safran (`--gold`) pour ce qui est fait, rouge pour « À revoir ».
- **Polices** : Bricolage Grotesque (`--display`, titres et chiffres), Figtree (`--ui`, texte). L'arabe reste en Scheherazade New.
- **Photos** : `photos/*.webp`, listées dans `PHOTOS` (`app.js`), posées par `photo(nom, cadrage)`, gardées hors connexion. Jamais de personne ni de texte. Un voile sombre passe toujours sous le texte blanc.
- **Styles** : la section « 1.24 » à la fin de `style.css` l'emporte sur les règles plus anciennes.
- À vérifier à chaque changement : 360 et 390 px, clair et sombre, arabe en grand.

## Aujourd'hui

- `renderReview` : nombre de cartes du jour (`todayQueue()`) sur la photo, l'en-tête passe par-dessus (`body.on-photo`). « Choisir » ouvre `#tune` (semaine, sens, mots nouveaux par jour), qui reste visible quand un choix particulier est actif.
- Date hégirienne (`hijri`, `HIJRI_MONTHS`) sous la date du jour : calendrier Umm al-Qura du navigateur, donc sans connexion ; la ligne disparaît si l'appareil ne le connaît pas. Elle change à minuit, comme l'autre date.
- Devoirs (`devoirsHtml`) : jours avant le cours, barre d'avancement, les trois premiers devoirs à faire ; « Voir les N devoirs » montre tout avec les détails.
- Bilan de fin (`renderSrsEnd`) : cartes sues du premier coup ; « Relire les ratées » (`startMissed`) les fait défiler sans les noter.
- Ne pas réutiliser `.tiles` / `.tile`, qui sont les tuiles d'exercice : la 1.19.0 les avait cassées.
- **premier accueil** (`renderWelcome`) : installer, compte, dix cartes.

## Premier accueil

Quelqu'un qui ouvre l'app pour la première fois (aucune progression sur l'appareil) voit trois étapes : installer l'app, créer un compte, faire dix cartes (de la semaine en cours ou depuis la semaine 1). L'étape d'installation n'apparaît pas dans l'app déjà installée, et chaque étape peut être passée. Un lien direct (`#semaine-5`…) l'ignore. Repère local : `vocab-arabe-welcome`.

## Révision espacée

- **Grammaire** : une question ratée (entraînement, examen ou temps écoulé) revient le lendemain, puis 3 jours et 7 jours après chaque bonne réponse. Après trois bonnes réponses espacées, elle sort de la liste ; une nouvelle erreur la fait repartir du lendemain. L'accueil l'annonce, et elle s'enchaîne après le vocabulaire (15 questions au plus par séance). L'état est rangé avec la progression, sous la clé `g:<leçon>:<question>` et la case `g`. Changer le texte d'une question ou de sa bonne réponse dans `rules` la fait donc oublier. Test : `node tools/tests/erreurs.mjs`.

- Mots nouveaux : 10 par jour par défaut (5, 10, 20 ou tous, au choix de l'élève), pour qu'un chapitre ne tombe pas d'un coup. « Commencer » prend d'abord les cartes à revoir, puis les nouvelles.
- « À revoir » remet la carte à zéro (plus aucune maîtrise) et la représente dans la séance.
- Juste après un échec, les intervalles sont courts : Difficile = 10 min, Bien = 1 jour, Facile = 2 jours.
- Ensuite, Difficile, Bien et Facile proposent toujours trois durées différentes et croissantes.
- Un mot raté à l'examen repart aussi à zéro et revient dans la révision du jour.

Côté code :

- **erreurs de grammaire qui reviennent** : `gramNote`, `gramDue`, `startGrammarReview` ; clés `g:<leçon>:<question>` dans la progression, case `g` ; J+1, puis 3 et 7 jours, puis acquise. Séance de leçon `revue`. Le rappel du jour (`tools/send-reminders.mjs`) les compte et respecte le nombre de mots nouveaux (`notif.newPerDay`) ;

## Cartes de révision

- **cartes à deux formes** (demande de Sammy, 18 décembre) : un nom avec `plural` montre singulier et pluriel, un verbe avec `pres` passé et présent, l'un sous l'autre et en très gros (depuis la 1.24) ; la forme à trouver est cachée sous un « ? » (la seconde en arabe → français, les deux en français → arabe). Chaque case porte sa traduction exacte (demande du 19 décembre) : `frPast` / `frPres` pour les verbes du tableau 1 (sinon `pc.3m` / `pr.3m`), `frPlural` pour les noms ; le haut de la carte montre le sens général sans parenthèse (« être »). Même affichage sur la fiche du mot ; en petit dans la liste et la feuille blanche ;

## Toucher un mot, et la liste personnelle

Demande de Sammy (29 décembre) : partout où il y a une traduction, toucher un mot donne son sens, et on peut l'ajouter à une liste **à soi**.

- `motBtn({ f, r, s, n, b }, html, cls)` rend un mot touchable (`f` forme, `r` fiche, `s` sens ici, `n` remarque, `b` base) ; `motOuvrir` ouvre la fiche en bas de l'écran (`#motSheet`), fermée par la croix, Échap, un toucher ailleurs ou un changement de page. Le mot **se dit tout de suite** (demande de Sammy, 30 décembre), sauf pendant une écoute suivie, pour ne pas la couper.
- Le son d'une forme : `sonDe(forme)` cherche dans les mots, les conjugaisons, les phrases, puis `lexique.json` → `sons` ; un texte du livre apporte les siens, chiffrés avec lui (`motsSons`).
- `motTrouve(forme, suivante)` reconnaît une forme conjuguée ou déclinée sans rien écrire dans les données ; à défaut, `lexique.json` → `formes`.
- Où : lignes d'`arlines`, « Comprendre » des textes du livre, phrases des leçons (`svo`), corrections de traduction, et depuis la 1.29 les versets (« Comprendre » des sourates, exemples des signes d'arrêt) : voir `docs/pratique/coran.md`.
- Un mot de la classe n'est jamais ajoutable : la fiche renvoie à sa semaine.
- Liste personnelle : `state.perso`, `persoSet(id, oui, d'où)`. Étiquette violette en pointillé « Mot perso, bonus » sur la carte, la fiche et la liste ; puce « Perso » en haut de Mots. Dans la révision du jour, 3 mots personnels nouveaux au plus, **en plus** de ceux de la classe ; absents de l'examen et du défilement sauf si l'élève choisit « Ma liste personnelle » ; **aucun point au classement**.
- Test : `node tools/tests/mots.mjs`.

## Écouter un texte à savoir par cœur

Bloc `arlines` avec `listen` : objet `ARL`, « Écouter tout » enchaîne les lignes, « Répéter après » laisse un silence (1,3 fois la ligne, plus 0,8 s). Un autre son ou un changement de page arrête tout.

**Mots cachés** (1.31) : aucun, 1 sur 3, 2 sur 3 ou tous (`arlCache`, toujours les mêmes mots à un niveau donné). Un mot caché se montre et se dit quand on le touche ; « Voir » montre la ligne ; l'écoute continue sur le texte caché, ce qui sert de dictée. Rien n'est noté ni enregistré, et tout revient en quittant la leçon. Apparaît seul sur tout bloc `listen` dont les lignes ont `mots`.

## Messages courts

`toast()` s'affiche en haut de l'écran : en bas, il cachait les boutons de réponse et de lecture.

## Progrès

- **Progrès** : mots acquis ou maîtrisés, niveau des mots, 7 derniers jours et série, « À revoir », classement ; le reste dans « Voir le détail » (`#moreStats`) ;

La progression est enregistrée dans le navigateur de chaque appareil. Dans Réglages, « Sauvegarder ma progression » crée un fichier à garder de côté, et « Restaurer une sauvegarde » le recharge sur un autre appareil. Les deux progressions sont fusionnées, en gardant la plus récente pour chaque mot.

## Leçons et exercices

L'onglet Leçons contient les fiches des leçons et des exercices (« S'entraîner »), en parties choisies en touchant leur photo : Grammaire (le nom, les pronoms, la phrase verbale…) et Conjugaison (le passé, le présent). Une leçon va dans une partie grâce à son champ `section` (`"conjugaison"`, sinon Grammaire). Une partie « Lettres » (`"section": "lettres"`) est prévue dans le code mais n'apparaît que si une leçon la demande : les lettres du livre et la leçon sur les lettres solaires et lunaires ne sont pas dans l'app : elles se travaillent dans le cahier et figurent seulement dans les devoirs ; `short` donne un nom court pour le sélecteur de leçon. Les exercices se lancent pour une leçon ou pour toute une partie, depuis l'onglet Leçons.

Deux blocs servent aux lettres : `letters` (une grille de lettres, `tone` : `sun` ou `moon`, `highlight` : les lettres à surligner) et `letter` (une fiche de lettre, non utilisée pour l'instant : `ar`, `name`, `fr`, `sound`, `dots`, `page`, `audio` du nom, `examples` avec `ar`, `fr`, `audio`, et `note` ; les quatre formes sont calculées par l'app). Les exercices sur les lettres et sur ال (solaire ou lunaire) sont générés à partir de ces blocs et du vocabulaire. L'article s'écrit avec une soukoun devant une lettre lunaire (الْقَلَمُ) et sans voyelle sur le ل, avec une chadda, devant une lettre solaire (الشَّمْسُ).

La partie Conjugaison contient aussi le conjugueur : pour chaque verbe du cours, son tableau complet au passé (singulier, duel, pluriel) et au présent, calculé par l'app, avec les lettres du sujet en rouge comme dans le livre, et un entraînement sur ce verbe seul. L'audio de chaque case est listé dans `conjugueur.audio` de `grammar.json` (identifiant du verbe, puis la personne : `3f`, `3md`… pour le passé, `p3m`, `p3f` (aussi utilisé pour « tu »), `p2f`, `p1`, `p1p` pour le présent) ; pour « il » au passé, c'est l'audio du mot. Une case sans audio reste simplement muette. Liens directs : `#conjugaison` et `#conjugaison-<identifiant du verbe>` (par exemple `#conjugaison-s1-kataba`).

Les exercices ont deux modes : **Entraînement** (explication après chaque réponse) et **Examen chronométré** (5, 10, 15 ou 20 secondes par question, au choix ; sans réponse, la question compte comme fausse ; l'explication s'affiche après chaque question, puis le chrono repart à la suivante).

Chaque question générée connaît sa leçon. Une séance enregistre ses résultats par leçon (`byLesson` dans l'historique, synchronisé avec le compte), ce qui permet à l'onglet Progrès d'afficher la **maîtrise de chaque leçon** : bonnes réponses sur les 30 dernières questions de la leçon, « Maîtrisé » à partir de 80 % sur au moins 15 questions. Progrès résume aussi la traduction et la feuille blanche.

Pour la ligature لا : un ل suivi d'un alif ne doit jamais être coupé entre deux parties colorées, sinon le navigateur dessine deux lettres séparées. `splitHtml` regroupe automatiquement le ل avec l'alif (`keepLamAlif`).

## Badge « Nouveau »

Chaque nouveau contenu porte un champ `added` (date et heure d'ajout, par exemple `"2026-10-06T12:00:00+02:00"`) dans `words.json` (mots) ou `grammar.json` (leçons). Il affiche le badge « Nouveau » et colore l'onglet concerné jusqu'à la fin de la semaine de classe, le lundi suivant à 19 h (heure de Paris). Pense à renseigner `added` à chaque ajout.

## Demander une explication

Après chaque correction (grammaire, examen), sur la fiche d'un mot et en bas de chaque leçon, le bouton « Demander une explication » prépare un message pour un assistant IA : niveau de l'élève, exercice, bonne réponse, réponse de l'élève, explication de l'app, puis une demande précise (pourquoi, deux autres exemples…). L'élève choisit Claude ou ChatGPT : l'assistant s'ouvre avec le texte déjà écrit, et le texte est aussi copié au cas où. Rien ne passe par l'app ni par Firebase, donc aucun coût ni clé à gérer. La liste des assistants est dans `ASK_TARGETS` (`app.js`), le cadrage commun dans `ASK_FRAME`.

## Autres repères

- comptes et synchronisation ; fonctionnement complet sans connexion (Réglages > « Sans connexion », tous les audios pré-téléchargés, envois en attente gardés par Firestore) ;
- notifications à l'heure choisie par chaque élève, et le samedi à 9 h un rappel des devoirs ;
- signalement d'erreurs (enregistré dans Firestore `reports`, les comptes de la collection `admins` sont prévenus par notification et les voient dans Réglages) ;
- bouton « Demander une explication » qui prépare une question pour Claude ou ChatGPT ;
- badges « Nouveau » sur ce qui a un champ `added` de la semaine en cours ;
- lecture chronométrée (Pratique) : objectif 30 s, 1 min, 2 min ou sans ; enregistrement de sa voix pour se réécouter (reste sur le téléphone, effacé en quittant la page) ; temps gardés sur l'appareil (`vocab-arabe-chrono`) ;
- page Ressources (Pratique) : liens d'écoute du Coran (Muqri, YouTube page par page, Quran.com), dictionnaires en ligne, contrôle de vocabulaire, appli Madrassah de Mehdi Kermad, mode d'emploi du dictionnaire Abdel-Nour rédigé par nous. Les liens sont dans `RESOURCES` (app.js) ;
- annonce « Nouveau » affichée une fois : `ANNOUNCE` dans app.js (changer son `id` pour la suivante) ;
