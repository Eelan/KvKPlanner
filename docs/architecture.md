# Architecture

## Dépendances

La route SvelteKit assemble les composants et détient l’état de la session. Chaque visite initialise son propre historique. Les fonctions métier sont testables dans Node sans navigateur. Les échanges entre couches utilisent le type Plan.

| Dossier dans src/lib | Responsabilité |
| --- | --- |
| domain/plan.ts | Types, création, validation Zod du JSON v1 et comptage |
| domain/grid.ts | Géométrie, coordonnées et règles de placement |
| domain/history.ts | Annuler, rétablir et limite de 80 modifications |
| browser/map.ts | Projection des gestes, dessin Canvas, exports PNG et téléchargement |
| browser/storage.ts | Lecture et écriture locales du plan et de la langue |
| components/ | En-tête et fichiers, alliances, réglages et carte interactive |
| i18n.ts | Libellés Paraglide pour la langue active |

## Cycle d’une modification

Board copie le plan au début du geste. Seul le brouillon est modifiable pendant le tracé. Au relâchement, la page valide un instantané. Une action sans changement conserve la possibilité de rétablir. Une nouvelle modification remplace la branche abandonnée. La page enregistre le plan courant après chaque changement, y compris les annulations. L’historique reste en mémoire.

## Compatibilité

Le JSON v1 contient un titre, des alliances, les 1 225 cellules dans l’ordre des lignes et les réglages. Chaque cellule est vide ou référence une alliance. L’import rejette les références inconnues et vide les 49 cases centrales. Les 1 176 places restantes représentent chacune un sanctuaire. L’objectif de places est indicatif.

La clé locale est `nova-kvk-planner-v1`. Une évolution incompatible du format doit fournir une migration explicite. Pour ajouter un stockage distant, prévoir un état de chargement, l’ordre des écritures et les conflits avant de remplacer les appels synchrones.

## Publication

Le champ optionnel `agreement` complète le format v1. Un ancien plan reçoit un accord désactivé. Les 1 225 entrées de `zones` restent indépendantes des affectations de `cells`. La cité est normalisée en zone neutre et exclue des compteurs. Les modèles produisent des grilles éditables. La grille finale est sauvegardée pour garantir une restauration exacte après les transformations.

Dans `domain/territory.ts`, la capacité correspond aux cases du royaume local. Les conflits ne diminuent pas cette capacité et sont comptabilisés séparément. Les compteurs par alliance conservent les affectations en conflit jusqu’à leur résolution. Le verrouillage protège des gestes accidentels et n’est pas une autorisation serveur.

Le thème est local dans src/app.css. Le site pré-rendu ne dépend d’aucun paquet privé. Toute ressource envoyée au navigateur est consultable. Les documents de planification de l’écosystème sont conservés hors du dépôt public.

## Du mode local au partage par royaume

Le mode actuel reste local. Le répertoire de tags du royaume 284 est une liste statique facultative. Chaque ajout copie le tag dans le plan et lui affecte une couleur. Une modification ultérieure du répertoire ne changera pas les plans précédents.

Pour une future version collaborative, distinguer trois objets :

- Une adhésion relie un compte à un royaume avec un rôle de lecteur, éditeur ou administrateur. Les accès devront être contrôlés côté serveur pour chaque opération et chaque royaume.
- Un plan appartient à un royaume et à un événement. Le registre des alliances peut évoluer indépendamment de ses instantanés.
- Chaque révision conserve le plan, son auteur, sa date et la révision de départ. Un conflit doit proposer une comparaison ou une copie. Restaurer une version crée une nouvelle révision.

Un lecteur pourrait consulter les versions autorisées, un éditeur créer des révisions et un administrateur gérer les adhésions. Un plan local ne serait transféré vers le royaume qu’après un choix explicite. Aucun compte, rôle ou historique distant n’est actif dans cette version.
