# Le format des fichiers de contenu

À lire avant de modifier `words.json`, `lexique.json`, `grammar.json` ou `devoirs.json`. La marche à suivre de chaque semaine est dans la compétence `ajouter-semaine` (`.claude/skills/ajouter-semaine/SKILL.md`).

## Le vocabulaire : `words.json`

Chaque mot de `words.json` ressemble à ceci :

```json
{
  "id": "s2-qalam",
  "week": 2,
  "ar": "قَلَمٌ",
  "fr": "un stylo",
  "root": "ق ل م",
  "plural": "أَقْلَامٌ",
  "example": "",
  "note": "",
  "audio": "audio/s2-qalam.mp4"
}
```

Seuls `id`, `week`, `ar` et `fr` sont obligatoires. Trois règles :

- **`fr` est la traduction du livre, mot pour mot** ; les précisions vont dans `note`. Si le livre ne met pas d'article, ajouter `frNom` (`"un stylo"`) pour les exercices de possessifs, qui ont besoin du genre ; il ne s'affiche pas sur la carte.
- **L'`id` ne doit jamais changer** une fois publié : la progression des élèves y est rattachée. La convention `s<semaine>-<mot en translittération>` évite les doublons.
- **Écris l'arabe avec ses voyelles** (harakat) : c'est ce qui s'affiche sur les cartes et ce qui permet une prononciation correcte.

Deux façons de faire :

- **Avec Claude** : envoie la photo de la fiche. Claude te renvoie le `words.json` mis à jour et les fichiers audio. Remplace-les dans le dépôt (Add file, puis Upload files) et valide.
- **À la main** : modifie `words.json` directement sur GitHub (icône crayon), puis génère la prononciation des nouveaux mots avec la voix SILMA (`tools/silma/gen.py` puis `tools/silma/pick.py`, voir l'en-tête des scripts) et envoie le dossier `audio/`. L'ancienne voix (`tools/generate_audio.py`) reste en secours.

Tes camarades voient les nouveaux mots à la prochaine ouverture de l'app avec une connexion.

### Tous les champs

Un mot de `words.json` (un mot = une forme dans `ar` ; le pluriel va dans `plural`, le présent dans `pres`, car la carte de révision les demande à part) : identifiant `sN-mot` (par exemple `s5-nahr`), `week`, `ar`, `fr` (« un/une … » pour les noms), `frPlural` (« des … ») pour un nom qui a un pluriel, `frPast` et `frPres` pour un verbe sans `pc`, `root`, `type`, `note` si utile, `plural` (pluriel, affiché sur la fiche), `noPoss: true` pour un nom à ne pas mettre au possessif dans les exercices (« ma mort », « ma fois »), et `added` à la date de publication (par exemple `"2026-11-04T08:00:00+01:00"`). Les noms en « un/une … » sans `noPoss` servent aux exercices de possessifs et de prépositions. Pour un verbe, ajouter aussi :
   - `pc` : passé composé par personne ;
   - `pres` : la forme « il » au présent, avec la voyelle de la 3e lettre donnée par le professeur ;
   - `pr` : traductions pour `3m 3f 2m 2f 1 1p` ;
   - `trans` : vrai s'il prend un complément.

## Le sens des autres mots : `lexique.json`

Quand un élève touche un mot (hadith, texte du livre, phrase d'une leçon, correction de traduction), l'app montre son sens. Les mots qui sont au programme viennent de `words.json`. **Tous les autres sont dans `lexique.json`** : personne ne les interroge, sauf l'élève qui les ajoute à sa liste personnelle.

- `mots` : mêmes champs que `words.json`, sans `week`. `id` = `l-<mot>` (ne change jamais une fois publié), `type` (`nom`, `verbe`, `adjectif`, `outil` pour أَنْ, إِلَّا…), `frPast` / `frPres` avec `pres`, `frPlural` avec `plural`, et un son par forme (`audio/l-<mot>.mp4`, `-pres.mp4`, `-pl.mp4`).
- `formes` : une forme que l'app ne sait pas calculer, avec la fiche et le sens (`"كُتُبًا": ["s1-kitab", "des livres (complément)"]`). Les conjugaisons et les cas (sujet, complément, avec ou sans ال) sont reconnus tout seuls.
- `sons` : le son d'une forme touchée qui n'en a pas ailleurs (`"تَشْهَدَ": "audio/f-tashhada.mp4"`). Obligatoire pour tout mot d'une ligne à apprendre (`check.mjs` le contrôle). **Jamais un mot d'un texte du livre** : ses sons vont dans le fichier chiffré (`docs/pratique/lecture.md`).
- **Un mot bonus devient un mot à apprendre** : si `ar` est le même, l'app le voit seule (`state.appris`) ; il perd son étiquette et garde sa progression. Sinon, `classe` fait le lien.
- **Le Moualim donne un de ces mots à apprendre** : l'ajouter dans `words.json` avec son identifiant normal, et mettre `"classe": "<id>"` sur la ligne du lexique. Il passe dans la liste de la classe et quitte les listes personnelles.

Découper une ligne mot à mot : champ `mots` = liste de `[forme écrite, id ou null, sens ici, remarque facultative]`. Les formes jointes par une espace doivent redonner `ar` au signe près (`check.mjs` le contrôle). Le sens est celui **de la phrase** (« que tu attestes »), pas celui du dictionnaire : la forme de base s'affiche en dessous.

## Les leçons : `grammar.json`

Tout le contenu est dans `grammar.json` :

- `lessons` : les fiches (titre, règle, tableau des formes avec la partie à surligner, remarques, audio). Une fiche peut être faite de blocs (`blocks`) : titre (`h`), texte (`text`), remarque (`note`), liste de formes (`rows`), citation (`quote`), tableau de conjugaison singulier / pluriel (`conj`, avec pour chaque case le pronom `pron`, la forme `base` + la terminaison `end` affichée en rouge, la traduction `fr` et l'`audio`), tableau des pronoms attachés (`ptable` : pronom `p`, sens avec un nom `nom` et avec un verbe `verbe`) et phrase analysée (`svo` : liste de mots avec leur rôle `v` verbe, `s` sujet, `o` complément, la traduction `fr`, l'`audio` et une remarque `note` ; les terminaisons du sujet et du complément sont colorées).
- Dans un tableau `conj`, une case peut aussi avoir un préfixe `pre` (en rouge, pour le présent : يَـ تَـ أَ نَـ) et une fin `post` affichée sans couleur (le alif de فَعَلُوا, qui ne fait pas partie du sujet). Le nombre de colonnes suit `cols` (singulier, duel, pluriel). Un titre `h` qui porte un champ `added` reçoit le badge « Nouveau » pendant la semaine.
- `retenir` (dans chaque leçon) : l'essentiel à retenir, avec la semaine où il a été vu (`week`). Il s'affiche en bas de la fiche et sert de liste de contrôle pour la feuille blanche.
- `rules` : les questions sur les règles, avec la bonne réponse (`a`), les mauvaises (`wrong`) et l'explication (`why`). `phrase` : une phrase arabe à trou, affichée en grand au-dessus de la question. Le suivi des erreurs d'un élève est rattaché au texte de `q` : pour reformuler une question déjà publiée, garder l'ancien texte dans `cle`. Pour la leçon du passé, le champ `num` indique si la question porte sur le singulier (`s`, par défaut), le duel (`d`), le pluriel (`p`) ou tous (`all`) : l'élève peut choisir de s'entraîner sur l'un ou l'autre.
- `traduction` : l'exercice de traduction. `phrases` contient les phrases du cours (`fr`, la correction `ar`, une `aide` pour les mots pas encore appris, des explications `notes` et l'`audio`). `objets` donne, pour chaque verbe, les compléments qui ont du sens avec lui, et `sujets` les noms qui peuvent faire l'action : l'app s'en sert pour fabriquer des phrases nouvelles.
- `verbs` : les verbes vus en grammaire qui ne sont pas dans le vocabulaire (par exemple دَرَسَ).
- `nouns` : les noms vus en grammaire qui ne sont pas dans le vocabulaire (par exemple فَصْلٌ), avec la liste des leçons (`lessons`) où ils servent.
- `sentences` : les phrases modèles de la leçon « La phrase verbale » (`verb`, `subj` et, si le verbe en a un, `obj`, chacun étant l'identifiant d'un mot). L'app en tire toutes les variantes avec ou sans ال, au masculin ou au féminin, et les exercices sur les terminaisons. Choisis des combinaisons qui ont du sens (« le commerçant a mangé la poule »).

Les exercices d'application sont générés automatiquement à partir du vocabulaire, grâce au champ `type` de chaque mot de `words.json` (`nom`, `verbe`, `adjectif`) :

- les noms (« un… », « une… ») servent aux pronoms possessifs ; un champ `plural` + `fr_plural` ajoute les exercices au pluriel ;
- les verbes servent à la conjugaison du passé ; le champ `pc` donne la traduction française pour chaque personne : singulier `3m`, `3f`, `2m`, `2f`, `1` et pluriel `3mp` (ils), `3fp` (elles), `2mp` (vous, garçons ou groupe mixte), `2fp` (vous, filles), `1p` (nous). Si le pluriel manque, il est déduit de « il a … » (verbes avec avoir seulement) ; pour les verbes pronominaux (s'asseoir…), écris-le. Quand la dernière lettre de la racine est la même que celle de la terminaison, elles fusionnent avec une chadda (سَكَتُّ, سَكَتُّمْ). Un verbe qui peut avoir un complément (manger, écrire…) porte `"trans": true` : il sert alors aussi aux exercices de pronoms attachés au verbe (أَكَلَهُ, il l'a mangé). Un verbe irrégulier peut recevoir ses formes exactes dans un champ `forms`. Le duel (`3md` eux deux, `3fd` elles deux, `2d` vous deux) est construit automatiquement ; sa traduction reprend celle du pluriel.
- le présent : le champ `pres` donne la forme avec « il » (يَكْتُبُ) et `pr` la traduction pour `3m`, `3f`, `2m`, `2f`, `1` et `1p`. L'app remplace le préfixe pour les autres personnes (تَـ، أَ، نَـ), ajoute ـِينَ pour « tu (fille) » et écrit آ quand le préfixe أَ rencontre un أْ (آكُلُ). La voyelle de la 3e lettre vient de `pres` : c'est celle donnée par le professeur.

**Deux formes sur la même carte.** Un verbe qui a `pres` et un nom ou adjectif qui a `plural` s'affichent sur la carte de révision avec leurs deux formes côte à côte, en gros : passé et présent, singulier et pluriel. La carte les demande. Dans le sens arabe → français, la première forme est montrée et la seconde est cachée sous un « ? » ; dans le sens français → arabe, les deux sont à trouver. La fiche du mot, la liste Vocabulaire et la feuille blanche les montrent aussi. Un verbe irrégulier du livre (كَانَ / يَكُونُ) s'écrit donc `"ar": "كَانَ"` et `"pres": "يَكُونُ"`, jamais les deux dans `ar`. Sans `pr` ni `pc`, il reste une carte de vocabulaire, hors des exercices de conjugaison. Chaque case a aussi sa traduction exacte : pour un verbe, `frPast` et `frPres` (« il était », « il est » ; à défaut `pc.3m` et `pr.3m`), et le haut de la carte n'affiche que le sens général (« être », sans la parenthèse de `fr`) ; pour un nom, `fr` et `frPlural` (« une mère », « des mères »). Chaque case a son propre son : l'`audio` du mot pour la première forme ; pour le pluriel, le champ `pluralAudio` ; pour le présent, le champ `presAudio` (verbes du tableau 1) ou, pour un verbe du conjugueur, son audio `p3m`. Si l'audio du mot dit les deux formes (champ `say` qui contient `pres`), son bouton n'apparaît que lorsque les deux formes sont visibles.

### Les compléments

Ajouter dans `grammar.json` → `traduction.objets` les compléments qui ont du sens avec le verbe, et dans `traduction.sujets` les noms qui peuvent faire l'action. Ils servent aux phrases générées.

### Bloc des signes d'arrêt et bloc des lignes à apprendre

Voir `signs` et `arlines` dans `docs/contenu/programme.md` (semaine 11). Une ligne d'`arlines` peut avoir `audio` (bouton d'écoute) et `mots` (mots à toucher, voir plus haut). `"listen": true` sur le bloc ajoute « Écouter tout », « Répéter après » et « Mots cachés » : à mettre sur tout texte à savoir par cœur.

## Les devoirs : `devoirs.json`

`devoirs.json` contient la liste des devoirs donnés en cours. Elle s'affiche en haut de la page Réviser jusqu'à la date `pour` (le prochain cours), et chaque élève coche ce qu'il a fait (les coches suivent son compte, voir `docs/app/comptes-et-donnees.md` ; ne pas changer l'`id` d'une liste ou d'un devoir en ligne, les coches y sont rattachées). Pour une nouvelle liste, change `id` (par exemple `2026-s6`), la date `pour` et les `items` : `id`, `titre`, `detail`, `facultatif` et un `lien` facultatif vers l'app (`#semaine-6`, `#grammaire-present`…) avec son texte `lienTexte`.
