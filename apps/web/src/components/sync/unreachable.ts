import type { ActionState } from '@/lib/form-state';

/**
 * Le serveur n'a pas répondu à une Server Action : `fetch` a échoué, ou un
 * intermédiaire (reverse proxy, portail Wi-Fi) a répondu à sa place.
 */
export function isUnreachable(error: unknown): boolean {
  return (
    error instanceof TypeError ||
    (error instanceof Error && error.message.includes('unexpected response'))
  );
}

export const ONLINE_ONLY: ActionState = {
  status: 'error',
  message: 'Cette action demande une connexion. Réessayez une fois en ligne.',
};

export const NOT_STORED: ActionState = {
  status: 'error',
  message:
    'Le serveur est injoignable et cet appareil n’a pas pu garder la modification. Elle n’est pas enregistrée.',
};
