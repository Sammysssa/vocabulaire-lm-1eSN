---
name: publier
description: Met en ligne une nouvelle version de l'app Révisions La Madrassa (numéros de version, empreintes, tests, commit, push, contrôle du site). À utiliser avant tout push sur main qui touche au site.
---

# Publier une version

Pousser sur `main` publie aussitôt pour toute la classe. Suivre l'ordre.

1. **Version** : augmenter `APP_VERSION` (haut de `app.js`) et `VERSION` (haut de `sw.js`). Sans nouvelle `VERSION`, les élèves gardent l'ancienne app. Un nouveau fichier du site va dans `SHELL_FILES` (`sw.js`).
2. **Empreintes** : `node tools/empreintes.mjs` (réécrit `assets.json`, sinon un son corrigé n'est pas repris).
3. **Tests** :
   - toujours : `node tools/tests/check.mjs`, qui doit afficher « Tout est bon. » (première fois : `npm install --no-save playwright` puis `npx playwright install chromium`, ou la variable `CHROMIUM` avec le chemin d'un navigateur déjà installé) ;
   - exercices ou erreurs de grammaire modifiés : `node tools/tests/erreurs.mjs` ;
   - `cloud.js` ou `Cloud` modifiés : `node tools/tests/sync.mjs` ;
   - `ecoute/` modifié : `node tools/tests/ecoute.mjs`.
4. **Regarder** les écrans changés à 360 et 390 px de large, en clair et en sombre.
5. **Relire ce qui part** : `git status` et `git diff --stat`. Pas de code de classe, pas de texte du livre en clair, pas de clé Firebase.
6. **Commit** en français (« Version 1.23.0 : ce qui change pour l'élève »), puis push sur `main`.
7. **Contrôler le site** une à deux minutes après : https://sammysssa.github.io/vocabulaire-lm-1eSN/ doit servir la nouvelle version (`curl -s …/sw.js | head`).
8. **Noter** : version dans `docs/suivi/etat.md`, décisions dans `docs/suivi/journal.md`.

Une modification de documentation seule (`docs/`, `CLAUDE.md`, `.claude/`, `tools/podcast/`) ne demande ni nouvelle version, ni empreintes.
