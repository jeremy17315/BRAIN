# BRAIN Web

Frontend Next.js avec Tailwind CSS et shadcn/ui : authentification, contenus, productivité, dashboard statistique, recherche globale et historique d’activité.

## Commandes depuis la racine

```bash
pnpm --filter @brain/web dev
pnpm --filter @brain/web build
pnpm --filter @brain/web lint
pnpm --filter @brain/web typecheck
pnpm --filter @brain/web test
```

Variables : `API_INTERNAL_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_API_DOCS_URL`.

Les cookies sont HttpOnly et `src/proxy.ts` protège les espaces authentifiés. Les formulaires utilisent des Server Actions ; les statistiques sont calculées par NestJS. Guides : `../../docs/productivity.md`, `../../docs/dashboard-search.md`.
