# Journal des décisions

La plus récente en haut. Une ligne par décision : ce qui a été choisi, et pourquoi. Le détail du code est dans l'historique git.

## Janvier 2027

- **2** : la traduction d'un mot du vocabulaire est **exactement** celle du livre, sans synonyme ni article ajouté ; toute précision va dans la note (demande de Sammy). Les mots des semaines 1 à 5 viennent du cours, pas du livre : ils ne changent pas. Semaine 11 refaite d'après la photo de la page 8 (1.34.3) ; les sens retirés sont en note, et `frNom` garde l'article pour les exercices.
- **2** : un mot bonus qui entre dans le vocabulaire à apprendre perd son étiquette et sort de la liste personnelle, tout seul dès que l'arabe est le même (demande de Sammy). Sa progression est reprise (1.34.2).
- **1er** : contenus en préparation dans un lot chiffré à part (1.34), avec son propre code et non le code de classe. Rien ne se mêle au programme de la classe : ni révision du jour, ni leçons, ni points, ni devoirs. Un contenu publié ensuite pour tous, avec le même identifiant, prend la place de celui du lot, et la progression est gardée. Ne pas écrire ici ni dans un commit ce que le lot contient.
- **1er** : « S'entraîner sur cette leçon » ne posait que 3 questions quand la leçon n'a que des questions écrites (piliers de l'islam) : la part de 30 % réservée aux règles ne s'applique plus que s'il y a d'autres exercices.
- **1er** : quelques mots du lot restent muets (1.34.1) : `fins.mjs` n'y entend pas le bon son après 4 à 9 prises. Une seule prise SILMA suffit pour un mot sur deux ; en faire quatre d'emblée, et comparer aussi les prises brutes encodées, car `longueurs.py` abîme parfois le début du mot.
- **1er** : `tools/coran.mjs` refusait un verset juste quand la chadda et la voyelle étaient rangées dans un autre ordre : la comparaison les remet dans le même ordre, le verset écrit n'est pas touché.

## Décembre 2026

- **31** : un rythme à suivre dans « Réciter » (1.33.0), demande de Sammy : un trait avance sous le texte et la barre du bas dit « En avance » ou « En retard ». Rythme pris sur la voix modèle (textes du livre) et sur Al-Husary (Coran), parce que ce sont de vraies lectures ; au choix, le temps du Chrono, Mu’allim, ou rien. L'écart est calculé sur le moment où le mot est dit, pour ne pas compter le délai de l'app comme un retard.
- **31** : bilan de « Réciter » (1.32.1), retour de Sammy : son mot était coupé en plein milieu. On coupe large, quitte à entendre un bout du mot voisin. Le mot entier est montré avec la lettre en cause en rouge ; le mot tel qu'entendu n'est écrit que pour les textes du livre, jamais pour le Coran.
- **31** : un son pour les 32 mots encore muets au toucher dans les leçons et les traductions, y compris celles que l’app fabrique (1.32.0). `check.mjs` refuse désormais un mot muet dans ces phrases : un nouveau nom ou verbe peut en demander d’autres. Publié après contrôle automatique, page d’écoute donnée à Sammy.
- **31** : « Mots cachés » sur le hadith des piliers (1.31), choix de Claude après « continue d'améliorer l'app » (Sammy). Le devoir demande de le savoir par cœur et de l'écrire sans faute : l'app savait le faire écouter, pas le faire retrouver de mémoire. Aucun arabe nouveau, aucune note : l'élève se vérifie seul.
- **31** : app parcourue en entier (50 écrans, clair et sombre). Deux défauts corrigés : les messages courts passaient étroits sur les boutons du bas (« Bien », lecture), ils sont maintenant en haut ; « Compter comme juste » laissait en échec un mot jamais révisé. `mots.mjs` vérifie désormais l'affichage des textes du livre sans le code de classe, avec un texte d'essai inventé.
- **30** : date hégirienne sur l'accueil (1.30), demande de Sammy : « 21 rajab 1448 », puis le mois en arabe. Calendrier Umm al-Qura (Arabie saoudite), déjà présent dans le navigateur : ni réseau, ni table à tenir. Il peut différer d'un jour de la date annoncée en France, et la date change à minuit, pas au maghrib. Mois arabes sans voyelle finale, comme à la pause, pour ne pas trancher une terminaison.
- **30** : « Comprendre » dans les sourates des devoirs (1.29), demande de Sammy : traduction des versets et sens de chaque mot. Rien n'est rédigé par Claude dans la traduction : Hamidullah (QuranEnc) pour les versets, Dr Nonnenmacher (CoranMot) pour les mots, copiés tels quels et cités, comme leurs conditions le demandent. Hamidullah plutôt que Rachid Maach : plus proche du mot à mot. Les traductions des exemples des signes d'arrêt, écrites par Claude en 1.26, sont remplacées par la même source. La voix de synthèse ne dit jamais un mot d'un verset, seulement sa forme de base.
- **30** : les derniers sons en ancienne voix refaits avec SILMA (26), et un son pour les 24 mots du hadith et les 37 du texte 1 qui n’en avaient pas (1.28.0), publiés après écoute de Sammy. Le mot se dit dès qu’on le touche. Les sons du texte 1 sont chiffrés avec lui. Un mot du Coran n’est jamais dit par la voix de synthèse.
- **30** : textes du livre de nouveau visibles dans « Écouter » (1.27.1). Depuis la 1.24.0, le style des photos (`.ph`) s’appliquait aussi aux phrases du texte : il ne vise plus que `img.ph`. `mots.mjs` l’aurait vu, mais seulement avec `CODE` : le lancer avec le code après tout changement de style.
- **30** : bilan de « Réciter » : écouter le mot juste seul, puis le même mot dit par soi (1.27), demande de Sammy pour savoir si c'est une vraie faute ou une erreur de l'app. Le mot juste est découpé dans les sons existants, sans rien créer. La voix reste en mémoire le temps du bilan : la phrase « ni gardée » a été corrigée dans l'app.
- **30** : un verset en exemple sous chacun des neuf signes d'arrêt (1.26), demande de Sammy. Versets entiers et courts, mot qui porte le signe en couleur, sens et explication. C'est le mot entier qui est coloré, pas le signe seul, pour ne pas casser l'affichage. Pas de récitation : le site des récitations est bloqué dans le cloud, donc impossible de contrôler où le cheikh s'arrête.
- **30** : dans les sourates, un verset par ligne, et dans « Réciter » le texte défile tout seul dès que le mot dit passe sous le milieu de l'écran (1.25.1). Demandes de Sammy après son premier essai sur iPhone.
- **30** : « Réciter » sur les sourates des devoirs (1.25), accepté par Sammy. Même outil que pour les textes du livre, avec le texte caché au choix pour réciter de mémoire. L'app ne juge pas le tajwid et le dit : elle sert à trouver les mots sautés, pas à remplacer le Moualim.
- **30** : ancienne copie `vocabulaire-arabe/` supprimée du dépôt et du site, avec l'accord de Sammy. C'était la version 1.2.0 (6 mots, tous dans l'app actuelle), ajoutée par erreur ; rien n'en dépendait et elle reste dans l'historique git. Pas de nouvelle version de l'app : aucun de ses fichiers ne change. L'ancien lien `…/vocabulaire-arabe/` ne marche plus, sans redirection.
- **30** : 13 mots et phrases réenregistrés avec SILMA (1.24.2), publiés après écoute de Sammy : leur voyelle longue restait trop courte et le réglage de durée abîmait l'ancien son.
- **30** : voyelles longues allongées dans l'app (1.24.1), publié après écoute de Sammy. Sons du podcast repris, même réglage pour les autres. Un mot garde son ancien son quand aucune version corrigée n'est mieux entendue.
- **30** : nouveau design (1.24.0), choisi par Sammy sur maquettes, version « avec les photos ». Grandes photos, gros chiffres, une action principale par écran ; « Réviser » devient « Aujourd'hui », « Vocabulaire » devient « Mots ». Les exercices de grammaire ne se lancent plus que depuis Leçons. Photos générées par IA, sans personne ni texte ; rien n'est repris d'une autre app. « Relire les ratées » ne note pas les cartes, pour ne pas les repousser trop loin. Ouvert par Sammy en ligne : « Parfait ». أَحْسَنْتَ reste au masculin, la classe est composée d’hommes.
- **30** : les devoirs cochés suivent le compte (1.23.4), après un signalement de Sammy. Avant, ils restaient volontairement sur chaque appareil. Rangés avec la progression : aucune règle Firebase à changer.
- **30** : les fichiers qui ne vont pas dans ce dépôt public (sons du podcast, scans, textes du livre) sont rangés dans un dossier iCloud de Sammy. Le code de classe n'y va pas.
- **30** : la suite du travail se fait dans Claude Code. Les outils de finition des sons sont dans le dépôt (`tools/silma/finir.py`), les tests marchent aussi sous Windows.
- **30** : phrases à trou affichées à part, en grand (1.23.3), après un signalement de Sammy : le « … » se plaçait du mauvais côté.
- **29** : de l'audio partout (1.23.2) : mots courts, pronoms attachés, noms des signes d'arrêt, cases muettes du conjugueur. Contrôlé à chaque publication.
- **29** : toucher un mot pour voir son sens, partout où il y a une traduction, et l'ajouter à une **liste personnelle** (1.23). Elle ne touche jamais la liste de la classe, porte l'étiquette « Mot perso, bonus », et ne donne pas de points au classement.
- **29** : le hadith des piliers s'écoute dans l'app, en entier ou en répétant, avec la voix SILMA.
- **29** : فِي حِجْرٍ dans le tableau du livre (deux traits sous le ر, vu par Sammy) et non فِي حِجْرِ. Dans le texte, une seule kasra car le mot est suivi de رَسُولِ. Règle : agrandir la photo sur la **dernière voyelle** de chaque mot.
- **27** : podcast refait après écoute de Sammy : une notion par épisode, plus lent, la réponse reconstruite pas à pas, voix française Supertonic, voyelles longues allongées. Le premier était trop rapide et n'expliquait pas assez.
- **26** : podcast de révision pour la voiture, en trois épisodes (aller, retour, bonus). Voix française Kokoro, choisie pour la netteté des questions courtes.
- **26** : documentation découpée en branches (`docs/`, compétences, règles par fichier), selon la méthode du webinaire Claude Code suivi par Sammy. Raison : ne rien perdre quand le contexte est compressé.
- **23** : « Réciter » (1.22) ajouté aux textes du livre, « un peu comme Tarteel ». Le calcul se fait sur le téléphone : ni coût, ni envoi de la voix. Très fiable pour suivre la lecture, partiel pour les voyelles : ne jamais promettre davantage.
- **23** : traduction du texte 1 corrigée par Claude dans une **page privée** de Sammy, hors de l'app : une correction par IA n'y est pas possible sans clé ni coût. Rappel sur l'ordre des mots ajouté dans cette page.
- **23** : le Coran au programme dans l'app (1.21), avec Al-Husary et Al-Husary mu’allim seulement, sur les seules sourates des devoirs. Muqri reste en lien pour les autres.
- **23** : textes du livre ouverts avec le code de classe **et** un compte (1.20.1). L'école est d'accord ; les fichiers sont chiffrés car le dépôt est public.
- **23** : audit de l'app validé par Sammy (1.19 et 1.20) : ouverture depuis le téléphone, révision du jour en premier, 10 mots nouveaux par jour, erreurs de grammaire qui reviennent, premier accueil.
- **20** : le classement ne repart pas pendant les vacances (`NO_CLASS_MONDAYS`). Chaque mot à deux formes a deux sons.
- **19** : voix SILMA à la place de Piper. Traduction exacte sous chaque forme d'une carte.
- **18** : cartes à deux formes, singulier et pluriel, passé et présent, en gros et demandés sur la même carte.
- **15** : passage en 2e année, nom « Révisions La Madrassa », icône « LM » sur fond bleu, parties Coran et Tarbiya.
- **2** : l'app ne relit plus tout l'historique des séances à chaque ouverture (quota Firestore dépassé le 17 novembre). Rappels réveillés par cron-job.org, car GitHub sautait la plupart des passages.

## Novembre 2026

- **25** : rappel des devoirs le samedi à 9 h.
- **9** : pas de fiche dans l'app pour les lettres du livre ni pour la leçon 20 : « tout est dans le cahier ».
- **7** : mode sans connexion complet ; examen chronométré avec explication après chaque question ; maîtrise par leçon.
- **4** : conjugaison séparée de la grammaire, avec un conjugueur ; onglet Pratique ; devoirs.
- **2** : « Demander une explication » ouvre Claude ou ChatGPT avec le texte déjà écrit : aucun coût, aucune clé.

## Octobre 2026

- **27** : semaine de consolidation avec une notification par jour (`tools/campagnes.json`).
- **20** : semaine 4, phrase verbale et pronoms attachés (1.9.0).
