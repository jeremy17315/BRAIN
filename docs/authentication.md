# Authentification et utilisateurs

## 1. Créer le propriétaire initial

BRAIN n’expose volontairement pas d’inscription publique. Le premier compte est créé par une commande explicite.

Dans `.env` :

1. définir `JWT_ACCESS_SECRET` avec une valeur aléatoire d’au moins 32 caractères ;
2. décommenter et renseigner `SEED_OWNER_EMAIL`, `SEED_OWNER_PASSWORD` et `SEED_OWNER_FIRST_NAME` ;
3. utiliser un mot de passe de 12 à 128 caractères avec majuscule, minuscule et chiffre.

Puis :

```bash
docker compose up -d --build
docker compose exec api pnpm --filter @brain/api prisma:migrate:deploy
docker compose exec api pnpm --filter @brain/api prisma:seed
```

Le seed est non destructif : si l’email existe déjà, il ne modifie ni le mot de passe ni le profil. Il ajoute les catégories initiales manquantes sans écraser les personnalisations. Les variables `SEED_OWNER_*` peuvent être retirées de `.env` après la création, suivies de `docker compose up -d api`.

Hors Docker, les mêmes variables sont lues depuis `apps/api/.env` et la commande racine est `pnpm prisma:seed`.

## 2. Endpoints

| Méthode | Route                       | Accès             | Fonction                                       |
| ------- | --------------------------- | ----------------- | ---------------------------------------------- |
| POST    | `/api/v1/auth/login`        | Public, 5/min/IP  | Connexion et création de session               |
| POST    | `/api/v1/auth/refresh`      | Public, 30/min/IP | Rotation du refresh token                      |
| POST    | `/api/v1/auth/logout`       | Public            | Révocation de la session                       |
| GET     | `/api/v1/auth/me`           | Protégé           | Utilisateur courant                            |
| GET     | `/api/v1/users/me`          | Protégé           | Profil courant                                 |
| PATCH   | `/api/v1/users/me`          | Protégé           | Prénom, nom, avatar, langue, fuseau            |
| PATCH   | `/api/v1/users/me/password` | Protégé           | Mot de passe et révocation des autres sessions |

Toutes les autres routes sont protégées par défaut. Seuls les endpoints techniques et les routes d’authentification nécessaires portent `@Public()`.

Les limites sont comptées par visiteur, pas par compte : personne ne peut bloquer la connexion d’un autre en se trompant de mot de passe à sa place. Le serveur Next.js transmet l’adresse du visiteur dans `X-Forwarded-For` (`apps/web/src/lib/client-ip.ts`) ; tout nouvel appel de l’API fait au nom d’un visiteur doit la joindre. L’API ne croit cet en-tête que s’il vient du réseau privé (`apps/api/src/common/trusted-proxies.ts`).

## 3. Jetons et sessions

- Mot de passe : **Argon2id**, jamais renvoyé par l’API.
- Access token : JWT HS256, durée par défaut de 900 secondes, avec `sub`, `sid`, `jti`, issuer et audience.
- Refresh token : 32 octets aléatoires encodés en base64url ; seul son hash SHA-256 est stocké.
- Session : expiration, dernière utilisation, agent utilisateur, IP et date de révocation.
- Refresh : mise à jour conditionnelle de l’ancien hash ; une double utilisation concurrente est refusée.
- Guard : vérification du JWT **et** de la session active en base. Une déconnexion ou révocation invalide donc immédiatement l’accès.
- Changement de mot de passe : vérification de l’ancien, refus d’un mot de passe identique et révocation des autres sessions dans une transaction.

## 4. Cookies Web

| Cookie          | Contenu       | Portée |
| --------------- | ------------- | ------ |
| `brain_access`  | Access token  | `/`    |
| `brain_refresh` | Refresh token | `/`    |

Le cookie de refresh couvre tout le site : le proxy Next.js en a besoin sur chaque page pour renouveler la session, et la déconnexion pour la révoquer.

Les deux cookies sont `HttpOnly` et `SameSite=Lax`. `COOKIE_SECURE=true` est requis derrière HTTPS en production. `COOKIE_DOMAIN` reste vide pour une installation locale.

La route Next.js `POST /api/v1/auth/login` transmet les cookies de l’API mais retire les tokens du JSON retourné au navigateur. Aucun token n’est écrit dans `localStorage`.

## 5. Renouvellement côté Next.js

Le fichier `apps/web/src/proxy.ts` couvre toutes les pages protégées et le téléchargement des pièces jointes :

1. un access token non expiré poursuit normalement ;
2. un access token expiré déclenche `/auth/refresh` avec le cookie de refresh ;
3. les nouveaux cookies sont transmis au navigateur et à la requête serveur courante ;
4. un refresh refusé efface les cookies et redirige vers `/login` ;
5. les requêtes simultanées partagent un même refresh pendant 10 secondes, en mémoire du serveur Next.js ; entre plusieurs serveurs, l’API redonne le même jeton pendant 30 secondes ;
6. si l’API est indisponible, la redirection conserve les cookies.

Le décodage de l’expiration dans le proxy ne constitue pas une vérification de sécurité. Le layout protégé appelle systématiquement `/users/me` ; NestJS vérifie la signature, l’expiration, la session et l’utilisateur.

Les Server Actions de profil et de mot de passe réalisent également leurs appels authentifiés auprès de l’API. Elles ne font pas confiance au proxy seul.

## 6. Utilisation mobile future

Expo utilisera les mêmes endpoints :

- `Authorization: Bearer <accessToken>` pour les requêtes ;
- `refreshToken` dans le body de `/auth/refresh` et `/auth/logout` ;
- stockage dans le stockage sécurisé de l’OS en phase 7 ;
- rotation du token après chaque refresh.

Aucune API mobile distincte n’est nécessaire.

## 7. Isolation et erreurs

- Les endpoints de profil utilisent exclusivement l’identifiant issu du JWT vérifié.
- Aucun endpoint n’accepte un `userId` arbitraire.
- Les futurs modules filtreront chaque ressource par le `userId` authentifié et vérifieront le propriétaire des associations.
- Les erreurs de connexion sont génériques pour ne pas révéler l’existence d’un compte.
- Les réponses de profil sont converties en `UserProfile` et excluent `passwordHash`, tokens et secrets.

## 8. Validation à réaliser avec PostgreSQL

Les tests automatisés utilisent un PrismaService simulé avec Argon2, JWT et cookies réels. Sur Docker Desktop, valider également :

1. création du propriétaire par seed ;
2. connexion avec le bon et le mauvais mot de passe ;
3. ouverture de `/dashboard` et `/profile` ;
4. modification du profil et du mot de passe ;
5. refresh après expiration de l’accès ;
6. déconnexion puis refus de l’ancien access token ;
7. persistance du compte après `docker compose restart`.
