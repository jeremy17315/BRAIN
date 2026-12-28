export interface ActionState {
  status: 'idle' | 'success' | 'error';
  message?: string;
  /** L'API n'a pas répondu : la modification peut être mise en attente. */
  unreachable?: boolean;
  /** Entrée de la file d'attente hors ligne créée par cet envoi. */
  queuedId?: string;
}

export const initialActionState: ActionState = { status: 'idle' };
