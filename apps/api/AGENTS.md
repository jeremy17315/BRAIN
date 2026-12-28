# AGENTS.md — API BRAIN

## Socle technique

- NestJS 11 en ESM, TypeScript strict, Prisma 6 et PostgreSQL 17.
- Les imports relatifs TypeScript se terminent par `.js`.
- Les tests utilisent Vitest (`vi.fn()`, pas Jest).
- `src/main.ts` configure le préfixe `api/v1`, Helmet, CORS, la validation et Swagger (`/docs`).
- `PrismaService` est global et constitue le seul point d'accès Prisma.
- Les phases 2 à 6 couvrent authentification, contenus, productivité, dashboard, recherche, activités et synchronisation hors ligne ; le mobile reste exclu.
- `Idempotency-Key` et `If-Match` sont décrits dans `docs/pwa-sync.md`. Toute nouvelle modification de ressource versionnée doit vérifier `expectedVersion` (`src/common/versioning.ts`).

## Conventions

- Un module métier sépare controller, service, DTO et accès aux données.
- Les contrôleurs ne contiennent pas de logique métier.
- Chaque requête sur une ressource utilisateur doit filtrer par `userId` après authentification.
- Les routes sont protégées par défaut ; utiliser `@Public()` uniquement pour la santé et l'authentification.
- Les refresh tokens sont opaques, hachés en SHA-256 et rotatifs ; les mots de passe utilisent Argon2id.
- Ne jamais exposer `passwordHash`, les secrets ou les détails de connexion dans une réponse.
- Les migrations Prisma sont versionnées dans `prisma/migrations` et ne sont jamais modifiées après application partagée.
- `tsconfig.build.json` désactive l’incrémental pour garantir un `dist` complet avec `deleteOutDir`.

## Vérifications

- `pnpm --filter @brain/api lint`
- `pnpm --filter @brain/api typecheck`
- `pnpm --filter @brain/api test`
- `pnpm --filter @brain/api test:e2e`
- `pnpm --filter @brain/api build`
