# Comptes, synchronisation, classement, signalements

À lire avant de toucher à `cloud.js`, à Firestore ou aux règles de sécurité. Après toute modification : `node tools/tests/sync.mjs`.

## Interdits propres aux données

- Ne pas réintroduire d'écoute de toute la collection `sessions` à chaque ouverture : c'est ce qui a épuisé le quota gratuit de lectures Firestore (voir « Historique des séances » plus bas).
- Ne **jamais** mettre la clé du compte de service Firebase dans le dépôt : elle vit uniquement dans le secret GitHub `FIREBASE_SERVICE_ACCOUNT`. `firebase-config.js` contient la configuration web publique, c'est normal.
- Ne pas supprimer ou réécrire l'historique Firestore des élèves.

## Sauvegarde en ligne (Firebase)

Chaque élève peut créer un compte dans les réglages de l'app, avec Google ou avec un e-mail et un mot de passe. Sa progression est alors sauvegardée en ligne et se retrouve sur tous ses appareils. Sans compte, l'app fonctionne comme avant, avec la progression sur l'appareil.

- Projet Firebase : `vocabulaire-lm-1esn`, formule gratuite Spark (aucune facturation possible).
- Base Firestore à Paris (`europe-west9`). Chaque élève a un document `users/<son identifiant>` (progression) et une sous-collection `sessions` (historique des séances).
- Règles de sécurité : un élève ne peut lire et modifier que ses propres données.
- La configuration publique du projet est dans `firebase-config.js`. Elle n'a rien de secret : la sécurité repose sur les règles. Laisse l'objet vide pour désactiver la sauvegarde en ligne.
- Le code de synchronisation est dans `cloud.js`. Si un mot a été révisé sur deux appareils, la révision la plus récente l'emporte.
- Historique des séances : l'appareil garde l'historique et ne demande au serveur que les séances enregistrées depuis son dernier passage (champ `savedAt`, heure du serveur, ajouté à chaque séance ; repère local `vocab-arabe-sessions-sync`). La collection entière n'est relue qu'au premier passage sur un appareil ou après un changement de compte. Avant ce changement (décembre 2026), chaque ouverture de l'app relisait tout l'historique et le quota gratuit de 50 000 lectures par jour a été dépassé (le 17 novembre). Les séances faites sans être connecté sont envoyées à la connexion suivante. Si les règles de sécurité refusaient `savedAt`, la séance est enregistrée sans lui et l'appareil revient à la lecture complète. Test : `node tools/tests/sync.mjs` (fausse base en mémoire).
- Liste personnelle : elle est rangée dans la progression, case `p` du mot (`{ due: 0, last, on: 1 ou 0, src }`). Un retrait garde la case avec `on: 0`, sinon un autre appareil remettrait le mot. Rien à changer dans `cloud.js` ni dans les règles : cases connues de l'app dans `SLOTS`, la plus récente (`last`) gagne.
- Devoirs cochés (depuis la 1.23.4) : rangés dans la progression, case `h` de `d:<liste>:<devoir>` (`{ due: 0, last, on: 1 ou 0 }`), même principe que la liste personnelle. Les coches faites avant, gardées sur chaque appareil, sont reprises une fois au démarrage (`devoirsMigrate()`) avec `last: 1` : celles de tous les appareils se réunissent, et une action plus récente l'emporte. « Effacer ma progression » ne les décoche pas.
- La liste des comptes se consulte dans la console Firebase, rubrique Authentication.

## Classement de la classe

Dans les réglages, un élève connecté peut rejoindre le classement avec un pseudo. Seuls son pseudo, son temps de révision et ses points sont visibles par les autres élèves connectés (collection Firestore `leaderboard`).

- Temps : temps actif passé dans les séances (révision, défilement, examen, grammaire), chaque pause étant plafonnée à 90 secondes.
- Points : 1 point par carte réussie en révision, 2 points par bonne réponse en examen et en grammaire. Les mots de la liste personnelle ne donnent aucun point (`perso` dans la séance), sinon il suffirait d'en ajouter pour monter.
- La semaine de classement va du lundi 19 h au lundi suivant 19 h (heure de Paris) ; « Depuis le début » cumule tout. Les lundis sans cours (vacances) sont listés dans `NO_CLASS_MONDAYS` (app.js) : ces jours-là, la semaine ne repart pas et continue jusqu'au cours suivant.

Règles Firestore à ajouter à côté de celles des utilisateurs :

```
match /leaderboard/{uid} {
  allow read: if request.auth != null;
  allow create, update: if request.auth != null && request.auth.uid == uid
    && request.resource.data.keys().hasOnly(['name', 'week', 'weekSecs', 'weekPoints', 'totalSecs', 'totalPoints', 'updatedAt'])
    && request.resource.data.name is string && request.resource.data.name.size() >= 2 && request.resource.data.name.size() <= 20
    && request.resource.data.week is string
    && request.resource.data.weekSecs is number && request.resource.data.weekSecs >= 0 && request.resource.data.weekSecs <= 604800
    && request.resource.data.weekPoints is number && request.resource.data.weekPoints >= 0 && request.resource.data.weekPoints <= 100000
    && request.resource.data.totalSecs is number && request.resource.data.totalSecs >= 0
    && request.resource.data.totalPoints is number && request.resource.data.totalPoints >= 0;
  allow delete: if request.auth != null && request.auth.uid == uid;
}
```

## Signalements d'erreurs

Après chaque correction (grammaire, examen, révision, défilement), sur la fiche d'un mot et en bas de chaque leçon, un lien « Signaler une erreur » ouvre un panneau qui rappelle la correction, demande à l'élève de confirmer et d'expliquer l'erreur, puis l'enregistre dans la collection Firestore `reports`.

- Les administrateurs sont les comptes listés dans la collection `admins` (un document par identifiant de compte, créé depuis la console Firebase). Ils voient les signalements dans les réglages de l'app et peuvent les marquer comme traités ou les supprimer.
- La tâche planifiée des rappels envoie aussi une notification aux administrateurs quand un nouveau signalement arrive (dans l'heure).

Règles Firestore à ajouter :

```
match /admins/{uid} {
  allow read: if request.auth != null && request.auth.uid == uid;
}
match /reports/{id} {
  allow create: if request.auth != null
    && request.resource.data.uid == request.auth.uid
    && request.resource.data.keys().hasOnly(['uid', 'name', 'at', 'kind', 'ref', 'question', 'answer', 'given', 'comment', 'status', 'notified', 'app'])
    && request.resource.data.comment is string && request.resource.data.comment.size() >= 5 && request.resource.data.comment.size() <= 1000
    && request.resource.data.question is string && request.resource.data.question.size() <= 600
    && request.resource.data.answer is string && request.resource.data.answer.size() <= 600
    && request.resource.data.given is string && request.resource.data.given.size() <= 300
    && request.resource.data.status == 'new' && request.resource.data.notified == false;
  allow read, update, delete: if request.auth != null && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
}
```
