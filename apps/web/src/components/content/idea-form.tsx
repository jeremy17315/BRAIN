'use client';

import Link from 'next/link';
import type { Category, Idea } from '@brain/shared';
import { saveIdeaAction } from '@/app/(protected)/content-actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { useSyncedForm } from '@/components/sync/use-synced-form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ideaStatusLabels, priorityLabels } from '@/lib/content';
import { ideaFields, saveIdeaOperation } from '@/lib/operations';

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

export function IdeaForm({ idea, categories }: { idea?: Idea; categories: Category[] }) {
  const { state, pending, formProps } = useSyncedForm({
    action: saveIdeaAction,
    operation: saveIdeaOperation,
    fields: idea ? ideaFields(idea) : undefined,
    version: idea?.version,
  });
  const transformed = idea?.status === 'TRANSFORMED';
  const archived = idea?.status === 'ARCHIVED';

  return (
    <form {...formProps} className="space-y-6">
      {idea ? <input type="hidden" name="id" value={idea.id} /> : null}
      <ActionFeedback state={state} />
      {transformed && idea.transformedProject ? (
        <Alert>
          <AlertDescription>
            Cette idée est liée au projet{' '}
            <Link
              href={`/projects/${idea.transformedProject.id}`}
              className="font-medium underline"
            >
              {idea.transformedProject.name}
            </Link>
            . Son statut reste « Transformée ».
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="title">Titre</Label>
        <Input id="title" name="title" defaultValue={idea?.title} required maxLength={200} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={idea?.description ?? ''}
          rows={4}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="categoryId">Catégorie</Label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={idea?.category?.id ?? ''}
            className={selectClass}
          >
            <option value="">Sans catégorie</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="priority">Priorité</Label>
          <select
            id="priority"
            name="priority"
            defaultValue={idea?.priority ?? 'MEDIUM'}
            className={selectClass}
          >
            {Object.entries(priorityLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {!transformed && !archived ? (
          <div className="space-y-2">
            <Label htmlFor="status">Statut</Label>
            <select
              id="status"
              name="status"
              defaultValue={idea?.status ?? 'NEW'}
              className={selectClass}
            >
              {(['NEW', 'TO_STUDY', 'PLANNED', 'ABANDONED'] as const).map((status) => (
                <option key={status} value={status}>
                  {ideaStatusLabels[status]}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="tags">Tags</Label>
        <Input
          id="tags"
          name="tags"
          defaultValue={idea?.tags.map((tag) => tag.name).join(', ') ?? ''}
          placeholder="recherche, mobile, prioritaire"
        />
        <p className="text-xs text-slate-500">Séparez les tags par des virgules.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Notes complémentaires</Label>
        <Textarea id="notes" name="notes" defaultValue={idea?.notes ?? ''} rows={6} />
      </div>
      <Button
        type="submit"
        disabled={pending}
        className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
      >
        {pending ? 'Enregistrement…' : idea ? 'Enregistrer les modifications' : 'Créer l’idée'}
      </Button>
    </form>
  );
}
