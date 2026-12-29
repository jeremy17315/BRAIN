/**
 * En-têtes à joindre à chaque appel de l'API fait au nom d'un visiteur.
 *
 * Sans l'adresse du visiteur, l'API ne voit que celle du serveur Next.js : tous
 * partagent alors les mêmes limites et un seul peut bloquer la connexion de tous.
 * Next.js renseigne `X-Forwarded-For` lui-même en l'absence de reverse proxy.
 *
 * Sur Vercel, l'hébergeur remplace cet en-tête entre les deux serveurs :
 * `API_WEB_SECRET` prouve à l'API que l'appel vient de ce serveur, et qu'elle
 * peut croire l'adresse transmise à part (`apps/api/src/common/trusted-web.ts`).
 */
export function clientIpHeaders(incoming: Pick<Headers, 'get'>): Record<string, string> {
  const forwardedFor = incoming.get('x-forwarded-for');
  const headers: Record<string, string> = forwardedFor ? { 'X-Forwarded-For': forwardedFor } : {};
  const secret = process.env.API_WEB_SECRET;
  if (secret) {
    headers['X-Brain-Web-Secret'] = secret;
    const clientIp = forwardedFor?.split(',')[0]?.trim();
    if (clientIp) headers['X-Brain-Client-Ip'] = clientIp;
  }
  return headers;
}
