# Les podcasts de révision

Des épisodes à écouter en voiture : un point de cours, puis une question en français, un silence pour répondre à voix haute, et la réponse deux fois. Procédure : compétence `podcast`.

## Les fichiers

- `tools/podcast/script_<nom>.py` : le texte de chaque épisode, dans un petit langage (`ch` chapitre, `fr` voix française, `ar` arabe, `rep` écouter et répéter, `q` question vers l'arabe, `v` arabe vers le français, `p` silence).
- `tools/podcast/monter.py` : `voix` (français), `ecoute` (Whisper réécoute chaque phrase française), `son` (montage MP3 avec chapitres).
- Le dossier de travail (voix, prises, MP3) reste **hors du dépôt**.

## Les voix

- **Français** : Kokoro-82M (Apache-2.0), voix `ff_siwis`, plus rapide que le temps réel sans carte graphique ; installation en tête de `monter.py`. Essayée et écartée le 26 décembre : Pocket TTS (Kyutai), agréable sur une longue phrase mais peu nette sur une question de deux mots (« Il mange ? ») : 55 à 70 % de lettres reconnues par Whisper sur les 44 phrases les plus courtes, contre 85 % pour Kokoro.
- Whisper se trompe sur les homophones et les phrases d'une seconde (« une mère », « une mer ») : lire sa liste, ne pas viser 100 %.
- **Arabe** : les sons de l'app quand ils existent et sont en voix SILMA, sinon de nouvelles prises, triées avec `tools/silma/fins.mjs` (`docs/audio/voix.md`). `arabe.json`, dans le dossier de travail, relie chaque texte vocalisé à son fichier.

## Réglages du montage

- Chaque son est débarrassé de ses silences puis mis au même niveau, pour que le français et l'arabe s'entendent pareil en voiture ; l'épisode est ensuite réglé à -15 LUFS.
- Petit signal sonore au début du temps de réponse. Silences dans `q`, `v` et `rep` (`monter.py`), modifiables question par question dans le script.

## Épisodes faits

| Date | Script | Contenu |
|---|---|---|
| 26 décembre 2026 | `script_rentree.py` | Aller (19 min) : passé et possessifs. Retour (21 min) : présent et phrase. Bonus (9 min) : vocabulaire du tableau 1 d'Atalamou 3. |
