# BRAIN

**Your Personal Project Manager**  
Capture your ideas. Build your projects. Achieve your goals.

## État du projet

Les **phases 1 à 5** sont implémentées :

- socle monorepo, Docker, Prisma et communication Web/API ;
- authentification, sessions, profil et protection des routes ;
- idées, catégories, tags et projets ;
- tâches, calendrier, notes, ressources, objectifs et archives ;
- dashboard avec statistiques réelles, recherche globale et historique d’activité.

La PWA et la synchronisation hors ligne sont décrites dans [docs/pwa-sync.md](docs/pwa-sync.md). Le mobile n’est pas encore implémenté. Aucune donnée fictive n’est utilisée.

## Stack

| Couche          | Version retenue                                     |
| --------------- | --------------------------------------------------- |
| Node.js         | 22                                                  |
| pnpm            | 12.29.0                                             |
| Next.js / React | 16.5.1 / 19                                         |
| NestJS          | 11                                                  |
| Prisma          | 6.19.0                                              |
| PostgreSQL      | 17                                                  |
| UI              | Tailwind CSS 4, shadcn/ui                           |
| Sécurité        | Argon2id, JWT, cookies HttpOnly, sessions rotatives |
| Tests           | Vitest, Supertest                                   |

## Démarrage rapide avec Docker

### Prérequis

- Docker Desktop avec Docker Compose v2.
- Les ports `3000`, `3001` et `5432` disponibles.

### Installation

```bash
cp .env.example .env
```

Dans `.env` :

1. remplacer le mot de passe dans `POSTGRES_PASSWORD` **et** `DATABASE_URL` ;
2. définir `JWT_ACCESS_SECRET` avec au moins 32 caractères aléatoires ;
3. décommenter et renseigner `SEED_OWNER_EMAIL`, `SEED_OWNER_PASSWORD` et `SEED_OWNER_FIRST_NAME`.

```bash
docker compose up -d --build
docker compose exec api pnpm --filter @brain/api prisma:migrate:deploy
docker compose exec api pnpm --filter @brain/api prisma:seed
docker compose ps
```

Le seed crée le propriétaire et ajoute les catégories initiales sans modifier les données existantes.

### Accès

- Connexion : <http://localhost:3000/login>
- Dashboard : <http://localhost:3000/dashboard>
- Brain Dump : <http://localhost:3000/ideas>
- Projets : <http://localhost:3000/projects>
- Tâches : <http://localhost:3000/tasks>
- Calendrier : <http://localhost:3000/calendar>
- Notes : <http://localhost:3000/notes>
- Ressources : <http://localhost:3000/resources>
- Objectifs : <http://localhost:3000/goals>
- Archives : <http://localhost:3000/archives>
- Recherche : <http://localhost:3000/search>
- Activité : <http://localhost:3000/activities>
- Swagger : <http://localhost:3001/docs>

### Commandes courantes

```bash
docker compose up -d --build
docker compose down
docker compose ps
docker compose logs -f
docker compose restart
```

`down` et `restart` conservent PostgreSQL et les pièces jointes. **Ne jamais utiliser `docker compose down -v` pour un arrêt courant.**

## Vérifications

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm prisma:validate
pnpm typecheck
pnpm lint
pnpm test
pnpm --filter @brain/api test:e2e
pnpm build
```

## Documentation

- [Architecture technique](docs/architecture.md)
- [Authentification](docs/authentication.md)
- [Idées et projets](docs/ideas-projects.md)
- [Productivité](docs/productivity.md)
- [Dashboard et recherche](docs/dashboard-search.md)
- [Modèle de données](docs/data-model.md)
- [Plan de développement](docs/development-plan.md)
- [Exploitation et sauvegardes](docs/operations.md)
- Rapports : [phase 1](docs/mission-01-report.md), [phase 2](docs/mission-02-report.md), [phase 3](docs/mission-03-report.md), [phase 4](docs/mission-04-report.md), [phase 5](docs/mission-05-report.md)

## Limites explicites

- L’inscription publique est volontairement absente.
- Le Kanban utilise un sélecteur de statut, sans glisser-déposer.
- Aucun historique rétroactif n’est fabriqué pour les données antérieures à la phase 5.
- Aucun worker de rappels ni notification locale avant le mobile.
- Docker et PostgreSQL 17 doivent être validés sur un hôte équipé.
