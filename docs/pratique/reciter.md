# Réciter : l'app suit la lecture

Dans un texte du livre ou un passage du Coran au programme, l'onglet « Réciter » écoute l'élève : le mot en cours s'allume, les mots lus passent en bleu, et un bilan liste les mots sautés, pas reconnus ou à vérifier. Lien direct : `#reciter-<id>` (`#reciter-a3-t1`, `#reciter-nas`). Pour le Coran, voir la dernière partie.

- **Sur le téléphone** : la voix n'est jamais envoyée. Depuis la 1.27, elle reste en mémoire le temps du bilan, pour se réécouter, et s'efface en quittant la page ou en recommençant. Le modèle d'écoute (24 Mo à télécharger, 40 Mo une fois rangé) se télécharge une fois, quand l'élève le demande ; ensuite cela marche sans connexion. La page le range elle-même dans le cache `vocab-files-1` (`recDownload` dans `app.js`) ; `sw.js` ne fait que le servir.
- **Fichiers** : `ecoute/modele.onnx` (Tilawa v3 lite, licence MIT, fait pour la récitation du Coran et accepté sur un texte ordinaire), ONNX Runtime Web pour le calcul, `moteur.js` (travailleur : son du micro vers sons de l'arabe), `suivi.js` (texte vers sons attendus, place dans le texte, jugement des mots), `micro.js`. Si la taille d'un fichier change, corriger `REC_FILES` dans `app.js`.
- **Aucune donnée à préparer** : les sons attendus sont calculés à partir du texte vocalisé. Un nouveau texte marche tout de suite, à condition que toutes les voyelles soient écrites. Les formules (`{ "f": … }`) sont facultatives : les sauter n'est pas une faute.
- **Ce que l'app entend, mesuré le 23 décembre 2026** : place dans le texte et mots sautés, très fiable (phrase sautée, reprise, retour en arrière). Fausses alertes : 0,2 % des mots sur 1 697 mots du Coran lus par des apprenants (`sobolev210/quran-recitation-errors`), 3,2 % sur une voix rapide d'arabe classique (`MBZUAI/ClArTTS`). Fautes volontaires de voyelles ou de mots dans le texte 1, lues par une voix de synthèse : 12 signalées sur 20. Mais sur 52 vraies fautes annotées dans des récitations du Coran, surtout des lettres mal articulées, 5 seulement ont été entendues : l'app ne remplace pas le professeur, et l'écran le dit.
- **Vitesse** : une minute de lecture demande environ 8 s de calcul sur un ordinateur ; sur téléphone, à mesurer. Au-delà de 4 s de retard, l'écran prévient l'élève.
- **Réglage** : les seuils sont dans `seuils()` (`suivi.js`). Les baisser trouve plus de fautes mais en invente aussi. Test : `node tools/tests/ecoute.mjs`.

## Côté code

- **Réciter** (1.22, demande de Sammy du 23 décembre, « un peu comme Tarteel ») : onglet des textes du livre, `renderReciter`, objet `REC`, liens `#reciter-<id>`. Suivi mot à mot par un modèle téléchargé à la demande (24 Mo), sans envoyer la voix. Très fiable pour la place et les mots sautés, partiel pour les voyelles, faible pour les lettres proches : ne jamais promettre davantage dans l'app. Attention aux noms de classes CSS courts : `.rp` est la fenêtre de signalement.

## Sur les sourates (1.25)

- **Texte** : les mots affichés sont ceux de `coran.json`, sans aucune modification (contrôlé par `check.mjs`). `ordinaire()` (`suivi.js`) transforme une copie en orthographe courante, pour calculer les sons seulement ; `sonsCoran()` ajoute les liaisons (n final devant ي ن م و ل ر, m devant ب, versets enchaînés). Les lettres isolées en tête de sourate (الم, يس…) ne sont pas prévues : à faire avant d'ajouter un tel passage.
- **Écran** : `renderReciter` sert aux deux ; `corTexte(p)` prépare le passage, `corFlow` l'affiche. Même choix de versets que dans « Écouter ». Texte caché : un mot apparaît quand il est dit, toucher le verset le montre. La basmala d'ouverture et la demande de protection (أعوذ بالله…) sont facultatives et jamais comptées comme fautes.
- **Mesuré le 30 décembre 2026** sur Al-Fâtiha, An-Nâs et An-Naba 1 à 13 : 15 récitateurs (`fawazahmed0/quran-audio`, dont Al-Husary), 1 mot signalé à tort sur environ 1 300 ; un mot retiré de l'enregistrement est trouvé 138 fois sur 138 ; aucune fausse alerte sur 67 versets lus en entier par des apprenants (`sobolev210/quran-recitation-errors`), mais **aucune de leurs 6 fautes annotées (lettres, voyelles, tajwid) n'a été entendue**. Écartés de la mesure : un récitateur au son abîmé et un fichier illisible. Limite : le modèle a sans doute été entraîné en partie sur ces mêmes voix, donc avec un élève ce sera moins bon.

## Comparer le mot juste et le mien (1.27)

- Dans le bilan, chaque mot signalé a trois boutons : « Mot juste », « Ma voix » (absent si le mot est sauté), « La phrase » ou « Le verset ». Demande de Sammy : juger soi-même si c'est une faute ou une erreur de l'app.
- **Aucun son à préparer** : le mot juste est découpé, sur le téléphone, dans le son de la phrase ou dans le verset d'Al-Husary (`couper`, `suivi.js`). Marche pour tout nouveau texte. Un mot isolé garde la prononciation de la phrase (liaisons).
- La voix reste dans le travailleur (`voix`, `moteur.js`), qui ne rend que les extraits. Les mots se préparent en arrière-plan ; un mot touché passe devant (`vite`).
- **La coupe est large depuis la 1.32.1** : Sammy entendait son mot coupé en plein milieu. Deux causes : la coupe était choisie selon la ressemblance avec le mot juste, ce qui enlevait le son mal dit ; et un bout non reconnu à côté du mot était laissé de côté (`place`). On préfère maintenant déborder un peu sur les mots voisins.
- Mesuré le 31 décembre sur des versets de récitateurs et d'apprenants, un ou deux sons du mot attendu changés pour imiter une faute : mots qui perdent au moins un son, 16 sur 60 avant, 4 sur 60 après. En échange, un ou deux sons du mot voisin s'entendent en plus.
- **La lettre en cause** (`lettre`, `suivi.js`) : le mot entier est affiché avec la lettre en rouge. Pour un texte du livre, l'app écrit aussi le mot tel qu'elle l'a entendu. **Jamais pour le Coran ni pour le nom d'Allah** : ils ne s'écrivent que justes.
- Le défilement automatique est dans `recSuivre` (`app.js`).

## Le rythme à suivre (1.33)

- Un trait vert avance sous le texte ; la barre du bas dit « Dans le rythme », « En avance de 3 s » ou « En retard de 3 s » (à partir de 1,5 s). Réglage « Rythme à suivre » sur l'écran, avant de commencer : « Sans » l'enlève. Rangé dans `ryt`, avec les préférences de lecture et du Coran.
- **D'où vient le rythme** : livre, la voix modèle ou le but du Chrono (1 min si aucun but) ; Coran, Al-Husary ou Mu’allim. La durée de chaque phrase est mesurée dans le son (`voix`), avec une demi-seconde entre deux. À l'intérieur d'une phrase, le temps est partagé selon les sons (`rythme`) : c'est une estimation, juste au début et à la fin de la phrase.
- **L'écart** se mesure sur `depuis`, le moment où le mot a commencé, pas sur celui où l'app l'a reconnu (environ 1 s plus tard). Départ calé sur les deux premiers mots, donc on peut commencer n'importe où. Au-delà de 10 s, le trait repart avec l'élève, sauf avec le but du Chrono, où c'est le temps total qui compte.
- Sans réseau et sans le son sur le téléphone, pas de trait : la page le dit, et « Réciter » marche quand même.
