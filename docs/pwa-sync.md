# Phase 6 — PWA et synchronisation hors ligne

Document de conception du socle PWA/sync livré en phase 6 (présentement : socle + tests).

## Objectif

Rendre l'application résiliente hors ligne : installable en PWA, documents
servis depuis le cache, mutations reportées dans une file d'attente
**idempotente**, puis **rejouées** dès que le réseau revient — avec
détection explicite des conflits de version.

## Architecture retenue

### Service worker (`apps/web/public/sw.js`)

- Assets statiques (`/_next/static/*`, icônes, manifest) : **cache-first**.
- Documents/navigations : **network-first**, fallback cache, puis
  `/offline.html` en dernier recours.
- `/api/*` : **jamais mis en cache** (toujours réseau).
- Version du cache contenue dans `VERSION` ; les entrées périmées sont
  purgées à l'activation.

### Manifest (`apps/web/public/manifest.webmanifest`)

PWA installable (`standalone`, theme `#111c3d`, icon `/icon.svg`).

### Outbox hors ligne (`apps/web/src/lib/sync/`)

- `store.ts` — interface `SyncStorage` (list/put/remove/count des entrées,
  liste des conflits) avec deux implémentations :
  - `IndexedDBSyncStorage` (navigateur, bases `brain-offline-sync`,
    stores `outbox` et `conflicts`) ;
  - `MemorySyncStorage` (tests / fallback Node).
- `outbox.ts` — construction des entrées (`buildOutboxEntry`) avec
  garde d'idempotence : l'`id` de l'entrée **est** la clé
  `Idempotency-Key`. Re-enqueue = remplacement, jamais de doublon.
- `flush.ts` — `flushOutbox()` rejoue les entrées **ancienne d'abord** :
  - en-têtes `Idempotency-Key` + `If-Match: <expectedVersion>` quand requis ;
  - succès (2xx) → entrée supprimée ;
  - `409` → conflit enregistré (`SyncConflict` dans le store) et entrée
    retirée (ne peut pas être rejouée telle quelle) ;
  - autre erreur ou panne réseau → entrée conservée pour réessai ;
  - la fonction **ne throw jamais** — l'outbox ne casse jamais le caller.
- `index.ts` — barrel d'exports + singleton `getSyncStorage()`.

### Proxy BFF (`apps/web/src/app/api/v1/[...path]/route.ts`)

Les rejeux hors ligne passent par des appels **same-origin** vers
`/api/v1/*` (le BFF Next transmet les cookies et les en-têtes
`If-Match`/`Idempotency-Key` à l'API), plutôt qu'un appel direct depuis le
navigateur vers le port de l'API (CORS, erreurs de cookies).

### Détection de conflits de version (API)

La mock API valide `If-Match` / `expectedVersion` contre la version stockée
et répond `409` avec `{ serverVersion, expectedVersion }`. Le schéma (`version` par ressource) sert de fondement optimiste.

### Comportement utilisateur

- `OfflineBanner` (client) affiche la connexion hors ligne, le nombre
  d'entrées en attente et le nombre de conflits ; rejoue automatiquement
  sur l'événement `online`.
- `SwRegistration` (client) enregistre le service worker au montage.

## Comment tester

- Tests unitaires (`apps/web/src/lib/sync/*.test.ts`, vitest) :
  idempotence, ordre des entrées, headers de version, déclenchement des
  conflits 409, conservation des entrées en échec/panne réseau.
- En dev : `Next` sur 3001 + mock sur 3002 ; l'onglet hors ligne
  (DevTools → Offline) affiche la bannière et la file se rejoue au retour
  du réseau.

## Limites / suites prévues

- L'outbox est **appliqué par le client** — les Server Actions
  existantes ne passent pas encore par la couche sync (intégration
  progressive par ressource ; l'infrastructure est prête).
- Les conflits sont visibles dans la bannière ; une résolution manuelle
  dédiée (UI de conflit) n'est pas encore livrée.
- Dupliquer/transformer/supprimer via l'outbox partagent les invariants
  (idempotence + versions), mais les effets compensatoires détaillés
  (ex. suppression définitive) restent à traiter par métier.
- Pas de mode offline-first complet (miroir IndexedDB des lectures) en
  phase 6 : seules les mutations sont reportées.
