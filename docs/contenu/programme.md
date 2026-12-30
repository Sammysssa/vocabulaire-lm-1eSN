# Le programme vu en classe

À lire pour savoir ce que les élèves connaissent (vocabulaire et règles permis dans un exercice, une phrase ou un podcast). À compléter chaque semaine.

## 1re année du livre : semaines 1 à 10

Programme vu jusqu'à la semaine 10 (le cours du 9 novembre a été annulé ; ceux du 16 novembre au 7 décembre n'ont porté que sur la lecture, l'écriture et la dictée) :
- 22 mots ;
- les lettres du livre : ن، ه، ث، ق (pages 38 à 44), ش (page 46), ف (page 50) et ز (page 52 a priori ; semaine 7), ط et ع (pages 54 et 56, leçons 23 et 24 ; semaine 8, avec les dictées du site https://dictee-elatarbiyah.fr/), غ et ذ (semaine 9), ص، ض et ظ (semaine 10 ; pages non précisées pour ces deux semaines), et la leçon 20 sur les lettres solaires et lunaires (page 48). **Pas de fiche dans l'app** pour les lettres ni pour la leçon 20 : Sammy préfère, tout est dans le cahier ; elles figurent seulement dans les devoirs ;
- le nom (tanwîn, ال, prépositions) ;
- les pronoms possessifs et les pronoms attachés ;
- le passé (singulier, duel, pluriel), avec les deux premières lignes du tableau à connaître par cœur ;
- la phrase verbale (verbe, sujet, complément ; deux soukoun) ;
- le présent, première colonne.

## Passage en 2e année

- **Coran** (semaine 11) : leçon `waqf`, « Les signes d'arrêt et de liaison » (م، قلى، ج، صلى، لا, le petit س, les points ∴ ∴, ۩ et ۞), 14 questions. Bloc de leçon `signs` : `mark`, `tone` (`stop` rouge, `wait` orange, `go` vert, `pause` bleu, `info` gris), `name`, `ar`, `fr`, et `ex` pour l'exemple du Coran (voir `docs/pratique/coran.md`).

**Vacances de Noël 2026** : pas de cours le 21 et le 28 décembre, reprise le lundi 4 janvier 2027. `NO_CLASS_MONDAYS` (app.js) liste les lundis sans cours : la semaine de l'app ne repart pas ces jours-là, donc le classement et les badges « Nouveau » courent du 14 décembre au 4 janvier 19 h (demande de Sammy du 20 décembre). À compléter à chaque vacances, en même temps que `sauf` dans `tools/campagnes.json`. La classe passe en **2e année** : Coran (Al-Fâtiha, An-Nâs, An-Naba), Atalamou 3 (livre orange, textes de lecture), Tarbiya (livre vert).

**2e année, semaine 11 (pour le 4 janvier)** :
- vocabulaire : le tableau 1 (جَدْوَلٌ ١) d'Atalamou 3, page 8 : 28 mots, dont 27 nouveaux (`s11-…` ; أَكَلَ / يَأْكُلُ était déjà `s4-akala`). Les verbes irréguliers ont leur passé dans `ar` et leur présent dans `pres` (كَانَ et يَكُونُ, مَاتَ et يَمُوتُ, أَحَبَّ et يُحِبُّ, عَلَّمَ et يُعَلِّمُ, دَارَ et يَدُورُ, تَزَوَّجَ et يَتَزَوَّجُ). Ils n'ont pas de `pc` : ce sont des cartes de vocabulaire, sans exercice de conjugaison (`grammarVerbs()` ne garde que les verbes qui ont `pc`). Pluriels dans `plural` ;
- Tarbiya, leçon 1 (`arkan`) : le hadith des piliers de l'islam, en gras dans le livre, à savoir par cœur et à écrire sans faute. Bloc `arlines` (lignes numérotées : `ar`, `fr`, et `source` pour le bloc), pièges d'orthographe, 16 questions, `retenir` pour la feuille blanche ;
- Atalamou 3, texte 1 (أَدَبُ الْأَكْلِ وَالشُّرْبِ, 1re partie) : lecture fluide en moins d'une minute. Le devoir ouvre `#lecture-a3-t1`. Le texte n'est dans le dépôt que chiffré (voir « Interdits ») ; la page Lecture chronométrée reste pour les autres lectures, avec ses conseils (`READ_TIPS`).
