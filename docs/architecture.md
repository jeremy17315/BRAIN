# Architecture technique de BRAIN

## 1. Décisions structurantes

BRAIN utilise un monorepo pnpm avec deux clients partageant une seule API REST NestJS. La logique métier résidera dans les services de l’API, jamais dans les composants Next.js ou React Native.

- **Web** : Next.js App Router, TypeScript strict, Tailwind CSS et shadcn/ui.
- **API** : NestJS 11 ESM, TypeScript strict, controllers fins et services injectables.
- **Données** : PostgreSQL 17, Prisma 6, migrations versionnées.
- **Contrats** : paquet `@brain/shared` compilé vers `dist`, importé par le Web et l’API.
- **Infrastructure** : Docker Compose pour le développement et une composition de production distincte.
- **Mobile** : Expo/React Native en phase 7, sans seconde API métier.

NestJS 11 est aligné avec les versions officielles de `@nestjs/config` et `@nestjs/swagger` utilisées. Prisma est volontairement figé en 6.19.0 pour reproduire les installations et éviter une montée de version majeure non validée.

## 2. Flux de communication

```text
Utilisateur
   |
   +--> Next.js :3000 ----------------+
   |       |                         |
   |       | API_INTERNAL_URL        | NEXT_PUBLIC_API_URL
   |       v                         v
   +--> Expo (phase 7) --------> NestJS :3001/api/v1
                                   |
                                   +--> Swagger /docs
                                   +--> PrismaService
                                           |
                                           v
                                    PostgreSQL :5432
                                           |
                                    volume persistant
```

Dans Docker, le serveur Next.js joint `http://api:3001/api/v1`. Le navigateur et le mobile utilisent l’URL publique configurée. Aucun secret serveur n’est exposé avec une variable `NEXT_PUBLIC_`.

### Endpoints de la mission 1

| Méthode | Route                  | Rôle                              |
| ------- | ---------------------- | --------------------------------- |
| GET     | `/api/v1`              | Informations publiques du service |
| GET     | `/api/v1/health/live`  | Liveness du processus, sans base  |
| GET     | `/api/v1/health`       | Readiness API + PostgreSQL        |
| GET     | `/api/v1/health/ready` | Alias explicite de readiness      |
| GET     | `/docs`                | Interface Swagger                 |
| GET     | `/docs/json`           | Document OpenAPI                  |

La readiness exécute `SELECT 1` via Prisma et retourne HTTP 503 sans divulguer l’erreur de connexion si PostgreSQL est indisponible.

## 3. Arborescence cible du monorepo

Les répertoires marqués « phase ultérieure » sont une cible d’architecture, pas des fonctionnalités déjà livrées.

```text
BRAIN/
├── apps/
│   ├── web/
│   │   ├── src/
│   │   │   ├── app/                    # Routes App Router
│   │   │   ├── components/
│   │   │   │   ├── foundation/         # État du socle
│   │   │   │   └── ui/                 # Composants shadcn/ui
│   │   │   └── lib/                    # Client API et utilitaires
│   │   ├── public/
│   │   ├── Dockerfile
│   │   ├── components.json
│   │   └── next.config.ts
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── migrations/
│   │   │   └── schema.prisma
│   │   ├── src/
│   │   │   ├── config/
│   │   │   ├── health/
│   │   │   ├── prisma/
│   │   │   ├── auth/                   # Implémenté en phase 2
│   │   │   ├── users/                  # Implémenté en phase 2
│   │   │   ├── ideas/                  # Implémenté en phase 3
│   │   │   ├── projects/               # Implémenté en phase 3
│   │   │   ├── tasks/                  # Implémenté en phase 4
│   │   │   ├── categories/             # Implémenté en phase 3
│   │   │   ├── goals/                  # Implémenté en phase 4
│   │   │   ├── calendar/               # Implémenté en phase 4
│   │   │   ├── notes/                  # Implémenté en phase 4
│   │   │   ├── resources/              # Implémenté en phase 4
│   │   │   ├── attachments/            # Implémenté en phase 4
│   │   │   ├── tags/                   # Implémenté en phase 3
│   │   │   ├── reminders/              # Implémenté en phase 4
│   │   │   ├── archives/               # Implémenté en phase 4
│   │   │   ├── dashboard/              # Implémenté en phase 5
│   │   │   ├── activities/             # Implémenté en phase 5
│   │   │   ├── search/                 # Implémenté en phase 5
│   │   │   ├── sync/                   # Phase 6
│   │   │   └── common/                 # Décorateurs et socle commun
│   │   ├── test/
│   │   └── Dockerfile
│   └── mobile/                         # Phase 7 — Expo React Native
├── packages/
│   └── shared/
│       ├── src/index.ts                # Contrats partagés
│       └── dist/                       # Sortie compilée, non versionnée
├── docker/postgres/
├── docs/
├── docker-compose.yml                  # Développement, hot reload
├── docker-compose.prod.yml             # Production autonome
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── package.json
├── tsconfig.base.json
└── .env.example
```

## 4. Organisation backend à appliquer

Chaque module métier suivra cette séparation :

```text
module/
├── module.controller.ts       # HTTP, authentification, codes de retour
├── module.service.ts          # Cas d’usage et transactions
├── module.repository.ts       # Si un accès Prisma spécifique le justifie
├── dto/                       # Entrées validées et réponses
└── module.service.spec.ts
```

Règles :

1. Le controller ne contient pas de requête Prisma.
2. Toute ressource possédée est filtrée par `userId`.
3. Les associations entre deux ressources vérifient qu’elles appartiennent au même utilisateur.
4. Les opérations composées, comme la transformation d’une idée, sont transactionnelles.
5. Les réponses ne sérialisent jamais `passwordHash`, les tokens ou les secrets.
6. Les activités sont écrites dans la même transaction que la mutation métier lorsque cela est requis.

## 5. Frontend et contrats

- Les Server Components assurent les lectures initiales lorsque cela est pertinent.
- Les appels dynamiques de la page de statut sont placés sous `Suspense` et ne sont pas mis en cache.
- Les formulaires futurs délèguent les mutations à l’API ; ils ne recalculent pas les règles métier.
- `@brain/shared` contient les contrats stables, pas d’accès à la base ni de logique serveur.
- shadcn/ui est initialisé dans `apps/web/components.json` ; les composants sont locaux et personnalisables.

## 6. Sécurité prévue par couche

### Déjà présent dans le socle

- Validation des variables d’environnement au démarrage.
- Helmet et en-têtes de sécurité.
- CORS limité à une liste explicite d’origines.
- `ValidationPipe` global avec whitelist et rejet des champs inconnus.
- Requêtes paramétrées par Prisma.
- Secrets uniquement dans l’environnement ; `.env` ignoré par Git et Docker.
- Erreurs de readiness sans détail sensible.

### Authentification implémentée en phase 2

- Hachage Argon2id des mots de passe.
- Access tokens courts avec `jti` et refresh tokens aléatoires avec rotation.
- Hash seul du refresh token en base, révocation et vérification via `Session`.
- Cookies HttpOnly/SameSite pour le Web ; `Secure` configurable et requis derrière HTTPS.
- Limitation des tentatives de connexion et de refresh.
- Guard global par défaut, routes publiques explicites et identité utilisateur issue du JWT vérifié.
- Proxy Next.js de renouvellement, puis revalidation du profil par l’API.
- Stockage sécurisé Expo prévu en phase 7.

### Phases fichiers et production

- Allowlist MIME, taille configurable, nom de stockage opaque et vérification du propriétaire.
- Stockage hors racine publique et téléchargement autorisé par l’API.
- HTTPS par reverse proxy lors d’une exposition réseau.
- Sauvegardes PostgreSQL et tests de restauration.

## 7. Stratégie hors ligne

Le Web garde les modifications non envoyées dans IndexedDB (détails dans [pwa-sync.md](pwa-sync.md)). Expo utilisera un stockage local adapté et les mêmes en-têtes :

1. Clé d’idempotence créée par le client pour chaque modification (`Idempotency-Key`).
2. Contrainte unique serveur `(userId, key)` : un rejeu renvoie le résultat déjà obtenu.
3. Version connue du client envoyée dans `If-Match`.
4. Incrément atomique de `version` côté serveur.
5. Conflit explicite si la version serveur diffère ; aucun écrasement silencieux des ressources versionnées.
6. Rejeu de la file dans l’ordre au retour réseau et choix laissé à l’utilisateur en cas de conflit.

Les suppressions logiques et les dates `updatedAt` permettent de propager les changements sans perdre l’historique nécessaire à la synchronisation.

## 8. Évolutivité

- Le modèle possède déjà `userId` sur les ressources possédées.
- Les vues Kanban utiliseront `position` sans dupliquer le statut.
- La recherche globale de phase 5 pourra ajouter des indexes trigrammes PostgreSQL après mesure.
- L’IA future pourra être un module NestJS séparé consommant les services métier ; aucune dépendance IA n’est présente dans le MVP.
