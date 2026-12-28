'use client';

import type { Category, Project, Resource } from '@brain/shared';
import { saveResourceAction } from '@/app/(protected)/knowledge-actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { useSyncedForm } from '@/components/sync/use-synced-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { withLinkedProjects } from '@/lib/content';
import { resourceFields, saveResourceOperation } from '@/lib/operations';

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50';
const types = [
  ['LINK', 'Lien Internet'],
  ['DOCUMENTATION', 'Documentation'],
  ['GITHUB_REPOSITORY', 'Dépôt GitHub'],
  ['IMAGE', 'Image'],
  ['PDF', 'Document PDF'],
  ['FILE', 'Fichier'],
  ['OTHER', 'Autre'],
] as const;

export function ResourceForm({
  resource,
  categories,
  projects,
}: {
  resource?: Resource;
  categories: Category[];
  projects: Project[];
}) {
  const { state, pending, formProps } = useSyncedForm({
    action: saveResourceAction,
    operation: saveResourceOperation,
    fields: resource ? resourceFields(resource) : undefined,
    version: resource?.version,
  });
  return (
    <form {...formProps} className="space-y-5">
      {resource ? <input type="hidden" name="id" value={resource.id} /> : null}
      <ActionFeedback state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="type">Type</Label>
          <select
            id="type"
            name="type"
            defaultValue={resource?.type ?? 'LINK'}
            className={selectClass}
          >
            {types.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="title">Titre</Label>
          <Input id="title" name="title" defaultValue={resource?.title} required maxLength={200} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="url">URL</Label>
        <Input
          id="url"
          name="url"
          type="url"
          defaultValue={resource?.url ?? ''}
          placeholder="https://…"
        />
        <p className="text-xs text-slate-500">
          Requise pour un lien, une documentation ou un dépôt GitHub. Les fichiers peuvent être
          ajoutés après création.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={resource?.description ?? ''}
          rows={4}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="categoryId">Catégorie</Label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={resource?.category?.id ?? ''}
            className={selectClass}
          >
            <option value="">Aucune</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="projectId">Projet</Label>
          <select
            id="projectId"
            name="projectId"
            defaultValue={resource?.project?.id ?? ''}
            className={selectClass}
          >
            <option value="">Aucun</option>
            {withLinkedProjects(projects, resource?.project).map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <Button
        type="submit"
        disabled={pending}
        className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
      >
        {pending ? 'Enregistrement…' : resource ? 'Enregistrer' : 'Créer la ressource'}
      </Button>
    </form>
  );
}
