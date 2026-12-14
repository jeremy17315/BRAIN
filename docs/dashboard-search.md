# Dashboard, recherche globale et activités

## 1. Dashboard

`GET /api/v1/dashboard` calcule toutes les données par utilisateur dans NestJS/Prisma :

- projets total, en cours, terminés et en pause, hors archives ;
- tâches total hors annulées, terminées, en retard et prévues aujourd’hui ;
- répartition des projets et tâches par statut ;
- prochaines échéances de tâches et de projets ;
- cinq dernières idées ;
- huit dernières activités.

Les compteurs utilisent `groupBy` et `count`. Les listes utilisent `findMany` avec tri et limite. Aucun total n’est calculé dans le navigateur et aucune statistique n’est codée en dur.

Les graphiques sont des barres CSS alimentées par les mêmes données que les cartes statistiques.

## 2. Recherche globale

`GET /api/v1/search?q=...&types=IDEA,PROJECT,TASK,NOTE,GOAL,RESOURCE&limit=30`

- Minimum deux caractères.
- Recherche insensible à la casse dans titres, descriptions, notes, objectifs, contenus et URL.
- Isolation systématique par `userId`.
- Résultats triés par `updatedAt` décroissant.
- Liens directs vers chaque ressource.

La recherche utilise les indexes B-tree existants et `ILIKE`. Des indexes trigrammes ou une recherche plein texte pourront être ajoutés après mesure sur de gros volumes.

## 3. Historique d’activité

`GET /api/v1/activities?limit=50&entityType=...`

Chaque nouvelle mutation importante enregistre :

- `userId` ;
- `entityType` et `entityId` ;
- une action (`idea.created`, `task.updated`, etc.) ;
- des métadonnées minimales comme le titre et le statut ;
- la date de création.

Les types couvrent catégories, idées, projets, tâches, sous-tâches, objectifs, notes, ressources, événements, rappels, pièces jointes et tags.

**Pas de rattrapage rétroactif :** les données créées avant la phase 5 ne sont pas présentées comme si elles avaient un historique. L’historique commence avec les mutations enregistrées après l’activation du module.

## 4. Interface

- `/dashboard` : cartes, graphiques, échéances, idées et activités récentes.
- `/search` : recherche transversale avec filtres de types.
- `/activities` : 50 dernières activités avec filtre par type.
- La navigation principale contient une recherche rapide.
- La capture rapide reste disponible sur le dashboard.
