# Idées, projets, catégories et tags

## 1. Brain Dump

### Capture

- Capture rapide depuis `/dashboard` ou `/ideas` avec un titre seul.
- Formulaire détaillé : description, notes, catégorie, priorité, statut et tags.
- Une idée peut rester indéfiniment sans projet.

### Endpoints

| Méthode | Route                         | Fonction                                  |
| ------- | ----------------------------- | ----------------------------------------- |
| GET     | `/api/v1/ideas`               | Recherche, filtres, tri et pagination     |
| POST    | `/api/v1/ideas`               | Capture rapide ou détaillée               |
| GET     | `/api/v1/ideas/:id`           | Fiche de l’idée                           |
| PATCH   | `/api/v1/ideas/:id`           | Modification                              |
| POST    | `/api/v1/ideas/:id/archive`   | Archivage avec mémorisation du statut     |
| POST    | `/api/v1/ideas/:id/restore`   | Restauration du statut antérieur          |
| POST    | `/api/v1/ideas/:id/transform` | Transformation transactionnelle en projet |
| DELETE  | `/api/v1/ideas/:id`           | Suppression logique                       |

Filtres : `q`, `categoryId`, `priority`, `status`, `tag`, `sort=recent|oldest|title`, `page`, `pageSize`.

## 2. Transformation en projet

La transformation :

1. vérifie que l’idée appartient à l’utilisateur et n’est ni supprimée ni archivée ;
2. refuse une idée déjà transformée ;
3. marque l’idée `TRANSFORMED` avec une mise à jour conditionnelle ;
4. crée le projet avec `originIdeaId` unique ;
5. copie les tags et reprend par défaut titre, description, catégorie et priorité ;
6. exécute l’ensemble dans une transaction.

Si une seconde requête concurrente tente la transformation, la mise à jour conditionnelle retourne zéro ligne et la transaction ne crée pas de projet. L’idée d’origine reste consultable et le projet affiche un lien vers elle.

## 3. Projets

### Endpoints

| Méthode | Route                            | Fonction                              |
| ------- | -------------------------------- | ------------------------------------- |
| GET     | `/api/v1/projects`               | Recherche, filtres, tri et pagination |
| POST    | `/api/v1/projects`               | Création                              |
| GET     | `/api/v1/projects/:id`           | Fiche détaillée                       |
| PATCH   | `/api/v1/projects/:id`           | Modification et statut                |
| POST    | `/api/v1/projects/:id/duplicate` | Duplication des informations et tags  |
| POST    | `/api/v1/projects/:id/archive`   | Archivage                             |
| POST    | `/api/v1/projects/:id/restore`   | Restauration du statut antérieur      |
| DELETE  | `/api/v1/projects/:id`           | Suppression logique                   |

Filtres : `q`, `categoryId`, `priority`, `status`, `tag`, `sort=recent|oldest|title|deadline`, `page`, `pageSize`.

### Vues Web

- **Cartes** : résumé, tags, échéance et progression.
- **Liste** : tableau compact avec tri et filtres.
- **Kanban** : colonnes de statut et sélecteur appelant réellement `PATCH /projects/:id`.

Le Kanban ne prétend pas offrir de glisser-déposer à cette étape. Les changements de statut sont néanmoins persistés par l’API.

### Progression

```text
progression = round(tâches DONE / tâches non CANCELLED × 100)
```

- Les tâches annulées sont exclues.
- Sans tâche éligible, la progression est 0.
- Les compteurs sont lus dans PostgreSQL et filtrés par `userId` et `projectId`.
- Aucun champ de progression de projet n’est modifiable manuellement.

Le module Tâches sera livré en phase 4. Jusque-là, les compteurs affichés sont réels mais naturellement à zéro.

## 4. Archivage et suppression

- `statusBeforeArchive` conserve le statut antérieur des idées et projets.
- La restauration utilise ce statut, puis efface le champ et `archivedAt`.
- Modifier directement le statut d’un élément archivé est refusé : il faut d’abord le restaurer.
- La suppression de phase 3 est logique (`deletedAt`) et conserve les relations.
- La consultation centralisée et la suppression physique définitive relèvent du module Archives de phase 4.

## 5. Catégories et tags

### Catégories

- `GET/POST /api/v1/categories`
- `PATCH/DELETE /api/v1/categories/:id`
- Nom unique par utilisateur avec vérification insensible à la casse.
- Couleur `#RRGGBB` et icône facultative.
- Suppression logique sans suppression des contenus associés.

Le seed ajoute les sept catégories initiales au propriétaire, sans modifier les catégories existantes :

- Développement informatique ;
- Entrepreneuriat ;
- Formation et apprentissage ;
- Projets professionnels ;
- Projets personnels ;
- Innovation et recherche ;
- Autres.

### Tags

- `GET/POST /api/v1/tags`
- `DELETE /api/v1/tags/:id`
- Les formulaires acceptent des noms séparés par des virgules.
- Les tags sont normalisés en minuscules et créés à la demande.
- Les relations utilisent les tables `IdeaTag` et `ProjectTag`.

## 6. Sécurité et validation

- Toutes les routes exigent une session active.
- Chaque lecture, écriture, filtre et compteur inclut le `userId` authentifié.
- Une catégorie associée doit appartenir au même utilisateur.
- Les identifiants sont des UUID validés.
- Les dates limites antérieures au début sont refusées avant Prisma.
- Les budgets et temps respectent les contraintes SQL.
- Les erreurs de validation retournent HTTP 400 ; les ressources absentes ou d’un autre propriétaire retournent HTTP 404.
