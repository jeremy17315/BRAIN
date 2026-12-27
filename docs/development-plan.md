# Plan de développement et risques

## Principe de validation

Chaque phase est livrée avec ses fichiers, commandes, tests, anomalies et limites. Une phase n’est validée qu’après exécution des vérifications possibles et revue explicite. Les modules métier ne sont pas développés en parallèle du socle.

## Phasage

| Phase                | Contenu et critère de sortie                                                            | État                                                                                                                                                                      |
| -------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 — Fondations       | Monorepo, Docker, PostgreSQL 17, Prisma, Next.js/NestJS, communication et documentation | Socle réalisé ; validation Docker sur hôte équipé restante                                                                                                                |
| 2 — Authentification | Argon2id, sessions rotatives, profil, guards, isolation par utilisateur, tests d’accès  | Implémentée et testée ; validation PostgreSQL restante                                                                                                                    |
| 3 — Idées et projets | Catégories, Brain Dump, transformation transactionnelle, projets et vues                | Implémentée et testée ; validation PostgreSQL restante                                                                                                                    |
| 4 — Productivité     | Tâches/sous-tâches, calendrier, notes, ressources, objectifs, archives                  | Implémentée et testée ; validation PostgreSQL restante                                                                                                                    |
| 5 — Dashboard        | Statistiques SQL réelles, recherche globale, activités                                  | Implémentée et testée ; validation PostgreSQL restante                                                                                                                    |
| 6 — PWA et sync      | Cache, IndexedDB, outbox idempotente, conflits et tests réseau                          | Démarrée : socle PWA (manifest, service worker, fallback hors ligne), outbox idempotente IndexedDB, rejeu same-origin via proxy BFF, détection de conflits (409) et tests |
| 7 — Mobile           | Expo, API partagée, notifications locales et synchronisation                            | Non commencée                                                                                                                                                             |
| 8 — Finalisation     | Tests unitaires/intégration/fonctionnels/sécurité et guides finaux                      | Non commencée                                                                                                                                                             |

## Dépendances entre phases

1. L’isolation utilisateur de phase 2 précède toute exposition de données métier.
2. Les catégories et tags précèdent les filtres des idées et projets.
3. Les tâches précèdent la progression, le calendrier et le dashboard.
4. Les activités sont ajoutées aux mutations avant les statistiques d’historique.
5. Les contrats de synchronisation réutilisent les versions définies dans le schéma.
6. Le mobile consomme les mêmes contrats et endpoints que le Web.

## Risques techniques et traitement

| Risque                                                  | Impact                                              | Traitement                                                                                |
| ------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Docker absent de l’environnement de génération          | Builds de conteneurs et persistance non prouvés ici | Dockerfiles/Compose fournis ; validation obligatoire sur Docker Desktop avant exposition  |
| Hot reload sur Docker Desktop                           | Latence ou événements fichiers non reçus            | Volumes dédiés aux `node_modules`, polling activé pour les watchers                       |
| Montées de version rapides de Next.js/NestJS            | Incompatibilités de pairs                           | Versions figées par lockfile ; NestJS 11 aligné avec Config/Swagger                       |
| Mot de passe dans `DATABASE_URL`                        | Connexion impossible si caractères spéciaux         | Mot de passe URL-safe ou encodage documenté                                               |
| Fuites entre utilisateurs                               | Incident de sécurité                                | `userId`, guards, filtres systématiques et tests d’isolation dès la phase 2               |
| Associations N-N entre propriétaires différents         | Références croisées illégitimes                     | Vérification transactionnelle des deux propriétaires dans chaque service                  |
| Recherche plein texte sur gros volumes                  | Lenteur                                             | Indexes actuels puis trigrammes/plein texte après mesure en phase 5                       |
| Conflits hors ligne                                     | Perte de modifications                              | Versions optimistes, idempotence et conflit explicite                                     |
| `BIGINT` des attachments non sérialisable en JSON natif | Erreurs API                                         | Contrats de réponse avec conversion contrôlée en phase 4                                  |
| Fichiers stockés sur disque local                       | Sauvegarde et déploiement distribué                 | Abstraction de stockage et sauvegarde coordonnée ; stockage objet possible ultérieurement |
| Restauration PostgreSQL non testée                      | Perte de données                                    | Procédure documentée et exercice de restauration avant exposition                         |

## Points à valider avant la phase 2

1. `docker compose up -d --build` aboutit sur la machine cible.
2. La migration initiale s’applique sur PostgreSQL 17.
3. Les trois services deviennent sains.
4. La page Web affiche API et PostgreSQL opérationnels.
5. Une création puis un redémarrage sans `-v` conservent les données.
6. La procédure de sauvegarde est exécutée une première fois.

## Points à valider avant la phase 3

1. Le seed crée le propriétaire sans révéler son mot de passe.
2. La connexion réelle aboutit et les deux cookies HttpOnly sont présents.
3. `/dashboard` et `/profile` sont accessibles avec une session et redirigent sans session.
4. Le profil et le mot de passe sont modifiés puis persistés après redémarrage.
5. Le refresh renouvelle les cookies et un ancien token est refusé.
6. La déconnexion révoque immédiatement l’accès API.

## Points à valider avant la phase 4

1. Le seed ajoute les catégories initiales sans doublon.
2. Les idées sont capturées, modifiées, filtrées, archivées et restaurées.
3. La transformation conserve le lien et les tags, sans doublon concurrent.
4. Les projets sont créés, dupliqués et modifiés dans les trois vues.
5. Le Kanban persiste les changements de statut.
6. Les données et la progression restent correctes après redémarrage.

## Points à valider avant la phase 5

1. Les tâches et sous-tâches modifient réellement la progression des projets.
2. Le calendrier affiche les échéances réelles et les événements personnels.
3. Les notes, ressources et objectifs persistent avec leurs associations.
4. Les fichiers sont téléversés, téléchargés et conservés après redémarrage.
5. Les archives restaurent les relations et la purge supprime les fichiers.
6. Les rappels sont visibles dans le calendrier avec leur cible.

## Points à valider avant la phase 6

1. Les compteurs du dashboard évoluent après chaque mutation réelle.
2. La recherche retrouve les six types de contenu sans fuite entre utilisateurs.
3. Les activités sont enregistrées et filtrables avec leurs liens.
4. Les graphiques utilisent les mêmes données que les cartes.
5. Les statistiques et l’historique persistent après redémarrage.
