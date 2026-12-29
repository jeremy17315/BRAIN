# Exploitation de BRAIN

## 1. Environnements

- `docker-compose.yml` : développement avec sources montées et hot reload.
- `docker-compose.prod.yml` : images de production autonomes, sans code monté.
- `.env.example` : variables Docker de développement.
- `apps/api/.env.example` : exécution locale de l’API hors Docker.

Les fichiers `.env`, `.env.production` et les secrets ne sont jamais versionnés.

## 2. Développement Docker

```bash
cp .env.example .env
# Modifier les secrets et les URLs dans .env

docker compose up -d --build
docker compose exec api pnpm --filter @brain/api prisma:migrate:deploy
docker compose ps
docker compose logs -f
```

Commandes prises en charge :

```bash
docker compose up -d --build
docker compose down
docker compose ps
docker compose logs -f
docker compose restart
```

Après une modification des dépendances, reconstruire les images. Les volumes de `node_modules` évitent que le montage du code hôte masque les dépendances installées dans les images.

### Migrations de développement

Créer une migration après modification volontaire du schéma :

```bash
docker compose exec api pnpm --filter @brain/api prisma:migrate
```

Appliquer les migrations existantes :

```bash
docker compose exec api pnpm --filter @brain/api prisma:migrate:deploy
```

Générer Prisma Client et ouvrir Prisma Studio :

```bash
docker compose exec api pnpm --filter @brain/api prisma:generate
docker compose exec api pnpm --filter @brain/api prisma:studio
```

Ne pas utiliser `db push` sur un environnement contenant des données à conserver. Ne jamais modifier une migration déjà appliquée sur un autre environnement.

### Seeds

Le seed de phase 2 crée le propriétaire initial, sans données de démonstration. Renseigner les variables `SEED_OWNER_*` décrites dans `docs/authentication.md`, puis exécuter :

```bash
docker compose exec api pnpm --filter @brain/api prisma:seed
```

Le seed est non destructif : il conserve le profil et le mot de passe d’un compte existant, puis ajoute les catégories initiales manquantes avec `skipDuplicates`. Aucun contenu de démonstration n’est créé.

### Tests dans les conteneurs

```bash
docker compose exec api pnpm --filter @brain/api lint
docker compose exec api pnpm --filter @brain/api typecheck
docker compose exec api pnpm --filter @brain/api test
docker compose exec api pnpm --filter @brain/api test:e2e
docker compose exec web pnpm --filter @brain/web lint
docker compose exec web pnpm --filter @brain/web typecheck
```

## 3. Production

Créer `.env.production` à partir de `.env.example`, avec des secrets distincts et les URLs publiques finales. Définir `COOKIE_SECURE=true` derrière HTTPS. `NEXT_PUBLIC_API_URL` et `NEXT_PUBLIC_API_DOCS_URL` sont des arguments de build ; toute modification impose une reconstruction du Web.

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml build
docker compose --env-file .env.production -f docker-compose.prod.yml up -d db
docker compose --env-file .env.production -f docker-compose.prod.yml run --rm api pnpm --filter @brain/api prisma:migrate:deploy
docker compose --env-file .env.production -f docker-compose.prod.yml up -d
docker compose --env-file .env.production -f docker-compose.prod.yml ps
```

La production utilise un volume distinct de celui du développement. PostgreSQL n’est pas publié sur un port hôte par la composition de production.

Pour une exposition distante, placer les services derrière un reverse proxy HTTPS, restreindre les ports publiés, adapter `CORS_ORIGINS` et externaliser les secrets. La migration reste une étape contrôlée et n’est pas exécutée automatiquement au démarrage.

Les limites de connexion reposent sur l’adresse du visiteur. Le reverse proxy doit donc l’ajouter à `X-Forwarded-For` (Nginx : `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`) et joindre BRAIN par une adresse privée. Le port Web ne doit être accessible que par lui : un visiteur qui l’atteint directement peut écrire cet en-tête lui-même et contourner la limite.

### Vercel

Deux projets Vercel partent du même dépôt : le site (`apps/web`) et l’API (`apps/api`), réglés par leur `vercel.json`. Tout envoi sur `main` publie les deux. La publication de l’API applique d’abord les migrations en attente (`scripts/vercel-migrate.mjs`), en production seulement.

| Projet | Variables                                                                                      | Origine                   |
| ------ | ---------------------------------------------------------------------------------------------- | ------------------------- |
| API    | `DATABASE_URL`, `DATABASE_URL_UNPOOLED`                                                        | base Neon reliée          |
| API    | `BLOB_READ_WRITE_TOKEN`                                                                        | stockage Blob privé relié |
| API    | `JWT_ACCESS_SECRET`, `COOKIE_SECURE=true`, `CORS_ORIGINS`, `MAX_ATTACHMENT_SIZE_BYTES=4000000` | à définir                 |
| Site   | `API_INTERNAL_URL` (adresse de l’API, avec `/api/v1`)                                          | à définir                 |
| Les 2  | `API_WEB_SECRET` (même valeur, 32 caractères ou plus), `ENABLE_EXPERIMENTAL_COREPACK=1`        | à définir                 |

- `API_WEB_SECRET` réserve l’API au site. Il permet aussi de compter les essais de connexion par visiteur, car Vercel remplace `X-Forwarded-For` entre les deux projets.
- Vercel refuse les requêtes de plus de 4,5 Mo, d’où la limite de 4 Mo par fichier.
- Les compteurs d’essais sont en mémoire : ils repartent de zéro quand Vercel démarre un nouveau serveur.
- Avec `vercel deploy`, `.vercelignore` empêche l’envoi des fichiers `.env`. Ne pas le supprimer.

## 4. Persistance

Volumes utilisés :

- développement : `brain_postgres-data` et `brain_attachments-data` ;
- production : `brain-production_postgres-production-data` et `brain-production_attachments-production-data`.

Les commandes `down`, `restart` et `up` ne suppriment pas ces volumes. Ne pas utiliser `down -v`, `down --volumes` ni supprimer manuellement un volume de données.

## 5. Sauvegarde PostgreSQL

Créer le répertoire local, déjà ignoré par Git :

```bash
mkdir -p backups
```

Sauvegarde au format custom PostgreSQL :

```bash
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' > "backups/brain_$(date +%Y%m%d_%H%M%S).dump"
```

Pour la production, utiliser la même commande avec `--env-file .env.production -f docker-compose.prod.yml` après `docker compose`.

Bonnes pratiques :

- chiffrer et externaliser les sauvegardes ;
- conserver plusieurs générations ;
- sauvegarder aussi le volume des pièces jointes `attachments-data` avec une méthode cohérente avec le dump PostgreSQL ;
- vérifier régulièrement la restauration sur une base séparée.

## 6. Restauration PostgreSQL

**Opération destructive : sauvegarder l’état courant et confirmer le fichier avant de continuer.**

```bash
docker compose stop web api
cat backups/brain_YYYYMMDD_HHMMSS.dump | docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner'
docker compose start web api
docker compose logs -f api
```

Tester d’abord cette procédure sur un environnement jetable. Les commandes ci-dessus sont documentées mais n’ont pas pu être exécutées dans l’environnement de génération dépourvu de Docker.

## 7. Diagnostic

```bash
docker compose ps
docker compose logs --tail=200 db
docker compose logs --tail=200 api
docker compose logs --tail=200 web
curl http://localhost:3001/api/v1/health/live
curl http://localhost:3001/api/v1/health/ready
```

- **API live en échec** : vérifier le processus NestJS et sa configuration.
- **API live OK, ready 503** : vérifier PostgreSQL et `DATABASE_URL`.
- **Web indique API indisponible** : vérifier le réseau `brain-network`, `API_INTERNAL_URL` et le healthcheck API.
- **CORS** : vérifier que l’origine du navigateur figure exactement dans `CORS_ORIGINS`.
