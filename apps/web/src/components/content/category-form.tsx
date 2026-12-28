'use client';

import type { Category } from '@brain/shared';
import { deleteCategoryAction, saveCategoryAction } from '@/app/(protected)/content-actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { useSyncedForm } from '@/components/sync/use-synced-form';
import { ConfirmAction } from '@/components/content/confirm-action';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { categoryFields, lifecycleOperation, saveCategoryOperation } from '@/lib/operations';

export function CategoryForm({ category }: { category?: Category }) {
  const { state, pending, formProps } = useSyncedForm({
    action: saveCategoryAction,
    operation: saveCategoryOperation,
    fields: category ? categoryFields(category) : undefined,
  });

  const fields = (
    <form {...formProps} className="space-y-4">
      {category ? <input type="hidden" name="id" value={category.id} /> : null}
      <ActionFeedback state={state} />
      <div className="space-y-2">
        <Label htmlFor={category ? `name-${category.id}` : 'new-name'}>Nom</Label>
        <Input
          id={category ? `name-${category.id}` : 'new-name'}
          name="name"
          defaultValue={category?.name ?? ''}
          required
          maxLength={100}
          placeholder="Nom de la catégorie"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor={category ? `color-${category.id}` : 'new-color'}>Couleur</Label>
          <Input
            id={category ? `color-${category.id}` : 'new-color'}
            name="color"
            defaultValue={category?.color ?? '#64748B'}
            pattern="#[0-9A-Fa-f]{6}"
            title="Format #RRGGBB"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={category ? `icon-${category.id}` : 'new-icon'}>Icône</Label>
          <Input
            id={category ? `icon-${category.id}` : 'new-icon'}
            name="icon"
            defaultValue={category?.icon ?? ''}
            maxLength={50}
            placeholder="folder"
          />
        </div>
      </div>
      <Button
        type="submit"
        disabled={pending}
        size="sm"
        className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
      >
        {pending ? 'Enregistrement…' : category ? 'Enregistrer' : 'Créer la catégorie'}
      </Button>
    </form>
  );

  if (!category) {
    return <div className="rounded-xl border border-slate-200 bg-white p-5">{fields}</div>;
  }

  return (
    <details className="rounded-xl border border-slate-200 bg-white p-5">
      <summary className="flex cursor-pointer items-center gap-3 font-medium text-[#111c3d]">
        <span
          className="size-3 rounded-full"
          style={{ backgroundColor: category.color ?? '#64748B' }}
        />
        {category.name}
      </summary>
      <div className="mt-5 space-y-4">
        {fields}
        <ConfirmAction
          action={deleteCategoryAction.bind(null, category.id)}
          operation={lifecycleOperation('category', category.id, 'delete', category.name)}
          confirmation="Supprimer cette catégorie ? Les idées et projets associés seront conservés sans catégorie active."
          variant="destructive"
          size="sm"
        >
          Supprimer la catégorie
        </ConfirmAction>
      </div>
    </details>
  );
}
