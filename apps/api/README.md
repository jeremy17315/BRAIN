# BRAIN API

API REST NestJS centrale : authentification, contenus, productivité, dashboard, recherche globale et activités.

## Commandes depuis la racine

```bash
pnpm --filter @brain/api dev
pnpm --filter @brain/api build
pnpm --filter @brain/api lint
pnpm --filter @brain/api typecheck
pnpm --filter @brain/api test
pnpm --filter @brain/api test:e2e
pnpm --filter @brain/api prisma:seed
```

Les endpoints sont exposés sous `/api/v1` et documentés sur `/docs`. Toutes les ressources et statistiques sont isolées par utilisateur.

Guides : `../../docs/authentication.md`, `../../docs/ideas-projects.md`, `../../docs/productivity.md`, `../../docs/dashboard-search.md`.
