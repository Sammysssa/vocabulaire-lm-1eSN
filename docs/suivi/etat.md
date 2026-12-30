# Où on en est

À lire en premier dans une nouvelle session. À mettre à jour avant une compression, une pause ou une nouvelle version.

## En ligne

- Version **1.24.0** (30 décembre 2026), `sw.js` v51 : nouveau design avec grandes photos et gros chiffres (voir `docs/app/ecrans.md`). Elle contient la 1.23.4 (devoirs cochés sur tous les appareils). Programme jusqu'à la semaine 11 (rentrée du 4 janvier).
- Prochain cours : **lundi 4 janvier 2027**, 19 h. Devoirs en ligne dans `devoirs.json`.

## En cours

- **Voyelles longues dans l'app (30 décembre)** : 199 sons refaits sur la branche `claude/project-thread-k02hbe`, tests passés, **pas publiés : attendre le oui de Sammy après écoute**. Ensuite : compétence `publier` (versions, empreintes, tests, push sur `main`). Détail dans `docs/audio/voix.md`.
- Rien en plan. Passage de la conversation Claude à **Claude Code** le 30 décembre 2026 : voir `docs/app/claude-code.md`.
- Podcast de révision pour la route (demande de Sammy, 26 décembre) : refait le 27 en cinq épisodes plus lents, livrés à Sammy seulement, pas dans l'app. Voir `docs/audio/podcast.md`. Les sons arabes (`podcast-sons-arabes.zip`) sont dans le dossier iCloud de Sammy, archive contrôlée le 30 décembre : `arabe.json` et 182 sons, rien ne manque.

## Questions en attente pour Sammy

- Devoirs cochés (1.23.4) : à confirmer sur son téléphone et son ordinateur, les deux à jour. Testé sur appareils simulés seulement.
- Son de مَسَحَا (conjugueur) : le « â » final est-il assez long ? Demandé le 29 décembre.
- Audio des formes touchées dans le hadith et le texte 1 (تَشْهَدَ…) : pas fait, signalé à Sammy le 29 décembre.
- Supprimer l'ancienne copie `vocabulaire-arabe/` ?
- Voix SILMA : Sammy n'a pas noté la page d'écoute, il a dit « Go pour la suite » (18 décembre). Il reste 33 sons en ancienne voix ; s'il entend un son faux, le refaire avec d'autres graines (`--k0`, `--seed0`) ou le remettre muet.
- Texte 1 d'Atalamou 3 : l'école est d'accord (Sammy, 23 décembre). Choix fait pour lui : fichier chiffré avec un code de classe plutôt que Firestore (pas de règles à changer, marche hors connexion, pas de lecture facturée). Connexion obligatoire en plus du code depuis la 1.20.1, contrôlée par l'app et non par le serveur. Page privée de Sammy : artefact « Texte 1 : lecture », avec un onglet **Traduire** (23 décembre) : il écrit sa traduction phrase par phrase, Claude la corrige sur son propre compte (indices d'abord, réponses sur demande). C'est volontairement hors de l'app : une correction par IA n'y est pas possible sans clé ni coût. Lui proposer la même chose pour chaque nouveau texte. Lecture suivie avec SILMA : une phrase par prise, vitesse 0,88, fins de phrase à la pause (soukoun), formules ﷺ et رضي الله عنه écrites en entier.
- **À tester par Sammy sur un vrai iPhone** : ouverture, son en mode avion, premier accueil, lecture des textes, et surtout « Réciter » (micro, vitesse, chaleur du téléphone, avec sa propre voix). Tout a été vérifié sur téléphone simulé seulement.
- Vocabulaire de 2e année : Sammy envoie les photos (colonnes de droite et de gauche). Ne pas extraire les données de l'appli Madrassah de Mehdi Kermad sans son accord.
- Voyelles longues : page d'écoute avant / après (12 exemples) envoyée le 30 décembre. Publier ?
- (Pour Claude) au prochain changement de `ecoute/suivi.js`, corriger le commentaire de `seuils()` : les mesures sont dans `docs/pratique/reciter.md`, plus dans le README.
- « Réciter » sur les sourates des devoirs : proposé le 23 décembre, sans réponse pour l'instant.
