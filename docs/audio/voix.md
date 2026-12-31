# La voix arabe

- **Voix principale depuis le 19 décembre 2026 : SILMA TTS** (validée par Sammy), scripts dans `tools/silma/` :
  - `python tools/silma/gen.py <prises> <éléments.json> --takes 2` : éléments `[{"id", "say", "person"?, "check"?}]`, une prise ≈ 17 à 25 s sur 2 cœurs ; `--k0 2 --seed0 1010` pour des prises de plus avec d'autres graines (une graine donnée redonne la même prise) ;
  - `python tools/silma/pick.py <prises> <éléments.json> <sortie>` (avec `PYTHONPATH=tools`) : Whisper note chaque prise comme `best_of.py`, saute les prises muettes, pénalise une fin coupée, encode en AAC ;
  - `python tools/silma/finir.py <prises> <éléments.json> <travail>` : **la voie normale depuis le 29 décembre**. Choisit la prise avec `fins.mjs`, allonge les voyelles longues, encode, réécoute, et signale « À VOIR » ce qui reste douteux. `pick.py` (Whisper) sert de second avis ;
  - installation et accès réseau : en-tête de `gen.py` (Python 3.12 avec uv ; huggingface.co autorisé dans les paramètres de l'organisation Volta Groupe).
- Réglages importants de `gen.py` :
  - **voyelle finale gardée** : SILMA remplace par défaut la dernière voyelle par un soukoun (prononciation de pause), ce qui rendait كَتَبْتُ, كَتَبْتَ et كَتَبْتِ identiques ; `normalize_last_word` est neutralisé ;
  - **vitesse 0,75** : sinon le tanwîn final (كِتَابٌ, أُمٌّ) est coupé, et c'est plus clair pour apprendre ;
  - référence = 4,8 premières secondes de la voix de la démo + 0,3 s de silence (`tools/silma/ref.wav`), passée sans le prétraitement de SILMA (qui ajoute 1 s de silence et coupe la fin des mots isolés) ;
  - textes déjà vocalisés : `force_tashkeel=False`, pas de normaliseur ; pour un tanwîn, `check` écrit comme on l'entend (`ولدن`).
- Règle de remplacement (`tools/silma/apply.py`) : note ≥ 0,86 → nouvelle voix ; sinon, s'il existait un audio, la nouvelle voix doit faire au moins aussi bien que l'ancienne réécoutée par Whisper ; une case muette ne prend la nouvelle voix qu'à 0,67 pour un mot isolé, 0,86 pour une forme conjuguée.
- **Plus aucun son utilisé en ancienne voix depuis le 30 décembre** (1.28.0). Méthode : 2 à 5 prises (`--nfe 16`), plusieurs réglages de `longueurs.py` par prise (complet, longues seulement, fin coupée), puis `fins.mjs` avec deux conditions : longue d'au moins 220 ms et voyelle finale entendue. Whisper en second avis, surtout pour le « n » du tanwîn que `fins.mjs` n'entend pas. Écrire إِلَاهَ fait bien dire إِلٰهَ. Écrire التَّاجِرَا puis couper la fin (`finir` de `longueurs.py`) donne un bon التَّاجِرَ, que SILMA dit mal tel quel. Pas plus de trois générations en parallèle dans le cloud (mémoire).
- Résultat du 19 décembre : 256 sons refaits avec SILMA, 33 gardaient l'ancienne voix Piper (surtout le duel : كَتَبَا, سَجَدَتَا… entendus sans le ā final par Whisper ; et بَخِلَ, entendu avec ح), 8 cases du conjugueur restent muettes : جَلَسَتَا, مَسَحَا, مَسَحَتَا, بَخِلَتْ, بَخِلْتُ, بَخِلْنَ, بَخِلْتُمْ, بَخِلْتُنَّ. Les verbes du tableau 1 ont maintenant un son pour le passé (`audio`) et un pour le présent (`presAudio`) ; leur champ `say` (qui disait les deux) a été retiré. Le 20 décembre, les 6 pluriels ont reçu leur son (`pluralAudio`, `audio/<id>-pl.mp4`) : **chaque mot à deux formes doit avoir deux sons**, à vérifier à chaque nouveau mot (une forme sans son = remarque de Sammy).
- Ancienne voix, en secours : **Piper « miro V2 »** (`tools/generate_audio.py`, `tools/best_of.py`). Prérequis : `espeak-ng`, `ffmpeg`, `pip install onnx onnxruntime soundfile numpy sherpa-onnx`. Champ `say` quand la prononciation doit différer de l'écriture pour cette voix (`دِيكُنْ`, `نَبِيْيُنْ`) ; SILMA lit `ar`. Défauts connus de Piper : ر entendu ل, voyelle avant une chadda perdue, tanwîn mal lu, تْ final avalé, ث entendu « s ».
- Conjugueur : l'audio de chaque case est dans `grammar.json` → `conjugueur.audio` ; pour « il » au passé, c'est l'audio du mot. **Mieux vaut une case muette qu'une prononciation fausse.**
- **Plus rien n'est muet depuis le 29 décembre 2026** (demande de Sammy, « ajoute l'audio partout ») : `check.mjs` refuse un mot, une case de tableau, un signe ou une phrase de leçon sans son. Les 8 cases du conjugueur restées muettes le 19 décembre ont été refaites : c'était Whisper qui confondait خ et ح, `fins.mjs` les distingue.
- Un mot trop court sort mal tout seul (آتَى, وَ, فَ, une terminaison comme ـهُ) : le faire dire dans un groupe (هُوَ آتَى) ou en long (وَا), puis couper. `fins.mjs` n'entend presque rien sous 0,4 s : le juger collé à un autre mot (وَ + دَرَسَ).
- Encore sans son : une partie des phrases fabriquées par l'exercice « Nouvelles phrases » (plusieurs milliers de combinaisons). `sonDe(ar)` leur donne le son existant quand il y en a un, environ une fois sur deux.

Pour les phrases et les formes conjuguées, `tools/best_of.py` fait plusieurs prises de prononciation et garde la plus claire grâce à la reconnaissance vocale (mode d'emploi en tête du script).

## Voyelles longues et brèves

Sammy, 27 décembre : on n'entend pas la différence entre une voyelle prolongée et une autre. La mesure lui donne raison, y compris pour les sons de l'app : une longue y dure souvent 100 à 150 ms, une brève 70 ms. `tools/podcast/longueurs.py` corrige cela sans réenregistrer (voir `docs/audio/podcast.md`). Appliqué au podcast le 27 décembre, à l'app le 30 (1.24.1), après écoute de Sammy.

- 182 mots et phrases (199 fichiers) : 94 repris du podcast, 88 réglés depuis le son de l'app. Longue médiane : 150 ms avant, 320 ms après.
- Quand le réglage complet abîmait un son, deux variantes ont souvent mieux marché : étirer seulement les voyelles longues, ou ralentir tout le mot (1,3 à 1,6).
- `fins.mjs` varie d'une écoute à l'autre selon le silence au début : comparer la moyenne de trois décalages (0, 35, 70 ms) avant de trancher.
- Les leçons `g-huma-…`, `g-hunna-…`, `g-nahnu-…` disent le pronom avant le verbe : donner le texte complet à `longueurs.py`.
- Son actuel gardé, car aucune version n'était mieux entendue : بَلَدٌ، تَاجِرٌ، أَدَبٌ، صِغَارٌ، وَلَدٌ، مَعَ، أَحَبَّ، يُعَلِّمُ، مِنْ هُنَا وَهُنَاكَ، كَثِيرٌ، كُلُّ شَيْءٍ، سَبِيلٌ، أَبْنَاءٌ، دُرُوسٌ، سَرِيرٌ، أَكَلَتْ، بَخِلْنَ، بَخِلَ التَّاجِرُ، كَتَبَ كَاتِبٌ دَرْسًا، وَفَاةٌ، صَحْفَةٌ، الْإِسْلَامُ، مَرَّةٌ، صَلَاةٌ، لَبِسْتُ لِبَاسًا، بِكِتَابٍ, et la première ligne du hadith. Ceux qui ont une voyelle longue ont été réenregistrés le 30 décembre (6 prises, `--nfe 16`, `--seed0 2000`), 13 sons en ligne depuis la 1.24.2 après écoute de Sammy ; مِنْ هُنَا وَهُنَاكَ, لَبِسْتُ لِبَاسًا et le hadith gardent le leur, assez long.

## Contrôler la voyelle finale

Whisper écrit sans voyelles : il ne voit pas si كَتَبْتَ est dit « katabta » ou « katabt ». `node tools/silma/fins.mjs <prises.json>` s'en charge avec le modèle de « Réciter » : ce qui est entendu, l'écart avec une autre voyelle, l'écart avec aucune voyelle, et la meilleure prise.

- Mesuré le 26 décembre sur les sons du podcast : une vingtaine de sons de l'app ont une fin faible ou peu nette, dont كَتَبَ, جَلَسْتَ, جَلَسْتُ, كِتَابُكِ, سَجَدْتِ, مَاتَ, أُمٌّ, دَارٌ, كَسَرْتُ et la phrase أَكَلَ التَّاجِرُ الدَّجَاجَةَ. De nouvelles prises (`--k0 1 --takes 2`) sont nettement meilleures. Elles servent dans le podcast, et dans l'app depuis la 1.24.1.
- Limite : ce modèle s'attend à une pause en fin de mot. Il classe bien les prises entre elles, mais une note faible ne prouve pas à elle seule qu'un son est faux, surtout pour un tanwîn.
- **Vérifier après l'encodage, pas seulement avant** (29 décembre) : `loudnorm` et `silenceremove` (dans `pick.py`) rognaient des voyelles finales faibles et le « n » du tanwîn, dont celui de فِي حِجْرٍ. Pour les sons du hadith et du lexique : gain fixe, coupe à 52 dB sous la crête, 50 ms gardées après la fin. Refaire passer les `.mp4` dans `fins.mjs`.
