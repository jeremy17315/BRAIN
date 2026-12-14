'use client';

import { useActionState, useEffect, useRef } from 'react';
import { changePasswordAction } from '@/app/(protected)/actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { initialActionState } from '@/lib/form-state';

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePasswordAction, initialActionState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === 'success') {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-5">
      <ActionFeedback state={state} />
      <div className="space-y-2">
        <Label htmlFor="currentPassword">Mot de passe actuel</Label>
        <Input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          maxLength={128}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="newPassword">Nouveau mot de passe</Label>
          <Input
            id="newPassword"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmation">Confirmation</Label>
          <Input
            id="confirmation"
            name="confirmation"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
          />
        </div>
      </div>
      <p className="text-xs leading-5 text-slate-500">
        12 caractères minimum, avec une majuscule, une minuscule et un chiffre. Les autres sessions
        seront révoquées.
      </p>
      <Button type="submit" disabled={pending} variant="outline">
        {pending ? 'Modification…' : 'Modifier le mot de passe'}
      </Button>
    </form>
  );
}
