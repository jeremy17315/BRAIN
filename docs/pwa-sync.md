# Phase 6 — PWA et synchronisation hors ligne

BRAIN reste utilisable sans connexion : les pages déjà vues s'ouvrent depuis le
cache, et les modifications sont gardées sur l'appareil puis envoyées dans
l'ordre au retour du réseau, sans doublon et sans écraser ce qui a changé
ailleurs.

## Parcours d'une modification

1. Un formulaire (`useSyncedForm`) ou un bouton (`useSyncedAction`) appelle sa
   Server Action, avec une clé d'idempotence créée par le navigateur.
2. Si le serveur est injoignable, la même modification entre dans la file
   d'attente avec **la même clé** : si le serveur l'avait en fait reçue, le rejeu
   ne l'appliquera pas une seconde fois.
3. La file est rejouée au retour du réseau, à l'ouverture d'une page, au retour
   sur l'onglet, puis toutes les 30 secondes tant qu'il reste des entrées.
4. `SyncPanel` montre ce qui attend, ce qui a été refusé et les conflits.

Les Server Actions et la file construisent leurs requêtes avec les mêmes
fonctions (`apps/web/src/lib/operations.ts`). Les dates y sont lues en UTC,
comme elles sont affichées, quel que soit le fuseau de l'appareil.

## File d'attente (`apps/web/src/lib/sync/`)

- `store.ts` : base IndexedDB `brain-offline-sync`. Chaque entrée appartient à un
  compte (`userId`) et n'est ni montrée ni envoyée sous un autre.
- `flush.ts` : rejoue une entrée à la fois, de la plus ancienne à la plus
  récente, un seul onglet à la fois (`navigator.locks`).
- `conflicts.ts` : enchaînement des versions et choix de l'utilisateur.
- `changes.ts` : ne garde que les champs modifiés, et les décrit à l'écran.
- `offline-pages.ts` : met en cache les pages visitées par les liens et les pages
  de création (idée, tâche, projet, note).

| Réponse au rejeu                              | Effet                                          |
| --------------------------------------------- | ---------------------------------------------- |
| 2xx, ou 404 sur une suppression               | Entrée retirée                                 |
| 409 `VERSION_CONFLICT`                        | Entrée conservée, l'utilisateur tranche        |
| Autre 4xx                                     | Entrée conservée, refus affiché avec son motif |
| 401, ou 403 `SYNC_USER_MISMATCH`              | Rejeu suspendu jusqu'à la reconnexion          |
| 408, 425, 429, 5xx, réponse non JSON, coupure | Rejeu interrompu, nouvel essai automatique     |

Une entrée ne quitte donc la file que si le serveur confirme l'avoir appliquée,
ou si l'utilisateur l'abandonne.

## Garanties de l'API

- **`Idempotency-Key`** (`apps/api/src/idempotency/`) : la clé est réservée dans
  la table `IdempotencyRecord` avant l'exécution, son unicité départage deux
  requêtes simultanées. Un rejeu reçoit `{ id, version }`, sans le contenu : il
  survivrait sinon à une suppression définitive. Une requête échouée libère sa
  clé. Les enregistrements sont gardés 30 jours. Une requête interrompue par un
  arrêt de l'API est reprise après 2 minutes ; si l'arrêt a eu lieu entre
  l'écriture et son enregistrement, elle peut être appliquée deux fois.
- **`If-Match`** : version connue du client, vérifiée à la modification et à la
  suppression des idées, projets, tâches, notes, objectifs, ressources et
  événements. La condition est aussi dans le `UPDATE`, donc deux écritures
  simultanées ne peuvent pas passer toutes les deux.
- **`X-Sync-User`** : compte auteur de la modification. L'API refuse le rejeu si
  la session ouverte est celle d'un autre compte.

Les catégories, rappels et sous-tâches n'ont pas cette vérification : la dernière
modification envoyée l'emporte.

## Relais (`apps/web/src/app/api/v1/[...path]/route.ts`)

Les rejeux passent par des appels same-origin vers `/api/v1/*`. Seules les
ressources synchronisables sont relayées ; tout autre chemin répond `404`.
`/auth/*` ne doit jamais être ajouté : sa réponse contient les tokens.
`src/proxy.ts` renouvelle la session avant le relais, et répond `401` ou `503` en
JSON au lieu de rediriger.

## Service worker (`apps/web/public/sw.js`)

- Fichiers statiques : cache d'abord. Pages : réseau d'abord, puis cache, puis
  `/offline.html`. `/api/*` : jamais en cache.
- Les pages en cache contiennent des données privées : la page de connexion
  supprime tous les caches `brain-documents-*` (`src/lib/offline-cache.ts`).
- Le service worker n'existe qu'en production et demande HTTPS ou `localhost`.

## Limites

- Demandent une connexion : transformer une idée en projet, ajouter ou supprimer
  un fichier, suppression définitive, profil, mot de passe, recherche.
- Un élément créé hors ligne n'apparaît dans les listes qu'une fois envoyé. D'ici
  là, il est visible et annulable dans le panneau de synchronisation.
- Les listes consultées hors ligne montrent l'état de la dernière visite.
- À la déconnexion, les modifications non envoyées restent sur l'appareil, en
  clair dans IndexedDB, jusqu'à la prochaine connexion du même compte. BRAIN
  demande une confirmation dans ce cas.
- La table `SyncOperation`, prévue à la conception, n'est pas utilisée.

## Tester

- Tests : `apps/web/src/lib/sync/*.test.ts`, `apps/web/src/lib/operations.test.ts`,
  `apps/api/src/idempotency/*.spec.ts`, `apps/api/test/sync.e2e-spec.ts`.
- À la main, sur une version de production : ouvrir une tâche, arrêter le serveur
  web, modifier la tâche, recharger la page, puis relancer le serveur. Pour un
  conflit, modifier la même tâche depuis un autre navigateur pendant la coupure.
