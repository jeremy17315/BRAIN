# Rapport — Phase 4 : productivité

## Fonctionnalités réalisées

- Tâches indépendantes ou liées à un projet, avec tags, dates, priorités et temps estimé/réel.
- Sous-tâches avec dates de complétion et progression automatique.
- Vues liste et Kanban avec changement de statut réel.
- Progression des projets alimentée par les tâches.
- Calendrier jour/semaine/mois agrégeant tâches, projets, rappels et événements.
- Événements personnels et rappels sur une cible unique.
- Notes avec catégories, projets, tags et archivage.
- Ressources avec liens, documentation, GitHub et fichiers.
- Upload/download sécurisé de pièces jointes avec volumes Docker dédiés.
- Objectifs et associations N-N avec les projets.
- Archives des cinq types avec restauration et purge confirmée.
- Migration `20261212170000_phase4_goal_archive_state`.

## Fichiers principaux

| Zone           | Fichiers                                                                                                        |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| Tâches         | `apps/api/src/tasks/*`, `components/productivity/task-*`, `subtask-manager`                                     |
| Calendrier     | `apps/api/src/calendar/*`, `components/productivity/calendar-*`                                                 |
| Rappels        | `apps/api/src/reminders/*`, `components/productivity/reminder-form`                                             |
| Notes          | `apps/api/src/notes/*`, `components/productivity/note-*`                                                        |
| Ressources     | `apps/api/src/resources/*`, `components/productivity/resource-*`                                                |
| Pièces jointes | `apps/api/src/attachments/*`, `components/productivity/attachment-manager`                                      |
| Objectifs      | `apps/api/src/goals/*`, `components/productivity/goal-*`                                                        |
| Archives       | `apps/api/src/archives/*`, `components/productivity/archive-section`                                            |
| Actions Web    | `task-actions.ts`, `knowledge-actions.ts`, `calendar-actions.ts`, `archive-actions.ts`, `attachment-actions.ts` |
| Documentation  | `docs/productivity.md`, `docs/mission-04-report.md`                                                             |

## Tests exécutés

| Vérification                      | Résultat                          |
| --------------------------------- | --------------------------------- |
| Tests unitaires API               | 33 réussis                        |
| Tests HTTP API avec Prisma simulé | 17 réussis                        |
| Tests Web phases précédentes      | 7 réussis                         |
| **Total**                         | **57 tests réussis**              |
| Typecheck Web/API/shared          | Réussi                            |
| Lint Web/API                      | Réussi, zéro erreur/avertissement |
| Builds Web/API                    | Réussis                           |
| Build Next.js standalone          | Réussi                            |
| Swagger                           | 50 chemins documentés             |

Les tests couvrent la progression, les sous-tâches, les dates de complétion, les associations d’objectifs, les cibles de rappels, le calendrier, les URL de ressources, la sécurité réelle des fichiers et la purge des archives.

## Corrections pendant la phase

- Typage explicite des métadonnées JSON Prisma.
- Types Multer ajoutés à la configuration TypeScript.
- Suppression dynamique des archives remplacée par des appels Prisma typés.
- Page `/reminders` rendue dynamique avec `connection()` pour Next.js 16.
- Rafraîchissement du projet après changement de statut d’une tâche.
- Rafraîchissement des archives après restauration.
- Timeout d’upload porté à 60 secondes.

## Limites explicites

1. Docker/PostgreSQL 17 restent à valider sur un hôte équipé.
2. Les tests HTTP utilisent Prisma simulé ; les fichiers de test utilisent le système de fichiers réel.
3. Aucun worker de rappels ni notification locale n’est encore actif avant la phase 7.
4. Le calendrier affiche les heures en UTC ; la prise en charge du fuseau utilisateur reste à approfondir.
5. Le Kanban utilise un sélecteur de statut, pas de glisser-déposer.
6. Le dashboard global, la recherche transversale et l’historique d’activité sont prévus en phase 5.

## Avant la phase 5

Sur PostgreSQL réel, vérifier : création de tâches et sous-tâches, progression des projets, calendrier, notes, ressources, upload/download, objectifs, archivage/restauration, purge et persistance des fichiers après redémarrage.
