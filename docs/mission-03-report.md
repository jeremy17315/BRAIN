# Rapport — Phase 3 : idées et projets

## Fonctionnalités réalisées

- Catégories initiales et personnalisables avec couleur, icône et suppression logique.
- Tags normalisés, créés à la demande et associés aux idées/projets.
- Capture rapide depuis le dashboard et le Brain Dump.
- CRUD des idées, recherche, filtres, tri et pagination.
- Archivage/restauration avec conservation du statut antérieur.
- Transformation transactionnelle en projet avec lien d’origine et copie des tags.
- Protection contre les transformations concurrentes.
- CRUD des projets, duplication, archivage et suppression logique.
- Vues cartes, liste et Kanban avec changement de statut réel.
- Progression calculée depuis les tâches réelles, sans champ manuel.
- Fiches détaillées et formulaires partagés création/édition/transformation.
- Nouvelle migration Prisma `20261212163000_phase3_archive_state`.

## Fichiers principaux

| Zone          | Fichiers                                                                     |
| ------------- | ---------------------------------------------------------------------------- |
| Catégories    | `apps/api/src/categories/*`                                                  |
| Tags          | `apps/api/src/tags/*`                                                        |
| Idées         | `apps/api/src/ideas/*`                                                       |
| Projets       | `apps/api/src/projects/*`                                                    |
| Validation    | `apps/api/src/common/dto/*`, `common/validation/dates.ts`                    |
| Migration     | `apps/api/prisma/migrations/20261212163000_phase3_archive_state/*`           |
| API Web       | `apps/web/src/lib/content-api.ts`, `content-actions.ts`                      |
| Pages         | `app/(protected)/ideas`, `/projects`, `/categories`                          |
| Composants    | `apps/web/src/components/content/*`                                          |
| Contrats      | Types `Idea`, `Project`, `Category`, `Tag`, `Paginated` dans `@brain/shared` |
| Documentation | `docs/ideas-projects.md`, `docs/mission-03-report.md`                        |

## Tests exécutés

| Vérification                      | Résultat                          |
| --------------------------------- | --------------------------------- |
| Tests unitaires API               | 18 réussis                        |
| Tests HTTP API avec Prisma simulé | 15 réussis                        |
| Tests Web phase 2                 | 7 réussis                         |
| **Total**                         | **40 tests réussis**              |
| Typecheck Web/API/shared          | Réussi                            |
| Lint Web/API                      | Réussi, zéro erreur/avertissement |
| Builds Web/API                    | Réussis                           |
| Build Next.js standalone          | Réussi                            |
| Swagger                           | 24 chemins documentés             |

Les tests couvrent la création, le statut initial, l’isolation, la transformation, la concurrence, la copie des tags, la duplication, la progression et les dates incohérentes.

## Limites explicites

1. Docker/PostgreSQL 17 restent indisponibles dans l’environnement de génération : la persistance et les migrations doivent être validées sur Docker Desktop.
2. Les tests HTTP utilisent Prisma simulé ; les services, la validation et les guards sont réels.
3. Le Kanban utilise un sélecteur de statut, pas de glisser-déposer.
4. Les tâches, l’historique d’activité et les archives centralisées sont prévus en phases 4 et 5.
5. La duplication copie la fiche et les tags ; les tâches seront traitées lorsque leur module existera.

## Avant la phase 4

Sur PostgreSQL réel, vérifier : seed des catégories, capture, édition, filtres, archivage/restauration, transformation, duplication, trois vues, changement de statut Kanban et persistance après redémarrage.
