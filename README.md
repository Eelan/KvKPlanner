# KvKPlanner

Planificateur de déploiement KvK pour Last Asylum: Plague. L’application fonctionne dans le navigateur, sans compte ni base distante. Ce répertoire contient tout le code nécessaire à sa compilation.

## Démarrage

Utiliser Node.js 24 et npm. Depuis la racine de **ce dépôt** :

```sh
npm ci
npm run dev
```

Ouvrir [localhost:5173/kvk/](http://localhost:5173/kvk/). La première génération des traductions télécharge le module Inlang. Les fichiers générés sont ignorés par Git.

## Utilisation

Le mode automatique suit les préférences linguistiques du navigateur parmi anglais, français et russe, avec l’anglais par défaut. Un choix manuel reste mémorisé jusqu’au retour en mode automatique.

Dans **Alliances → Royaume 284**, cliquer sur un tag ou ajouter toutes les alliances manquantes. La liste provient d’un ancien plan de bataille. Les effectifs et les positions sont propres à chaque événement. Les alliances déjà présentes restent inchangées. L’ajout groupé s’annule en une seule action.

Les trois icônes de l’en-tête permettent d’importer un plan, d’exporter un plan modifiable ou d’exporter une image.

Choisir une alliance, puis tracer sa zone. R active le rectangle, B le pinceau, E la gomme et P le déplacement après zoom. Ctrl ou Cmd + Z annule et Ctrl ou Cmd + Y rétablit. La gomme peut libérer les emplacements de toutes les alliances. Vérifier les coordonnées dans le jeu avant diffusion.

Un seul plan est enregistré par origine dans le navigateur. Plusieurs onglets peuvent se remplacer mutuellement. Exporter le JSON avant de changer de machine, de domaine ou de port. L’export PNG sert au partage visuel.

## Contrôles

- `npm run verify` vérifie les types, les tests unitaires et la compilation statique.
- `npm run format:check` vérifie la présentation du code. `npm run format` la corrige.
- `npx playwright install chromium --only-shell` installe le navigateur de test. Sous Linux, les bibliothèques nécessaires à Chromium doivent également être présentes.
- `npm run test:e2e` lance les tests sur la dernière compilation disponible.

## GitHub Pages

Publier ce dépôt sur GitHub puis choisir **Settings → Pages → Source → GitHub Actions**. Le workflow `.github/workflows/pages.yml` publie uniquement le contenu de `build/` sur mise à jour de main ou déclenchement manuel. Le chemin du site provient de la configuration Pages.

Pour simuler une URL de projet sous WSL, garder la même valeur de BASE_PATH pour les deux commandes.

```sh
BASE_PATH=/KvKPlanner npm run verify
BASE_PATH=/KvKPlanner npm run test:e2e
```

Pour servir à la racine, utiliser une valeur vide. Voir [architecture](docs/architecture.md) et [consignes agents](AGENTS.md).
