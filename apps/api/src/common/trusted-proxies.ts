/**
 * Valeur du réglage Express `trust proxy`.
 *
 * Le navigateur passe par le serveur Next.js : sans ce réglage, tous les
 * visiteurs ont la même adresse et partagent les mêmes limites de débit.
 * `X-Forwarded-For` n'est cru que s'il vient du réseau privé (serveur Next.js,
 * reverse proxy). Un client public qui appelle l'API directement ne peut donc
 * pas choisir son adresse. Ne jamais remplacer par `true`.
 */
export const TRUSTED_PROXIES = 'loopback, linklocal, uniquelocal';
