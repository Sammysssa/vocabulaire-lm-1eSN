# Les textes du livre

Dans Pratique, « Les textes du livre » fait écouter un texte phrase par phrase (enchaîner, répéter, boucle, trois vitesses), le fait comprendre (traduction, sens de chaque mot quand on le touche ; en bleu, ceux de la classe), écoute l'élève le lire (« Réciter »), puis le fait lire au chrono. Lien direct : `#lecture` ou `#lecture-<id>`.

Le site et le dépôt sont publics, et ces textes viennent du livre : ils sont **chiffrés**. `lecture.json` ne contient que les titres, et `lecture/<id>.bin` (texte et sons) ne s'ouvre qu'avec le **code de classe**. L'app demande aussi d'**être connecté**. L'élève tape le code une fois, ou touche le lien d'invitation `…/#classe-XXXXX-XXXXX` (s'il n'est pas connecté, le code attend la connexion) ; l'accès est rangé dans son compte (`profile.classe`) et le suit sur tous ses appareils, y compris de Safari à l'app installée sur iPhone. La connexion est vérifiée par l'app, pas par le serveur : la vraie protection du fichier reste le chiffrement, donc le code.

- **Ne mets jamais dans le dépôt** le code, ni le dossier source (texte en clair et sons).
- Ajouter un texte : préparer un dossier hors du dépôt (`texte.json`, puis un son par phrase `p01.mp3`, `p02.mp3`…), lancer `CODE=XXXXX-XXXXX node tools/lecture.mjs <dossier>`, puis `node tools/empreintes.mjs`.
- Dans `texte.json`, chaque phrase est découpée dans `m` : `[forme, base, sens ici, id, remarque facultative]` pour un mot (`id` dans `words.json` ou `lexique.json`), `{ "f", "s" }` pour une formule (ﷺ). Expliquer **tous** les mots, et ajouter au lexique ceux qui n'y sont pas. Le lexique est public : seulement des mots isolés, jamais une phrase du livre.
- Le son des mots touchés : dans le même dossier, `mots.json` (`{ "forme écrite": "m01.mp4" }`) et les sons. Seulement les formes que `sonDe` ne connaît pas déjà. `mots.mjs`, lancé avec `CODE`, vérifie que chaque mot du texte a un son.
- Retrouver un texte pour le corriger : `CODE=XXXXX-XXXXX node tools/lecture.mjs --ouvrir a3-t1 <dossier de sortie>`.
- Le code protège autant que ceux qui le connaissent : si un élève le partage, il faut le changer (mode d'emploi en tête du script).

## Côté code

- **textes du livre** (Pratique, `renderLecture`, objet `LEC`) : Écouter, Comprendre, Chrono ; chiffrés, ouverts à un élève **connecté** (demande de Sammy, `lecSigned`) avec le code de classe ou le lien `#classe-<code>` ; la clé suit le compte (`profile.classe`). Premier texte : `a3-t1` ;
