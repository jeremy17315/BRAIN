'use client';

import { Lightbulb } from 'lucide-react';
import { quickCreateIdeaAction } from '@/app/(protected)/content-actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { useSyncedForm } from '@/components/sync/use-synced-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { quickIdeaOperation } from '@/lib/operations';

export function QuickIdeaForm() {
  const { state, pending, formProps } = useSyncedForm({
    action: quickCreateIdeaAction,
    operation: quickIdeaOperation,
  });

  return (
    <div className="space-y-3">
      <form {...formProps} className="flex flex-col gap-3 sm:flex-row">
        <Input
          name="title"
          aria-label="Titre de la nouvelle idée"
          placeholder="Capturez une idée en une phrase…"
          required
          maxLength={200}
          className="h-11 flex-1 bg-white"
        />
        <Button
          type="submit"
          disabled={pending}
          className="h-11 bg-[#111c3d] text-white hover:bg-[#1d2c55]"
        >
          <Lightbulb />
          {pending ? 'Capture…' : 'Capturer'}
        </Button>
      </form>
      <ActionFeedback state={state} />
    </div>
  );
}
