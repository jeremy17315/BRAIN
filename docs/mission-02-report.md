# Rapport — Phase 2 : authentification et utilisateurs

## Fonctionnalités réalisées

- Création non destructive du propriétaire initial par seed sécurisé.
- Connexion avec email normalisé et vérification Argon2id.
- JWT d’accès courts avec identifiant unique et session associée.
- Refresh tokens opaques, hachés et rotatifs.
- Révocation à la déconnexion et vérification de la session à chaque requête protégée.
- Limitation des tentatives de connexion et de refresh.
- Protection globale par défaut des routes API.
- Lecture et modification du profil courant.
- Changement de mot de passe avec révocation des autres sessions.
- Page de connexion, dashboard protégé sans données fictives et page de profil.
- Cookies HttpOnly, proxy de renouvellement Next.js et déconnexion Web.
- Contrats `UserProfile` et `AuthResponse` partagés.

## Fichiers principaux

| Zone             | Fichiers                                                                            |
| ---------------- | ----------------------------------------------------------------------------------- |
| Auth API         | `apps/api/src/auth/*` : controller, service, guard, cookies, DTO et types           |
| Utilisateurs     | `apps/api/src/users/*` : controller, service et DTO                                 |
| Sécurité commune | `apps/api/src/common/decorators/*`, configuration et guards dans `app.module.ts`    |
| Seed             | `apps/api/prisma/seed.ts`, scripts `prisma:seed`                                    |
| Web              | `src/app/login`, `src/app/(protected)`, `src/app/api/v1/auth/login`, `src/proxy.ts` |
| Composants       | `src/components/auth/*`, composants shadcn Input/Label/Alert                        |
| Contrats         | `packages/shared/src/index.ts`                                                      |
| Configuration    | `.env.example`, `apps/api/.env.example`, deux fichiers Compose                      |
| Documentation    | `docs/authentication.md`, `docs/mission-02-report.md` et guides mis à jour          |

## Tests exécutés

| Vérification                        | Résultat                                  |
| ----------------------------------- | ----------------------------------------- |
| Tests unitaires API                 | 8 réussis                                 |
| Tests HTTP API avec Prisma simulé   | 9 réussis                                 |
| Tests proxy et route de login Web   | 7 réussis                                 |
| **Total**                           | **24 tests réussis**                      |
| Typecheck Web/API/shared            | Réussi                                    |
| Lint Web/API                        | Réussi, zéro erreur et zéro avertissement |
| Build Next.js/NestJS                | Réussi                                    |
| GET `/login`                        | HTTP 200                                  |
| GET `/dashboard` sans session       | HTTP 307 vers `/login`                    |
| GET `/users/me` sans jeton          | HTTP 401                                  |
| Login invalide via Next.js → NestJS | HTTP 400 de validation                    |
| Swagger                             | 10 chemins documentés                     |

Les tests couvrent notamment l’absence de `passwordHash`, les cookies HttpOnly, l’accès Bearer/cookie, la rotation, le rejeu d’un refresh token, la révocation, le profil et le changement de mot de passe.

## Corrections apportées pendant les tests

- Normalisation explicite de `COOKIE_SECURE=false` avant conversion des variables.
- Ajout d’un `jti` aléatoire pour distinguer deux JWT émis dans la même seconde.
- Secret fourni explicitement à la vérification JWT.
- Vérification de la session en base pour bloquer immédiatement les tokens révoqués.
- Retrait des tokens du JSON de connexion Web.
- Désactivation de l’incrémental TypeScript pour `tsconfig.build.json` : `deleteOutDir` pouvait sinon laisser des fichiers JS inchangés absents de `dist`.

## Limites restantes

1. Docker et PostgreSQL 17 ne sont pas disponibles dans l’environnement de génération : le parcours complet avec persistance réelle reste à exécuter sur Docker Desktop.
2. Les tests HTTP API utilisent un PrismaService simulé ; Argon2, les JWT, les guards et les cookies sont réels.
3. Le seed est typé et documenté, mais n’a pas été exécuté contre une base réelle ici.
4. Aucun module idées, projets, tâches ou autre gestion de contenu n’est commencé.

## Avant la phase 3

Suivre `docs/authentication.md` pour créer le propriétaire, puis valider connexion, profil, refresh, changement de mot de passe, déconnexion et persistance sur PostgreSQL 17.
