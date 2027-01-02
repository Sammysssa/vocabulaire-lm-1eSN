---
name: ajouter-semaine
description: Intègre un cours de la semaine dans l'app Révisions La Madrassa (vocabulaire, leçons, exercices, devoirs, audio). À utiliser quand Sammy envoie des photos du cahier ou du livre, des diapositives, des règles, un vocabulaire ou une liste de devoirs.
---

# Ajouter une semaine

Avant de commencer : `docs/contenu/programme.md` (ce qui est déjà vu), `docs/contenu/pedagogie.md` (choix à respecter), `docs/contenu/formats.md` (champs des fichiers).

Chaque semaine, il envoie le contenu du cours : photos du cahier ou du livre, diapositives du professeur, règles en texte, devoirs, parfois le résumé d'un camarade.

## La marche à suivre

1. **Lire** les photos. Transcrire chaque mot **avec toutes les voyelles**, vérifier la racine et le sens, et repérer les erreurs. **Agrandir la dernière voyelle de chaque mot** : une kasra et un tanwîn kasra se confondent sur une photo floue (erreur du 16 décembre sur فِي حِجْرٍ).
2. **`words.json`** (un mot = une forme dans `ar` ; le pluriel va dans `plural`, le présent dans `pres`, car la carte de révision les demande à part) : identifiant `sN-mot` (par exemple `s5-nahr`), `week`, `ar`, `fr` (la traduction du livre **mot pour mot**, précisions dans `note` ; pour un nom sans article dans le livre, ajouter `frNom` : « un/une … »), `frPlural` (« des … ») pour un nom qui a un pluriel, `frPast` et `frPres` pour un verbe sans `pc`, `root`, `type`, `note` si utile, `plural` (pluriel, affiché sur la fiche), `noPoss: true` pour un nom à ne pas mettre au possessif dans les exercices (« ma mort », « ma fois »), et `added` à la date de publication (par exemple `"2026-11-04T08:00:00+01:00"`). Les noms en « un/une … » sans `noPoss` servent aux exercices de possessifs et de prépositions. Pour un verbe, ajouter aussi :
   - `pc` : passé composé par personne ;
   - `pres` : la forme « il » au présent, avec la voyelle de la 3e lettre donnée par le professeur ;
   - `pr` : traductions pour `3m 3f 2m 2f 1 1p` ;
   - `trans` : vrai s'il prend un complément.
   Si le mot est déjà dans `lexique.json` (mots à toucher), mettre `"classe": "<id>"` sur sa ligne : il quitte les listes personnelles.
3. **Les compléments** : ajouter dans `grammar.json` → `traduction.objets` les compléments qui ont du sens avec le verbe, et dans `traduction.sujets` les noms qui peuvent faire l'action. Ils servent aux phrases générées.
4. **`grammar.json`** :
   - leçons : blocs `h`, `text`, `note`, `rows`, `conj`, `svo`… Mettre `"section": "conjugaison"` pour une leçon de conjugaison et `added` sur les nouveaux titres ;
   - un texte à savoir par cœur : bloc `arlines` avec `listen`, un `audio` par ligne et les `mots` à toucher ; les mots hors programme vont dans `lexique.json` (voir `docs/contenu/formats.md`) ;
   - liste `retenir` avec le numéro de `week` (elle sert aussi à la feuille blanche) ;
   - `rules` : questions sur les règles (`lesson`, `q`, `a`, `wrong`, `why`, `ar`, `num` pour le passé).
5. **`devoirs.json`** : nouvel `id`, date `pour` (le lundi suivant, 19 h) et `items`. **Pour chaque passage du Coran donné en devoir** : l'ajouter avec `tools/coran.mjs`, puis la traduction et le sens des mots avec `tools/traduire.mjs`, puis les fiches des mots nouveaux (`docs/pratique/coran.md`), puis mettre le lien `#coran-<id>` (il apparaît alors dans « À préparer »).
6. **Audio** (voir `docs/audio/voix.md`). Chaque chemin `audio/...` cité dans les JSON doit exister.
7. **Version** : augmenter `APP_VERSION` (`app.js`) et `VERSION` (`sw.js`) ; ajouter tout nouveau fichier à `SHELL_FILES` ; lancer `node tools/empreintes.mjs` (réécrit `assets.json`, sinon un son corrigé n'est pas repris par les téléphones).
8. **Vérifier** :
   - `node tools/tests/check.mjs` doit afficher « Tout est bon. » (et `erreurs.mjs` si on touche aux exercices, `ecoute.mjs` si on touche à `ecoute/`, `mots.mjs` si on touche au lexique ou aux mots à toucher) ;
   - regarder les nouveaux écrans à 360-390 px de large, en thème clair et sombre (captures Playwright) ;
   - contrôler l'affichage de l'arabe dans le texte français.
9. **Documentation** : compléter `docs/contenu/programme.md` (ce que la classe a vu), `docs/suivi/etat.md`, et la page concernée si le fonctionnement change.
10. **Publier** : compétence `publier`.
11. **Répondre à Sammy** :
    - les règles expliquées ;
    - les corrections ;
    - ce qui a changé dans l'app ;
    - les questions éventuelles, peu nombreuses.

## Avant de rendre la main

- Faire relire l'arabe nouveau par l'agent `relecteur-arabe`.
- Une semaine de lecture ou d'écriture seulement : mettre à jour `devoirs.json`, sans créer de fiche.
- Vacances ou cours annulé : `NO_CLASS_MONDAYS` (`app.js`) et `sauf` (`tools/campagnes.json`), ensemble.
