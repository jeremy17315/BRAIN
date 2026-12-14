# PostgreSQL

Le service `db` utilise l’image officielle `postgres:17-alpine`.

- Développement : volume `brain_postgres-data`.
- Production : volume `brain-production_postgres-production-data`.
- Aucun script d’initialisation n’est monté : Prisma Migrate est l’unique outil de gestion du schéma.
- `docker compose down` et `docker compose restart` conservent les volumes.
- Ne jamais ajouter `--volumes` ou `-v` aux arrêts courants.

Les procédures de sauvegarde et de restauration sont documentées dans `docs/operations.md`.
