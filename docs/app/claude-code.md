# Travailler sur l'app avec Claude Code

À lire dans une session neuve, sur une nouvelle machine, ou quand un outil manque.

## Dans le cloud ou sur le PC

- **Cloud** (claude.ai/code ou l'onglet Code de l'app Claude) : rien à installer, marche aussi depuis le téléphone. La machine est neuve à chaque session. Par défaut, le travail part sur une branche : ici, une version n'est en ligne qu'une fois **sur `main`**.
- **PC** (VS Code ou l'onglet Code de l'app de bureau) : à préférer pour les sons, car la voix SILMA (environ 7 Go) reste installée.

Une seule session à la fois modifie le dépôt. Toujours commencer par `git pull`, finir par un push.

## Réseau d'une session cloud

L'accès « Limited » laisse passer npm, pip et GitHub. À ajouter dans les domaines autorisés de l'environnement :

- `huggingface.co`, `*.huggingface.co`, `*.hf.co` : voix SILMA et modèles ;
- `sammysssa.github.io` : contrôler le site après une publication ;
- `everyayah.com` : récitations du Coran dans les tests (facultatif, les tests passent sans).

## Ce qu'il faut installer, selon la tâche

| Tâche | Commande |
|---|---|
| Tests (`tools/tests/`) | `npm install --no-save playwright` puis `npx playwright install chromium` |
| Juger un son (`fins.mjs`, `finir.py`) | `npm install --no-save onnxruntime-node`, et `ffmpeg` |
| Voix arabe | en-tête de `tools/silma/gen.py` |
| Voyelles longues, podcast | en-têtes de `tools/podcast/longueurs.py` et `monter.py` |

`npm install --no-save` retire ce qui était déjà là : pour avoir les deux, `npm install --no-save playwright onnxruntime-node`. Si le navigateur ne se télécharge pas, donner le chemin d'un Chromium déjà installé dans la variable `CHROMIUM`.

**Sous Windows** : `$env:PYTHONUTF8=1` avant de lancer un script Python, sinon l'arabe est mal lu. `.gitattributes` garde les fins de ligne Unix : ne pas le retirer, les empreintes d'`assets.json` en dépendent.

## Ce qui n'est pas dans le dépôt

- **Le code de classe** : le demander à Sammy. Le passer dans la variable `CODE`, sans l'écrire dans un fichier ni dans un commit.
- **Le texte du livre en clair** : `node tools/lecture.mjs --ouvrir a3-t1 <dossier hors du dépôt>`, avec `CODE`, le redonne en entier, sons compris.
- **Les sons du podcast** : Sammy a l'archive `podcast-sons-arabes.zip` (30 décembre 2026) dans son dossier iCloud. La décompresser dans le dossier de travail : `arabe.json` et `ar/` suffisent à `monter.py`, qui refait la voix française.
- **La clé Firebase** : seulement dans le secret GitHub `FIREBASE_SERVICE_ACCOUNT`, jamais nécessaire pour travailler.
