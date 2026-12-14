# Évolutions envisagées

## Générer les e-mails multilingues de Supabase

Piste à étudier pour les outils qui partagent les mêmes comptes. Conserver un fichier JSON par langue et un modèle HTML par type de message. Générer les champs Subject et Body de Supabase à partir de ces sources, avec l’anglais par défaut.

Commencer par la confirmation d’inscription et la récupération du mot de passe. Vérifier les traductions, le site d’origine et les liens de validation avant chaque mise à jour. Conserver le SMTP OVH et envisager une publication via la Management API depuis un environnement sécurisé. Aucun jeton de gestion dans le site statique.
