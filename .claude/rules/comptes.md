---
paths:
  - "cloud.js"
  - "firebase-config.js"
  - "tools/tests/sync.mjs"
---

# Comptes et Firestore

- Ne pas écouter toute la collection `sessions` à l'ouverture (quota gratuit). Ne pas supprimer l'historique des élèves.
- Clé du compte de service : jamais dans le dépôt.
- Après modification : `node tools/tests/sync.mjs`. Détails : `docs/app/comptes-et-donnees.md`.
