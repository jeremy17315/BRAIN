import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { ActionState } from '@/lib/form-state';

export function ActionFeedback({ state }: { state: ActionState }) {
  if (state.status === 'idle') {
    return null;
  }

  return (
    <Alert
      variant={state.status === 'error' ? 'destructive' : 'default'}
      className={
        state.status === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : ''
      }
    >
      {state.status === 'success' ? <CheckCircle2 /> : <AlertCircle />}
      <AlertDescription>{state.message}</AlertDescription>
    </Alert>
  );
}
