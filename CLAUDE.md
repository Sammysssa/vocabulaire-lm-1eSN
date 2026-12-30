# Révisions La Madrassa : consignes pour Claude

Ce fichier est lu à chaque session et relu après chaque compression du contexte. Il ne contient que ce qui sert **toujours**. Le reste est rangé en branches dans `docs/` : ouvrir seulement la page utile à la tâche.

## Le projet

- Application web installable (PWA) de révision pour la classe d'arabe **1eSN 2026-2027 de La Madrassa**. Sammy, élève de la classe, la construit avec Claude depuis septembre 2026 pour lui et ses camarades.
- En ligne : https://sammysssa.github.io/vocabulaire-lm-1eSN/ (GitHub Pages, branche `main`, racine du dépôt). **Publier = pousser sur `main`** ; le déploiement prend 1 à 2 minutes. L'adresse et le nom du dépôt ne changent jamais.
- Le professeur est appelé « le Moualim ». Cours le **lundi soir** : une « semaine » de l'app va du lundi 19 h au lundi 19 h (heure de Paris).

## Au début d'une session, ou après une compression

1. Lire `docs/suivi/etat.md` : version en ligne, travail en cours, questions en attente.
2. Regarder `git status` et `git log --oneline -5` : ce qui est fait, publié ou laissé en plan.
3. Ouvrir la page de `docs/` qui correspond à la tâche (tableau ci-dessous), pas les autres.

## Quand lire quoi

| La tâche | À ouvrir |
|---|---|
| Sammy envoie un cours, des photos, des devoirs | compétence `ajouter-semaine` |
| Mettre une version en ligne | compétence `publier` |
| Un podcast de révision | compétence `podcast` |
| Expliquer une règle, écrire un exercice, une phrase | `docs/contenu/pedagogie.md`, `docs/contenu/programme.md` |
| Modifier `words.json`, `lexique.json`, `grammar.json`, `devoirs.json` | `docs/contenu/formats.md` |
| Afficher de l'arabe | `docs/contenu/affichage-arabe.md` |
| Toucher à `app.js`, `sw.js`, au mode hors connexion | `docs/app/architecture.md` |
| Changer un écran, une carte, les statistiques | `docs/app/ecrans.md` |
| Comptes, Firestore, classement, signalements | `docs/app/comptes-et-donnees.md` |
| Notifications | `docs/app/notifications.md` |
| Textes du livre, Réciter, Coran, exercices sur papier | `docs/pratique/` (une page par sujet) |
| Prononciations | `docs/audio/voix.md` |
| Machine neuve, outil manquant, réseau bloqué, code de classe | `docs/app/claude-code.md` |
| Comprendre pourquoi un choix a été fait | `docs/suivi/journal.md` |

Plan complet : `docs/README.md`.

## Ce que Sammy attend à chaque échange

1. **Expliquer et valider** les règles, en français, simplement, avec des exemples arabes vocalisés.
2. **Corriger ce qui est faux** (dans ses notes, le résumé d'un camarade ou une traduction) et le dire clairement dans la réponse, avec la bonne version. Ne jamais intégrer une erreur telle quelle.
3. **Intégrer** dans l'app (vocabulaire, leçons, exercices, audio, devoirs) et **publier**.
4. **Proposer** des améliorations quand c'est utile ; il aime qu'on lui donne un avis franc.

Toujours répondre **en français**, court (il lit souvent sur son téléphone). Pour une tâche dans le navigateur, si une action plante, réessayer ou recharger la page et continuer plutôt que s'arrêter.

## Interdits

- Ne pas réintroduire d'écoute de toute la collection `sessions` à chaque ouverture : c'est ce qui a épuisé le quota gratuit de lectures Firestore (voir `docs/app/comptes-et-donnees.md`).
- Ne **jamais** mettre la clé du compte de service Firebase dans le dépôt : elle vit uniquement dans le secret GitHub `FIREBASE_SERVICE_ACCOUNT`. `firebase-config.js` contient la configuration web publique, c'est normal.
- Ne **jamais** mettre dans le dépôt (ni ici, ni dans un commit) le **code de classe**, ni un texte du livre en clair : dépôt et site sont publics. Le demander à Sammy quand il faut ajouter ou corriger un texte.
- Ne pas créer de compte ni taper de mot de passe à la place de Sammy.
- Ne pas supprimer ou réécrire l'historique Firestore des élèves.
- **Jamais de verset tapé ou corrigé à la main** : toujours `tools/coran.mjs`.
- **Mieux vaut une case muette qu'une prononciation fausse.**
- Ne pas extraire les données de l'appli Madrassah de Mehdi Kermad sans l'accord de Sammy.
- Ne pas changer l'`id` d'un mot publié ni les clés de stockage `vocab-arabe-…` : la progression des élèves y est rattachée.

## Méthode de travail

- **Prévoir, faire, vérifier** : dire en deux lignes ce qui va changer, le faire, puis contrôler (tests, captures d'écran, relecture de l'arabe). La vérification compte autant que l'écriture.
- **Garder le contexte propre** : une conversation par sujet. Vers 60 à 70 % de contexte, mettre `docs/suivi/etat.md` à jour puis `/compact` avec une consigne claire, ou ouvrir une nouvelle session.
- **Rien d'important seulement dans la conversation** : une décision de Sammy va dans `docs/suivi/journal.md`, un travail en cours dans `docs/suivi/etat.md`, une règle durable dans la page de `docs/` concernée.
- **Relire avec des yeux neufs** : pour du contenu arabe nouveau, l'agent `relecteur-arabe` (`.claude/agents/`) repart d'un contexte vide.

## Tenir cette documentation

- Ce fichier reste sous 120 lignes. Un détail va dans `docs/`, une procédure répétée dans `.claude/skills/`.
- Une information vit à **un seul endroit** ; ailleurs, un lien.
- Les fichiers de `.claude/rules/` se chargent seuls quand Claude ouvre les fichiers concernés : quelques lignes et un renvoi, pas plus.
