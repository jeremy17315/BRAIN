'use client';

import { ActionFeedback } from '@/components/auth/action-feedback';
import type { ActionState } from '@/lib/form-state';
import { statusOperation } from '@/lib/operations';
import { useSyncedForm } from './use-synced-form';

interface StatusSelectProps {
  type: 'project' | 'task';
  resource: { id: string; status: string; version: number };
  title: string;
  options: [value: string, label: string][];
  label: string;
  action: (id: string, formData: FormData) => Promise<ActionState>;
}

/** Liste déroulante qui enregistre le nouveau statut dès qu'il est choisi. */
export function StatusSelect({ type, resource, title, options, label, action }: StatusSelectProps) {
  const { state, formProps } = useSyncedForm({
    action: (_previousState, formData) => action(resource.id, formData),
    operation: (formData) => statusOperation(type, resource.id, formData, title),
    fields: { status: resource.status },
    version: resource.version,
  });

  return (
    <form {...formProps} className="space-y-2">
      <select
        name="status"
        defaultValue={resource.status}
        aria-label={label}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="h-8 w-full rounded-lg border border-input bg-white px-2 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
      {state.status === 'error' ? <ActionFeedback state={state} /> : null}
    </form>
  );
}
