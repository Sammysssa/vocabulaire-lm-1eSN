# Le Coran au programme

Dans Pratique, « Le Coran au programme » fait écouter cheikh Al-Husary (mu’allim, plus lent, ou suivi) verset par verset, sur les seuls passages donnés en devoir : choix des versets, 1 à 10 écoutes par verset, silence pour répéter, passage en boucle, texte caché pour réciter. Liens : `#coran` et `#coran-<id>`. L'onglet « Réciter » (`#reciter-<id>`) suit la voix de l'élève mot à mot : voir `reciter.md`.

- **Passages** : `coran.json`, écrit par `tools/coran.mjs` (mode d'emploi en tête du script). **Ne jamais taper ni corriger un verset à la main** : le script copie le texte du mushaf de Médine et le compare à une seconde copie avant d'écrire.
- **Devoirs** : le lien `#coran-<id>` dans `devoirs.json` place le passage dans « À préparer ». Une fois la date passée, il va dans « Déjà vu ».
- **Récitations** : un fichier par verset, lus sur everyayah.com (dossiers `Husary_Muallim_128kbps` et `Husary_128kbps`) et gardés sur le téléphone dans le cache `coran-audio-1`. Rien n'est copié dans le dépôt. Le site n'affiche pas de licence : l'app le crédite et n'en redistribue pas les fichiers. S'il ferme, il faudra changer l'adresse dans `corUrl` (`app.js`).
- **Police** : `fonts/uthmanic-hafs-v3.ttf`, Complexe du Roi Fahd, non modifiée. Le texte utilise des signes que les autres polices dessinent mal : garder les deux ensemble.

## Côté code

- **Coran au programme** (1.21, demande de Sammy du 23 décembre : tout avoir dans l'app plutôt que d'aller sur Muqri, avec Al-Husary et Al-Husary mu’allim seulement, sur les sourates des devoirs) : `renderCoran`, objet `COR`, liens `#coran-<id>`. Récitations lues sur everyayah.com verset par verset et gardées sur le téléphone (`coran-audio-1`). Muqri reste dans Ressources pour les autres sourates.
