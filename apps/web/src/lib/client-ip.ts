/**
 * En-tête à joindre à chaque appel de l'API fait au nom d'un visiteur.
 *
 * Sans lui, l'API ne voit que l'adresse du serveur Next.js : tous les visiteurs
 * partagent alors les mêmes limites et un seul peut bloquer la connexion de tous.
 * Next.js renseigne `X-Forwarded-For` lui-même en l'absence de reverse proxy.
 */
export function clientIpHeaders(incoming: Pick<Headers, 'get'>): Record<string, string> {
  const forwardedFor = incoming.get('x-forwarded-for');
  return forwardedFor ? { 'X-Forwarded-For': forwardedFor } : {};
}
