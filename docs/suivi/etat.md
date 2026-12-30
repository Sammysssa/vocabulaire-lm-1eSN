# Où on en est

À lire en premier dans une nouvelle session. À mettre à jour avant une compression, une pause ou une nouvelle version.

## En ligne

- Version **1.27.1** (30 décembre 2026), `sw.js` v58 : le texte du livre était invisible dans « Écouter » depuis la 1.24.0, corrigé. Avant : 1.27.0, dans le bilan de « Réciter », écouter le mot juste puis le sien. Avant : 1.26.0, un exemple du Coran sous chaque signe d'arrêt (voir `docs/pratique/coran.md`). Avant : 1.25.1, un verset par ligne et défilement automatique dans « Réciter ». Avant : 1.25.0, « Réciter » sur les sourates des devoirs (voir `docs/pratique/reciter.md`). Avant : 1.24.2, voyelles longues allongées sur 199 sons (1.24.1), puis 13 mots réenregistrés (voir `docs/audio/voix.md`), sur la base de la 1.24.0, nouveau design avec grandes photos et gros chiffres (voir `docs/app/ecrans.md`). Elle contient la 1.23.4 (devoirs cochés sur tous les appareils). Programme jusqu'à la semaine 11 (rentrée du 4 janvier).
- Prochain cours : **lundi 4 janvier 2027**, 19 h. Devoirs en ligne dans `devoirs.json`.

## En cours

- Rien en plan. Passage de la conversation Claude à **Claude Code** le 30 décembre 2026 : voir `docs/app/claude-code.md`.
- Podcast de révision pour la route (demande de Sammy, 26 décembre) : refait le 27 en cinq épisodes plus lents, livrés à Sammy seulement, pas dans l'app. Voir `docs/audio/podcast.md`. Les sons arabes (`podcast-sons-arabes.zip`) sont dans le dossier iCloud de Sammy, archive contrôlée le 30 décembre : `arabe.json` et 182 sons, rien ne manque.

## Questions en attente pour Sammy

- Exemples des signes d'arrêt (1.26) : faire confirmer par le Moualim les explications de sens (10:65, 16:32, 2:2) et l'absence du signe لا dans l'édition récente du mushaf.
- Devoirs cochés (1.23.4) : à confirmer sur son téléphone et son ordinateur, les deux à jour. Testé sur appareils simulés seulement.
- Son de مَسَحَا (conjugueur) : le « â » final est-il assez long ? Demandé le 29 décembre.
- Audio des formes touchées dans le hadith et le texte 1 (تَشْهَدَ…) : pas fait, signalé à Sammy le 29 décembre.
- Voix SILMA : Sammy n'a pas noté la page d'écoute, il a dit « Go pour la suite » (18 décembre). Il reste 33 sons en ancienne voix ; s'il entend un son faux, le refaire avec d'autres graines (`--k0`, `--seed0`) ou le remettre muet.
- Texte 1 d'Atalamou 3 : l'école est d'accord (Sammy, 23 décembre). Choix fait pour lui : fichier chiffré avec un code de classe plutôt que Firestore (pas de règles à changer, marche hors connexion, pas de lecture facturée). Connexion obligatoire en plus du code depuis la 1.20.1, contrôlée par l'app et non par le serveur. Page privée de Sammy : artefact « Texte 1 : lecture », avec un onglet **Traduire** (23 décembre) : il écrit sa traduction phrase par phrase, Claude la corrige sur son propre compte (indices d'abord, réponses sur demande). C'est volontairement hors de l'app : une correction par IA n'y est pas possible sans clé ni coût. Lui proposer la même chose pour chaque nouveau texte. Lecture suivie avec SILMA : une phrase par prise, vitesse 0,88, fins de phrase à la pause (soukoun), formules ﷺ et رضي الله عنه écrites en entier.
- **À tester par Sammy sur un vrai iPhone** : ouverture, son en mode avion, premier accueil, lecture des textes, et surtout « Réciter » (micro, vitesse, chaleur du téléphone, avec sa propre voix). Tout a été vérifié sur téléphone simulé seulement.
- Vocabulaire de 2e année : Sammy envoie les photos (colonnes de droite et de gauche). Ne pas extraire les données de l'appli Madrassah de Mehdi Kermad sans son accord.
- **« Réciter »** : essayé par Sammy sur iPhone le 30 décembre (texte 1, sourates). À confirmer avec lui : « Mot juste » et « Ma voix » (1.27) sont-ils bien coupés, et les mots signalés sont-ils de vraies fautes ? Testé seulement avec des enregistrements et un micro simulé.
