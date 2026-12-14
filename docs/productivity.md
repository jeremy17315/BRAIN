# Productivité : tâches, calendrier, notes, ressources, objectifs et archives

## 1. Tâches et sous-tâches

### Endpoints

- `GET/POST /api/v1/tasks`
- `GET/PATCH/DELETE /api/v1/tasks/:id`
- `POST /api/v1/tasks/:taskId/subtasks`
- `PATCH/DELETE /api/v1/tasks/:taskId/subtasks/:subtaskId`

Filtres : `q`, `projectId`, `status`, `priority`, `tag`, `due=overdue|today|week|none`, `sort=due|recent|oldest|title`, pagination.

### Règles

- Une tâche peut être indépendante ou liée à un projet du même utilisateur.
- `DONE` renseigne `completedAt` ; tout autre statut l’efface.
- Avec sous-tâches : progression = terminées / total.
- Sans sous-tâche : 100 % si `DONE`, sinon 0 %.
- La progression du projet utilise les tâches `DONE` / non `CANCELLED`, sans double comptage des sous-tâches.
- Les vues liste et Kanban modifient réellement les statuts.

## 2. Calendrier et rappels

### Calendrier agrégé

`GET /api/v1/calendar?from=...&to=...&projectId=...&categoryId=...`

Sources :

- échéances des tâches ;
- débuts et dates limites des projets ;
- rappels ;
- événements personnels.

La plage est limitée à 400 jours et les résultats sont triés chronologiquement. Les vues Web jour/semaine/mois utilisent actuellement des heures UTC, explicitement indiquées dans l’interface.

### Événements personnels

- `GET/POST /api/v1/calendar/events`
- `GET/PATCH/DELETE /api/v1/calendar/events/:id`

### Rappels

- `GET/POST /api/v1/reminders`
- `PATCH/DELETE /api/v1/reminders/:id`

Un rappel cible exactement une tâche, un projet ou un événement. La cible doit appartenir au même utilisateur. L’annulation utilise le statut `CANCELLED`.

**Limite actuelle :** les rappels sont enregistrés et affichés. Aucun worker de planification ni envoi de notification n’est encore actif ; les notifications locales sont prévues avec Expo en phase 7.

## 3. Notes

- `GET/POST /api/v1/notes`
- `GET/PATCH/DELETE /api/v1/notes/:id`
- `POST /api/v1/notes/:id/archive`
- `POST /api/v1/notes/:id/restore`

Une note contient un titre, un contenu, une catégorie, un projet et des tags facultatifs. Les pièces jointes sont listées dans sa fiche.

## 4. Ressources et pièces jointes

### Ressources

- `GET/POST /api/v1/resources`
- `GET/PATCH/DELETE /api/v1/resources/:id`
- `POST /api/v1/resources/:id/archive`
- `POST /api/v1/resources/:id/restore`

Types : lien, documentation, dépôt GitHub, image, PDF, fichier ou autre. Une URL est obligatoire pour les liens, documentations et dépôts GitHub.

### Pièces jointes

- `POST /api/v1/attachments` en multipart avec `file` et `noteId` **ou** `resourceId` ;
- `GET /api/v1/attachments/:id` pour les métadonnées ;
- `GET /api/v1/attachments/:id/download` pour le téléchargement autorisé ;
- `DELETE /api/v1/attachments/:id` pour la suppression.

Sécurité :

- taille maximale `MAX_ATTACHMENT_SIZE_BYTES` ;
- allowlist `ATTACHMENT_ALLOWED_MIME_TYPES` ;
- signatures vérifiées pour PDF, PNG, JPEG, GIF, WEBP et ZIP ;
- nom opaque UUID et chemin généré, jamais fourni par le client ;
- stockage `UPLOAD_DIR` hors racine publique ;
- checksum SHA-256 ;
- contrôle du propriétaire et du parent à chaque opération ;
- suppression physique du fichier avec la purge définitive du parent.

Les volumes Docker `attachments-data` et `attachments-production-data` doivent être sauvegardés avec PostgreSQL.

## 5. Objectifs

- `GET/POST /api/v1/goals`
- `GET/PATCH/DELETE /api/v1/goals/:id`
- `POST /api/v1/goals/:id/archive`
- `POST /api/v1/goals/:id/restore`

Un objectif représente un résultat, pas une suite d’actions. Il peut être associé à plusieurs projets via `GoalProject`. Tous les projets sont vérifiés pour appartenir au même utilisateur. Sa progression est manuelle et bornée de 0 à 100, contrairement à la progression calculée des projets.

## 6. Archives

- `GET /api/v1/archives?q=...&type=IDEA|PROJECT|NOTE|RESOURCE|GOAL`
- `DELETE /api/v1/archives/:type/:id?confirm=PERMANENT`

Les archives regroupent les cinq types avec leurs relations. La restauration utilise les endpoints de chaque module. La purge physique exige la confirmation explicite et supprime les fichiers associés lorsque nécessaire. La suppression d’un projet conserve ses tâches en les détachant, conformément à la relation `SET NULL`.
