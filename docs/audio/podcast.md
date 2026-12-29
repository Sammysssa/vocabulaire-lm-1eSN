# Les podcasts de révision

Des épisodes à écouter en voiture : un point de cours, puis une question en français, un silence pour répondre à voix haute, la réponse, et **comment on la fabrique**. Procédure : compétence `podcast`.

## Ce que Sammy a demandé après la première version (27 décembre 2026)

- **Plus lent** : dans les explications comme dans les questions. Il écoute en conduisant.
- **Voix moins robotiques.**
- **Voyelles longues audibles** : on doit entendre la différence entre « nous » (كَتَبْنَا) et « elles » (كَتَبْنَ).
- **La construction avant tout** : après chaque réponse, refaire le chemin (la base, ce qu'on enlève, ce qu'on ajoute), et faire réviser ces étapes elles-mêmes. Quand il se trompe, il doit savoir pourquoi.

Une confusion fréquente, à travailler : « je » au passé, c'est ـتُ (kataba perd sa dernière voyelle : katab + tou), et non « ta », qui est « tu » à un garçon.

## Les fichiers

- `tools/podcast/script_construction.py` : le texte, un épisode par notion. Petit langage : `ch` chapitre, `fr`, `ar`, `rep` écouter et répéter, `q` question avec son « pourquoi », `guide` réponse fabriquée en trois petites questions, `v` arabe vers le français, `p` silence.
- `tools/podcast/longueurs.py` : règle la durée des voyelles arabes.
- `tools/podcast/monter.py` : `voix` (français), `ecoute` (Whisper réécoute, les phrases mal comprises sont redites), `son` (montage MP3 avec chapitres). Un numéro à la fin limite aux épisodes voulus : `… son 1,3`.
- Le dossier de travail (voix, prises, MP3) reste **hors du dépôt**.

## La chaîne, dans l'ordre

1. Lister les textes arabes du script. Reprendre les sons de l'app, enregistrer le reste avec SILMA (`docs/audio/voix.md`), choisir les prises avec `tools/silma/fins.mjs`. Certaines prises sortent muettes : les refaire avec une autre graine (`--k0 1`).
2. `arabe-brut.json` (texte → prise) et `decoupes.json` (la table `DECOUPES` du script : les terminaisons seules, comme ـتُ, coupées dans un mot).
3. `python tools/podcast/longueurs.py <dossier>`, puis `node tools/silma/fins.mjs <dossier>/finales.json`.
4. Si `fins.mjs` entend moins bien un son réglé que la prise d'origine, l'alignement s'est trompé : `longueurs.py <dossier> "mot|mot"` ralentit alors tout le mot, sans toucher aux proportions.
5. `python tools/podcast/monter.py script_construction <dossier> voix`, puis `ecoute`, encore `voix` et `ecoute` pour les phrases redites, puis `son`.

Ne pas lancer SILMA en même temps qu'une autre étape : sur deux cœurs, tout devient dix fois plus lent.

## Les voix et les réglages

- **Français** : Supertonic 3 (modèle sous licence OpenRAIL-M), voix `M1`, vitesse 0,92 : environ 15 lettres par seconde, contre 17,5 dans la première version. Netteté mesurée par Whisper sur 44 phrases très courtes : 92 %, contre 85 % pour Kokoro et 55 à 70 % pour Pocket TTS.
- **Arabe** : SILMA, puis réglage des durées. Mesuré sur les sons d'origine : 140 ms pour une voyelle longue, 65 ms pour une brève, et parfois 60 ms seulement pour une longue. Après réglage : environ 325 ms et 75 ms. Une brève en fin de mot traînait jusqu'à 240 ms et sonnait longue : elle est coupée en douceur.
- Essayée et écartée pour l'arabe : Nabra-82M, consonnes trop floues. Elle sert seulement de repère pour situer chaque son.
- Temps de réponse : 7 s pour un mot, 10 à 12 s pour une phrase. `TEMPO` dans le script allonge tous les silences d'un coup.

## Épisodes faits

| Date | Script | Contenu |
|---|---|---|
| 27 décembre 2026 | `script_construction.py` | 1 Le passé, 2 Les possessifs, 3 Le présent, 4 La phrase, 5 Le vocabulaire du tableau 1 (remonté le 29 décembre avec فِي حِجْرٍ) |
| 26 décembre 2026 | (dans l'historique git) `script_rentree.py` | Première version, aller, retour, bonus : jugée trop rapide |
