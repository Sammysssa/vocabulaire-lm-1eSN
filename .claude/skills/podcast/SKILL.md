---
name: podcast
description: Fabrique un podcast audio de révision d'arabe (cours, puis questions avec un silence pour répondre et la réponse) à partir du programme de la classe. À utiliser quand Sammy demande un podcast, un audio de révision ou de quoi réviser en voiture.
---

# Faire un podcast de révision

Outils et réglages : `docs/audio/podcast.md`. Modèle à copier : `tools/podcast/script_construction.py`.

1. **Cadrer** : durée du trajet, notions voulues, ce que la classe a vu (`docs/contenu/programme.md`). Un épisode par trajet.
2. **Écrire** `tools/podcast/script_<nom>.py`. Règles d'écriture pour l'oreille :
   - parler des **sons** (« ta », « ti », « tou »), jamais de la forme des lettres ;
   - un point de cours court, écouter et répéter, puis des questions ; finir par un mélange ;
   - préciser la personne (« à un garçon », « à une fille », « à deux ») : sans cela la réponse est ambiguë ;
   - 7 s pour un mot, 10 à 12 s pour une phrase ; réponse, puis **comment on la fabrique**, puis la réponse encore deux fois ;
   - une notion par épisode, 15 à 20 minutes ;
   - les terminaisons dites par la voix arabe (`DECOUPES`), pas par la voix française ;
   - seulement du vocabulaire vu ; en voiture, rien à toucher et rien à regarder.
3. **Vérifier l'arabe** du script (agent `relecteur-arabe`) avant d'enregistrer.
4. **Sons arabes** : reprendre ceux de l'app (`audio/`), enregistrer seulement ce qui manque avec SILMA (deux ou trois prises), garder la meilleure avec `tools/silma/fins.mjs`. SILMA et la voix française en même temps se gênent : l'un après l'autre.
5. **Durée des voyelles** : `tools/podcast/longueurs.py`, puis **voix française**, contrôle, montage : `tools/podcast/monter.py` (`voix`, `ecoute`, `son`). Ordre exact dans `docs/audio/podcast.md`.
6. **Contrôler le montage** : durées, chapitres, silences avant chaque réponse, niveau sonore.
7. **Livrer** les MP3 à Sammy. Ne pas les mettre dans le dépôt sans son accord, et ne jamais y mettre un texte du livre.
