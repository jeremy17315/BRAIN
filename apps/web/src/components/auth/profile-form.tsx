'use client';

import { useActionState } from 'react';
import type { UserProfile } from '@brain/shared';
import { updateProfileAction } from '@/app/(protected)/actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { initialActionState } from '@/lib/form-state';

export function ProfileForm({ user }: { user: UserProfile }) {
  const [state, formAction, pending] = useActionState(updateProfileAction, initialActionState);

  return (
    <form action={formAction} className="space-y-5">
      <ActionFeedback state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="firstName">Prénom</Label>
          <Input
            id="firstName"
            name="firstName"
            defaultValue={user.firstName}
            required
            maxLength={100}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName">Nom</Label>
          <Input id="lastName" name="lastName" defaultValue={user.lastName ?? ''} maxLength={100} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Adresse email</Label>
        <Input id="email" value={user.email} readOnly disabled className="bg-slate-50" />
        <p className="text-xs text-slate-500">
          L’adresse de connexion n’est pas modifiable dans cette phase.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="avatarUrl">URL de l’avatar</Label>
        <Input
          id="avatarUrl"
          name="avatarUrl"
          type="url"
          defaultValue={user.avatarUrl ?? ''}
          placeholder="https://example.com/avatar.jpg"
          maxLength={2048}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="locale">Langue</Label>
          <select
            id="locale"
            name="locale"
            defaultValue={user.locale}
            className="h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="fr-FR">Français</option>
            <option value="en-US">English</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="timezone">Fuseau horaire IANA</Label>
          <Input
            id="timezone"
            name="timezone"
            defaultValue={user.timezone}
            placeholder="Europe/Paris"
            required
          />
        </div>
      </div>
      <Button
        type="submit"
        disabled={pending}
        className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
      >
        {pending ? 'Enregistrement…' : 'Enregistrer le profil'}
      </Button>
    </form>
  );
}
