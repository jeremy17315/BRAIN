'use client';

import type { FormEvent, ReactNode } from 'react';
import type { SyncRequest } from '@brain/shared';
import { useSyncedAction } from '@/components/sync/use-synced-action';
import { Button } from '@/components/ui/button';
import type { ActionState } from '@/lib/form-state';

interface ConfirmActionProps {
  action: (formData: FormData) => Promise<ActionState | void>;
  /** Appel de l'API équivalent, pour le mettre en attente hors ligne. Absent : en ligne seulement. */
  operation?: SyncRequest;
  /** Version affichée de la ressource, pour détecter une modification faite ailleurs. */
  version?: number;
  confirmation?: string;
  children: ReactNode;
  variant?: 'default' | 'outline' | 'ghost' | 'destructive';
  size?: 'default' | 'sm' | 'xs' | 'lg' | 'icon';
  className?: string;
}

export function ConfirmAction({
  action,
  operation,
  version,
  confirmation,
  children,
  variant = 'outline',
  size = 'sm',
  className,
}: ConfirmActionProps) {
  const { submit, error, isQueued } = useSyncedAction({ action, operation, version });

  function confirm(event: FormEvent<HTMLFormElement>) {
    if (confirmation && !window.confirm(confirmation)) {
      event.preventDefault();
    }
  }

  return (
    <form action={submit} onSubmit={confirm} className="inline-flex flex-wrap items-center gap-2">
      <Button
        type="submit"
        variant={variant}
        size={size}
        className={className}
        disabled={isQueued}
        title={isQueued ? 'En attente de synchronisation' : undefined}
      >
        {children}
      </Button>
      {error ? (
        <span role="alert" className="max-w-xs text-xs text-red-700">
          {error}
        </span>
      ) : null}
    </form>
  );
}
