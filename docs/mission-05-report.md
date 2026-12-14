# Rapport — Phase 5 : dashboard, recherche et activités

## Fonctionnalités réalisées

- Statistiques réelles de projets et tâches avec `groupBy` et `count`.
- Cartes statistiques et graphiques CSS alimentés par les mêmes données.
- Prochaines échéances et dernières idées.
- Historique des mutations avec `Activity`.
- Recherche transversale dans six types de contenu.
- Page `/activities` avec filtre par type.
- Recherche rapide dans la navigation principale.
- Capture rapide conservée sur le dashboard.
- Nouveau type `REMINDER` dans l’énumération `EntityType` et sa migration.

## Fichiers principaux

| Zone           | Fichiers                                                                                                               |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Dashboard API  | `apps/api/src/dashboard/*`                                                                                             |
| Recherche API  | `apps/api/src/search/*`                                                                                                |
| Activités API  | `apps/api/src/activities/*`                                                                                            |
| Mutations      | Services idées, projets, tâches, notes, ressources, objectifs, calendrier, rappels, catégories, tags et pièces jointes |
| Dashboard Web  | `app/(protected)/dashboard/page.tsx`, `components/insights/*`                                                          |
| Recherche Web  | `app/(protected)/search/page.tsx`                                                                                      |
| Historique Web | `app/(protected)/activities/page.tsx`, `components/insights/activity-feed.tsx`                                         |
| Migration      | `20261212173000_phase5_reminder_activity_type`                                                                         |
| Documentation  | `docs/dashboard-search.md`, `docs/mission-05-report.md`                                                                |

## Tests exécutés

| Vérification                      | Résultat                          |
| --------------------------------- | --------------------------------- |
| Tests unitaires API               | 37 réussis                        |
| Tests HTTP API avec Prisma simulé | 21 réussis                        |
| Tests Web phases précédentes      | 7 réussis                         |
| **Total**                         | **65 tests réussis**              |
| Typecheck Web/API/shared          | Réussi                            |
| Lint Web/API                      | Réussi, zéro erreur/avertissement |
| Builds Web/API                    | Réussis                           |
| Build Next.js standalone          | Réussi                            |
| Swagger                           | 53 chemins documentés             |

Les tests couvrent les comptes SQL, l’exclusion des tâches annulées, la recherche par type et propriétaire, l’écriture des activités et les contrats dashboard/recherche/historique.

## Limites explicites

1. Docker/PostgreSQL 17 restent à valider sur un hôte équipé.
2. Les tests HTTP utilisent Prisma simulé ; les requêtes et leurs filtres sont réels.
3. Aucun historique rétroactif n’est fabriqué pour les données antérieures à la phase 5.
4. La recherche plein texte/trigramme reste une optimisation future après mesure.
5. La PWA, la synchronisation hors ligne et le mobile sont prévus en phases 6 et 7.

## Avant la phase 6

Sur PostgreSQL réel, vérifier les compteurs après création/modification de contenus, les échéances, les résultats de recherche, l’enregistrement des activités et leur persistance après redémarrage.
