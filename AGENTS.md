# KvKPlanner

Ce dépôt est autonome. Travailler depuis sa racine avec npm et son package-lock.json. Aucun fichier voisin, workspace parent, jeton privé ou service distant n’est nécessaire au fonctionnement du planificateur. Répondre en français. Préserver les changements des autres contributeurs.

## À lire selon la tâche

- Carte et placement : src/lib/domain/grid.ts et tests/unit/grid.test.ts.
- Format JSON et alliances : src/lib/domain/plan.ts et tests/unit/plan.test.ts.
- Historique : src/lib/domain/history.ts et tests/unit/history.test.ts.
- Interface : src/routes/+page.svelte et le composant concerné dans src/lib/components.
- Navigateur : src/lib/browser pour le stockage et le rendu Canvas.
- Vue d’ensemble : docs/architecture.md.

## Invariants

- Svelte 5, SvelteKit statique, TypeScript strict. Aucune API navigateur dans domain. Accéder au navigateur après montage ou dans les événements.
- Conserver les imports JSON v1, la clé de stockage existante, la cité protégée et les instantanés immuables après validation d’un geste.
- Ajouter les textes dans messages/en.json, messages/fr.json et messages/ru.json. Relancer npm run messages. Ne pas modifier les sorties générées dans src/lib/paraglide, build, .svelte-kit ou node_modules.
- Ne pas coder le nom du dépôt dans les liens. Toute évolution doit fonctionner sur un sous-chemin Pages.
- Ne pas publier de secrets, de profils ou de plans privés. Utiliser des exemples fictifs pour les tests.

## Contrôles

Lancer npm ci à la première installation. Vérifier npm run format:check puis npm run verify et, pour l’interface, npm run test:e2e. Signaler les contrôles réellement exécutés et les limites. Aucun déploiement externe sans demande explicite.
