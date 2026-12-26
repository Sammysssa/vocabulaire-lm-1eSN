# Mettre l'app en ligne et l'installer

## Mettre l'app en ligne (une seule fois)

1. Crée un compte sur [github.com](https://github.com) si tu n'en as pas.
2. Crée un dépôt : bouton « New repository », nom `vocabulaire-arabe`, visibilité **Public** (nécessaire pour l'hébergement gratuit), sans README.
3. Envoie les fichiers : sur la page du dépôt vide, clique sur « uploading an existing file », glisse **le contenu** du dossier (pas le dossier lui-même), puis « Commit changes ».
4. Active l'hébergement : Settings, puis Pages. Dans « Build and deployment », choisis « Deploy from a branch », branche `main`, dossier `/ (root)`, puis Save.
5. Après une à deux minutes, l'app est en ligne à l'adresse `https://<ton-pseudo>.github.io/vocabulaire-arabe/`. C'est ce lien que tu partages avec ta classe.

En ligne de commande, les étapes 3 et 4 deviennent :

```bash
git init && git add . && git commit -m "Première version"
git branch -M main
git remote add origin https://github.com/<ton-pseudo>/vocabulaire-arabe.git
git push -u origin main
```

## Installer l'app sur son téléphone

- **iPhone** : ouvre le lien dans Safari, touche le bouton Partager, puis « Sur l'écran d'accueil ». Ouvre ensuite toujours l'app depuis son icône : sur iPhone, la progression de l'icône et celle de Safari sont séparées.
- **Android** : ouvre le lien dans Chrome, menu ⋮, puis « Installer l'application ».
- **Ordinateur** : Chrome et Edge proposent une icône d'installation dans la barre d'adresse. L'app marche aussi très bien dans un simple onglet.
