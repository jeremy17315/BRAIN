'use client';

import { useActionState, useEffect, useRef } from 'react';
import { Lightbulb } from 'lucide-react';
import { quickCreateIdeaAction } from '@/app/(protected)/content-actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { initialActionState } from '@/lib/form-state';

export function QuickIdeaForm() {
  const [state, formAction, pending] = useActionState(quickCreateIdeaAction, initialActionState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === 'success') {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <div className="space-y-3">
      <form ref={formRef} action={formAction} className="flex flex-col gap-3 sm:flex-row">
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
