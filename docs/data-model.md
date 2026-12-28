# Modèle de données BRAIN

Le schéma source est `apps/api/prisma/schema.prisma`. La migration initiale est `apps/api/prisma/migrations/20261212000000_init/migration.sql`.

## 1. Modèles retenus

Les 18 modèles demandés sont présents. Trois modèles complémentaires sont ajoutés pour couvrir des exigences explicites du cahier des charges :

- `CalendarEvent` : événements personnels du calendrier.
- `NoteTag` : tags des notes.
- `Session` : sessions et rotation des refresh tokens en phase 2.

Le schéma contient donc **21 modèles** et **11 énumérations**.

## 2. Relations principales

| Relation                                                 | Cardinalité     | Clé et comportement                                    |
| -------------------------------------------------------- | --------------- | ------------------------------------------------------ |
| User → Session                                           | 1-N             | `Session.userId`, cascade en suppression physique      |
| User → ressources possédées                              | 1-N             | `userId` sur chaque agrégat                            |
| Category → Idea/Project/Goal/Note/Resource/CalendarEvent | 1-N optionnelle | `categoryId`, `SET NULL` si la catégorie est supprimée |
| Idea → Project                                           | 1-0..1          | `Project.originIdeaId` unique et facultatif            |
| Project → Task                                           | 1-N             | `Task.projectId` facultatif, `SET NULL`                |
| Task → SubTask                                           | 1-N             | `SubTask.taskId`, cascade                              |
| Goal ↔ Project                                           | N-N             | Table `GoalProject`, clé composite                     |
| Project → Note/Resource                                  | 1-N optionnelle | `projectId`, `SET NULL`                                |
| Idea/Project/Task/Note ↔ Tag                             | N-N             | Tables de jointure à clé composite                     |
| Note/Resource → Attachment                               | 1-N             | Un attachment a exactement un parent                   |
| Project/Category → CalendarEvent                         | 1-N optionnelle | Association facultative                                |
| Task/Project/CalendarEvent → Reminder                    | 1-N             | Un rappel a exactement une cible                       |
| User → Activity/SyncOperation                            | 1-N             | Journal appartenant à l’utilisateur                    |

`Activity` et `SyncOperation` utilisent `entityType` + `entityId` pour conserver une cible générique. Cette référence n’a volontairement pas de clé étrangère polymorphe ; le service vérifie l’existence et le propriétaire de la cible. `EntityType` inclut notamment `REMINDER` pour l’historique des rappels.

## 3. Règles d’intégrité

### Dans Prisma

- UUID pour tous les identifiants.
- Clés étrangères explicites et index sur les clés d’accès courantes.
- Unicité de `(userId, name)` pour les catégories et tags.
- Unicité de `(userId, clientId, clientOperationId)` pour l’idempotence.
- Unicité de `originIdeaId` pour empêcher deux projets issus de la même idée.
- Clés composites sur toutes les relations N-N.
- Index sur les statuts, titres, échéances et dates de tri.

### Contraintes SQL complémentaires

La migration initiale ajoute des contraintes non déclarables directement dans Prisma :

- budget et temps estimé/réel non négatifs ;
- progression d’un objectif entre 0 et 100 ;
- cohérence des dates de projets, tâches, objectifs et événements ;
- taille de pièce jointe non négative ;
- exactement un parent pour `Attachment` ;
- exactement une cible pour `Reminder`.

Ces contraintes complètent, sans remplacer, la validation DTO et les règles de service.

## 4. Statuts et priorités

- Priorités : `LOW`, `MEDIUM`, `HIGH`, `URGENT`.
- Idées : `NEW`, `TO_STUDY`, `PLANNED`, `TRANSFORMED`, `ABANDONED`, `ARCHIVED`.
- Projets : `IDEA`, `TO_PLAN`, `PLANNED`, `IN_PROGRESS`, `ON_HOLD`, `COMPLETED`, `ABANDONED`, `ARCHIVED`.
- Tâches : `TODO`, `IN_PROGRESS`, `WAITING`, `DONE`, `CANCELLED`.
- Objectifs : `NOT_STARTED`, `IN_PROGRESS`, `ON_HOLD`, `ACHIEVED`, `ABANDONED`, `ARCHIVED`.

Les libellés français seront présentés par les interfaces ; les valeurs stables de l’API restent les énumérations.

## 5. Progression calculée

Les règles suivantes seront implémentées dans les services de phases 3 et 4 :

- **Tâche avec sous-tâches** : sous-tâches terminées / total des sous-tâches, avec `completedAt` renseigné lors de la complétion.
- **Tâche sans sous-tâche** : 100 % si `DONE`, sinon 0 % ; aucun pourcentage arbitraire pour `IN_PROGRESS`.
- **Projet** : tâches `DONE` / tâches non `CANCELLED` associées au projet.
- **Projet sans tâche éligible** : 0 %.
- Les sous-tâches ne sont pas comptées une seconde fois dans la progression du projet.
- **Objectif** : progression utilisateur bornée de 0 à 100, car un résultat n’est pas nécessairement proportionnel au nombre de tâches.

La progression d’un projet n’est jamais une colonne modifiable indépendamment des tâches.

## 6. Archivage et suppression

- Les statuts `ARCHIVED` et les dates `archivedAt` conservent les relations.
- `statusBeforeArchive` sur les idées, projets et objectifs permet de restaurer le statut antérieur.
- `deletedAt` prépare la suppression logique et la synchronisation des suppressions.
- La restauration remet le statut cohérent dans une transaction de phase 4.
- La suppression définitive sera une action explicite du module Archives.
- Les cascades physiques sont réservées aux dépendances qui ne doivent pas survivre à leur parent.

## 7. Synchronisation et conflits

Les agrégats synchronisables portent `version`, `createdAt`, `updatedAt` et, lorsque pertinent, `deletedAt`.

Une modification hors ligne envoie la version connue du client (`If-Match`) et une clé d’idempotence (`Idempotency-Key`) :

- même version : application et incrément atomique ;
- clé déjà enregistrée dans `IdempotencyRecord` : renvoi du résultat précédent sans doublon ;
- version différente : réponse `409` avec la version du serveur, la modification reste sur l’appareil jusqu’au choix de l’utilisateur ;
- aucune règle « dernier écrit gagne » silencieuse sur ces agrégats.

Les catégories, rappels et sous-tâches ne sont pas vérifiés : la dernière modification envoyée l’emporte. La table `SyncOperation`, prévue à la conception, n’est pas utilisée. Voir [pwa-sync.md](pwa-sync.md).

## 8. Choix de types

- `TIMESTAMPTZ(6)` pour les instants et la synchronisation.
- `DATE` pour les échéances calendaires de projets et objectifs.
- `DECIMAL(14,2)` pour les budgets.
- `BIGINT` pour les tailles de fichiers ; l’API les sérialisera sous forme sûre en JSON.
- `TEXT` pour les contenus longs et `VARCHAR` borné pour les titres et noms.
- `Json` uniquement pour les métadonnées variables, jamais pour remplacer les relations principales.

## 9. Recherche

Les indexes B-tree couvrent les filtres, tris et recherches par préfixe. La recherche transversale de phase 5 mesurera si des indexes `pg_trgm` ou une colonne de recherche plein texte sont nécessaires pour les recherches `ILIKE '%terme%'` sur de gros volumes.
