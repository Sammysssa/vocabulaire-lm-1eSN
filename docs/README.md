# La documentation, en branches

```
CLAUDE.md                     toujours lu : règles, interdits, où trouver le reste
README.md                     présentation du projet pour un visiteur
docs/
├── suivi/                    OÙ ON EN EST
│   ├── etat.md               version en ligne, en cours, questions en attente, à tester
│   └── journal.md            les décisions, avec leur date et leur raison
├── contenu/                  CE QU'ON ENSEIGNE
│   ├── programme.md          ce que la classe a vu, semaine par semaine
│   ├── formats.md            words.json, lexique.json, grammar.json, devoirs.json
│   ├── pedagogie.md          les choix à garder cohérents
│   └── affichage-arabe.md    les pièges d'affichage
├── app/                      COMMENT L'APP MARCHE
│   ├── architecture.md       fichiers, versions, hors connexion, liens directs
│   ├── ecrans.md             chaque onglet, les cartes, la révision espacée
│   ├── comptes-et-donnees.md Firebase, synchronisation, classement, signalements
│   ├── notifications.md      rappels, campagnes, tâche planifiée
│   ├── claude-code.md        cloud ou PC, installations, ce qui n'est pas dans le dépôt
│   └── premiere-installation.md
├── pratique/                 LES EXERCICES DE LECTURE ET D'ÉCRITURE
│   ├── lecture.md            textes du livre (chiffrés)
│   ├── reciter.md            l'app suit la lecture à voix haute
│   ├── coran.md              passages au programme, récitations, traduction
│   └── sur-papier.md         traduction, feuille blanche, alphabet, dictée
└── audio/                    LES SONS
    ├── voix.md               voix arabe SILMA, réglages, contrôle
    └── podcast.md            podcasts de révision

.claude/
├── skills/                   les procédures qui reviennent
│   ├── ajouter-semaine/      intégrer un cours
│   ├── publier/              mettre une version en ligne
│   └── podcast/              fabriquer un podcast de révision
├── agents/relecteur-arabe.md relecture de l'arabe par un agent au contexte vide
└── rules/                    rappels chargés selon les fichiers ouverts
```

**Règle d'or** : une information vit à un seul endroit. Ce qui change souvent va dans `suivi/`, ce qui dure va dans les autres branches.
