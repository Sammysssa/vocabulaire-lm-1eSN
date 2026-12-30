# Pièges d'affichage de l'arabe

À lire avant d'afficher de l'arabe dans l'app (`app.js`, `style.css`).

- Dans un texte français, toujours passer par `arWrap()` (isole chaque passage arabe dans un `<bdi>`). Si on utilise `esc()` seul, une racine comme « ك ت ب » s'affiche à l'envers.
- **Phrase à trou** : ne pas écrire « Complète : وَتَحُجَّ … إِنِ » dans `q` (le « … » passait du mauvais côté, signalé par Sammy le 30 décembre). Dans une question de `rules`, mettre la phrase arabe dans `phrase`, avec « … » à la place du mot ; `q` pose la question en français. L'app affiche la phrase en grand, avec une case « ؟ » remplie par la réponse. Ailleurs, `arWrap()` garde désormais le « … » avec l'arabe.
- Éviter la virgule latine ou « : » entre deux passages arabes dans une même phrase (l'ordre peut s'inverser) : écrire « et » ou « mais », ou reformuler.
- Les couleurs à l'intérieur d'un mot utilisent des liaisons invisibles (`splitHtml`, `JOINS_NEXT`) : passer par ces fonctions plutôt que des `<span>` nus.
- La ligature **لا** ne doit jamais être coupée entre deux `<span>` (sinon lam et alif s'affichent séparés) : `splitHtml` s'en charge (`keepLamAlif`), le ل prend alors la couleur de l'alif.
- Les intitulés français longs des tableaux (interlocuteur(s)) portent un trait d'union conditionnel (U+00AD) pour couper proprement sur téléphone.
