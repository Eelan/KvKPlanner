# KvKPlanner

La connexion est temporairement désactivée par défaut. Pour tester les comptes, définir `VITE_ENABLE_LOGIN=true` pour le serveur de développement ou pour la compilation et les tests Playwright. La suspension concerne l’interface et ne révoque aucune session Supabase.

Planificateur de déploiement KvK pour Last Asylum: Plague. Le mode local fonctionne sans compte. La connexion ouvre le plan partagé du royaume 284. Ce répertoire contient tout le code nécessaire à sa compilation.

## Démarrage

Utiliser Node.js 24 et npm. Depuis la racine de **ce dépôt** :

```sh
npm ci
npm run dev
```

Ouvrir [localhost:5173/kvk/](http://localhost:5173/kvk/). La première génération des traductions télécharge le module Inlang. Les fichiers générés sont ignorés par Git.

## Utilisation

Le sélecteur affiche directement la première langue du navigateur prise en charge parmi l’anglais, le français, le russe et l’allemand. À défaut, l’anglais est sélectionné. Choisir une autre langue mémorise ce choix. Revenir à la langue du navigateur réactive la détection.

Dans **Alliances → Royaume 284**, cliquer sur un tag ou ajouter toutes les alliances manquantes. La liste provient d’un ancien plan de bataille. Les effectifs et les positions sont propres à chaque événement. Les alliances déjà présentes restent inchangées. L’ajout groupé s’annule en une seule action.

Les trois icônes de l’en-tête permettent d’importer un plan, d’exporter un plan modifiable ou d’exporter une image.

Choisir une alliance, puis tracer sa zone. R active le rectangle, B le pinceau, E la gomme et P le déplacement après zoom. Ctrl ou Cmd + Z annule et Ctrl ou Cmd + Y rétablit. La gomme peut libérer les emplacements de toutes les alliances. La grille utilise par défaut le centre du premier sanctuaire du royaume 284 en haut à gauche (449, 551). Chaque emplacement ajoute 3 à X vers la droite ou retire 3 à Y vers le bas. Le mode Grille numérote les lignes et colonnes de 1 à 35. Les anciens plans conservent leurs placements et utilisent désormais les coordonnées fixes en mode Jeu. Les obstacles temporaires ne sont pas détectés.

Un seul plan est enregistré par origine dans le navigateur. Plusieurs onglets peuvent se remplacer mutuellement. Exporter le JSON avant de changer de machine, de domaine ou de port. L’export PNG sert au partage visuel.

## Accord territorial

1. Cocher **Accord territorial**. Le modèle Ouest + Sud réserve 588 places à chaque camp. Le royaume adverse peut rester inconnu.
2. Dans **Territoires**, choisir un modèle ou partir de « Tout neutraliser ». Les flèches permettent de pivoter, de retourner ou d’inverser le partage. Choisir un camp puis tracer au rectangle ou au pinceau. La gomme rend les cases neutres.
3. Vérifier les compteurs. Les zones neutres ne sont attribuables à aucun camp. Le verrouillage protège le partage des modifications directes et revient au déploiement.
4. Dans **Déploiement**, les alliances peuvent seulement occuper les cases de notre royaume. Les anciennes affectations hors territoire restent visibles avec un cadre rouge. Le bouton de résolution libère uniquement ces cases après confirmation. L’annulation reste disponible.

Le bouton image exporte la vue active. En mode **Territoires**, le PNG masque le titre, les alliances et les affectations. En mode **Déploiement**, il montre le plan complet. Le fichier modifiable contient toujours toutes les données.

Désactiver l’accord rend les 1 176 places disponibles pour le déploiement, sans effacer les frontières mémorisées. Déverrouiller au préalable si nécessaire.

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

## Plan partagé du 284

Le brouillon local reste dans le navigateur. La connexion ouvre un historique séparé et la déconnexion restaure le brouillon. Une session se termine au rechargement. Les modifications du plan partagé sont temporaires jusqu’au clic sur **Publier le plan**. En cas de conflit, exporter le travail avant d’actualiser.

Tous les comptes authentifiés non anonymes du projet peuvent consulter le plan. Le jeu ne certifie pas leur appartenance au royaume. Le royaume allié est fixé à 284. Le royaume adverse reste configurable.

### Gestion des utilisateurs du 284

Un administrateur connecté ouvre **Gestion des utilisateurs** depuis le plan. La liste présente les adresses des comptes e-mail du projet Supabase, y compris les inscriptions en attente. L’administration concerne uniquement les droits KvK du 284. Si d’autres applications rejoignent le projet, revoir le périmètre de cet annuaire avant de déléguer des accès.

1. Vérifier l’identité du joueur hors du site et rechercher son adresse. Seuls les comptes confirmés peuvent changer de rôle.
2. Choisir **Modifier le rôle**, puis **Enregistrer**. La lecture seule est le rôle par défaut. Un éditeur peut publier et un administrateur peut aussi consulter les adresses et attribuer les trois rôles.
3. Demander au joueur d’actualiser le plan pour mettre à jour l’interface. La base contrôle les droits à chaque publication. Revenir à la lecture seule retire les droits d’écriture sans supprimer le compte.

Un administrateur ne peut pas modifier son propre rôle. Pour initialiser une nouvelle installation après les migrations, le propriétaire Supabase doit attribuer le rôle `admin` dans `kvk_editors` à l’UID d’un compte confirmé. Ne jamais placer d’adresse personnelle dans une migration.

Les tables et politiques sont décrites dans `supabase/migrations`. La migration initiale a déjà été appliquée sur Ravenhold. Le client contient uniquement la clé publique. Ne jamais y intégrer de clé administrateur.

Avant la mise en ligne de la connexion, vérifier dans **Authentication → URL Configuration** les URL de redirection autorisées pour chaque environnement, chemin et barre finale compris. Tester les e-mails de confirmation et de récupération avec un compte dédié. Les tests navigateur simulent ces échanges.

La balise `noindex` dans `src/app.html` concerne le référencement. Toute personne disposant du lien peut ouvrir le site.
