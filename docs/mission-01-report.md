# Rapport — Mission 1

## Périmètre réalisé

- Monorepo pnpm avec `apps/web`, `apps/api` et `packages/shared`.
- Next.js 16, TypeScript strict, Tailwind CSS 4 et shadcn/ui.
- NestJS 11 ESM, validation de configuration, Helmet, CORS, ValidationPipe et Swagger.
- Prisma 6.19.0 avec 21 modèles, 11 énumérations et leurs relations.
- Migration SQL initiale avec clés étrangères, indexes et contraintes complémentaires.
- Dockerfiles multi-étapes, Compose développement et production, healthchecks, réseau et volumes.
- Page Web de statut consommant réellement l’API.
- Documentation d’architecture, données, exploitation, risques et phasage.

Aucun module métier n’a été commencé.

## Fichiers principaux créés ou modifiés

| Zone          | Fichiers                                                                                                                      |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Workspace     | `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig.base.json`                                                 |
| Environnement | `.env.example`, `.gitignore`, `.dockerignore`, `.prettierrc.json`                                                             |
| Web           | `apps/web/package.json`, `next.config.ts`, `components.json`, `Dockerfile`, `src/app/*`, `src/components/*`, `src/lib/api.ts` |
| API           | `apps/api/package.json`, `Dockerfile`, `src/main.ts`, `src/config/*`, `src/health/*`, `src/prisma/*`, `test/*`                |
| Données       | `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/*`                                                               |
| Docker        | `docker-compose.yml`, `docker-compose.prod.yml`, `docker/postgres/README.md`                                                  |
| Documentation | `README.md`, `docs/architecture.md`, `docs/data-model.md`, `docs/development-plan.md`, `docs/operations.md`                   |

Les fichiers de démarrage Next.js/NestJS ont été remplacés par le socle BRAIN. La télémétrie NestJS Observe proposée par le générateur a été retirée : elle n’était pas demandée.

## Tests et vérifications exécutés

| Vérification                                  | Résultat                                      |
| --------------------------------------------- | --------------------------------------------- |
| `pnpm install --frozen-lockfile`              | Réussi, lockfile à jour                       |
| `pnpm peers check`                            | Aucun conflit de pairs                        |
| `pnpm prisma:validate`                        | Schéma valide                                 |
| `pnpm prisma:generate`                        | Client généré                                 |
| `pnpm typecheck`                              | Web, API et shared réussis                    |
| `pnpm lint`                                   | Web et API réussis, zéro erreur               |
| `pnpm test`                                   | 4 tests unitaires réussis                     |
| `pnpm --filter @brain/api test:e2e`           | 3 tests HTTP réussis avec Prisma simulé       |
| `pnpm build`                                  | Builds Web et API réussis                     |
| Lecture YAML des deux Compose et du workspace | Réussie avec `js-yaml`                        |
| GET `/api/v1/health/live`                     | HTTP 200, `status=ok`, `service=brain-api`    |
| GET `/docs/json`                              | HTTP 200, document BRAIN API avec 4 routes    |
| GET page Next.js                              | Réponse réelle de l’API affichée dans le HTML |

## Limites et anomalies

1. **Docker n’est pas installé dans l’environnement d’exécution.** Les images n’ont donc pas été construites et les conteneurs n’ont pas été démarrés ici.
2. **Aucun PostgreSQL 17 actif n’est disponible.** La migration n’a pas été appliquée sur une base réelle et la persistance n’a pas été testée. La migration a été générée par `prisma migrate diff` et le schéma validé.
3. La communication Next.js → NestJS a été vérifiée localement. La page affiche correctement PostgreSQL comme indisponible dans cet environnement.
4. Les tests HTTP utilisent un PrismaService simulé ; ils ne remplacent pas le test d’intégration PostgreSQL à réaliser sur Docker Desktop.
5. Aucun seed n’est fourni à cette phase pour ne pas commencer les modules utilisateurs/catégories.

## Avant validation de la mission

Exécuter sur une machine avec Docker Desktop :

```bash
cp .env.example .env
# Renseigner les secrets
docker compose up -d --build
docker compose exec api pnpm --filter @brain/api prisma:migrate:deploy
docker compose ps
```

Puis confirmer que la page <http://localhost:3000> affiche Next.js, NestJS et PostgreSQL opérationnels, et tester la persistance après `docker compose restart`.

## Phase suivante

La phase 2 — authentification, sessions, profil et isolation des données — ne commencera qu’après validation explicite de ce socle.
