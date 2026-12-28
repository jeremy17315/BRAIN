'use client';

import type { Category, Idea, Project } from '@brain/shared';
import { saveProjectAction, transformIdeaAction } from '@/app/(protected)/content-actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { useSyncedForm } from '@/components/sync/use-synced-form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { priorityLabels, projectStatusLabels } from '@/lib/content';
import { projectFields, saveProjectOperation } from '@/lib/operations';

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50';
const editableStatuses = [
  'IDEA',
  'TO_PLAN',
  'PLANNED',
  'IN_PROGRESS',
  'ON_HOLD',
  'COMPLETED',
  'ABANDONED',
] as const;

interface ProjectFormProps {
  project?: Project;
  idea?: Idea;
  categories: Category[];
}

export function ProjectForm({ project, idea, categories }: ProjectFormProps) {
  const { state, pending, formProps } = useSyncedForm({
    action: idea ? transformIdeaAction : saveProjectAction,
    // La transformation crée un projet à partir de l'idée : elle attend d'être en ligne.
    operation: idea ? undefined : saveProjectOperation,
    fields: project ? projectFields(project) : undefined,
    version: project?.version,
  });
  const source = project ?? idea;
  const archived = project?.status === 'ARCHIVED';

  return (
    <form {...formProps} className="space-y-8">
      {source ? <input type="hidden" name="id" value={source.id} /> : null}
      <ActionFeedback state={state} />
      {idea ? (
        <Alert>
          <AlertDescription>
            La transformation conservera le lien avec cette idée et copiera ses tags. L’idée restera
            consultable avec le statut « Transformée ».
          </AlertDescription>
        </Alert>
      ) : null}

      <section className="space-y-5">
        <h2 className="border-b border-slate-200 pb-2 font-medium text-[#111c3d]">
          Informations générales
        </h2>
        <div className="space-y-2">
          <Label htmlFor="name">Nom du projet</Label>
          <Input
            id="name"
            name="name"
            defaultValue={project?.name ?? idea?.title ?? ''}
            required
            maxLength={200}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            name="description"
            defaultValue={source?.description ?? ''}
            rows={4}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="objective">Objectif</Label>
          <Textarea
            id="objective"
            name="objective"
            defaultValue={project?.objective ?? ''}
            rows={3}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="categoryId">Catégorie</Label>
            <select
              id="categoryId"
              name="categoryId"
              defaultValue={source?.category?.id ?? ''}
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
              defaultValue={source?.priority ?? 'MEDIUM'}
              className={selectClass}
            >
              {Object.entries(priorityLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="status">Statut</Label>
            <select
              id="status"
              name="status"
              defaultValue={project?.status ?? 'TO_PLAN'}
              className={selectClass}
              disabled={archived}
            >
              {archived ? <option value="ARCHIVED">Archivé</option> : null}
              {editableStatuses.map((status) => (
                <option key={status} value={status}>
                  {projectStatusLabels[status]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="border-b border-slate-200 pb-2 font-medium text-[#111c3d]">
          Planification et ressources
        </h2>
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="startDate">Date de début</Label>
            <Input
              id="startDate"
              name="startDate"
              type="date"
              defaultValue={project?.startDate ?? ''}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="deadline">Date limite</Label>
            <Input
              id="deadline"
              name="deadline"
              type="date"
              defaultValue={project?.deadline ?? ''}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="budget">Budget prévisionnel (€)</Label>
            <Input
              id="budget"
              name="budget"
              type="number"
              min="0"
              step="0.01"
              defaultValue={project?.budget ?? ''}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="coverImageUrl">Image de couverture (URL)</Label>
          <Input
            id="coverImageUrl"
            name="coverImageUrl"
            type="url"
            defaultValue={project?.coverImageUrl ?? ''}
            placeholder="https://example.com/couverture.jpg"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="technologies">Technologies</Label>
          <Input
            id="technologies"
            name="technologies"
            defaultValue={project?.technologies.join(', ') ?? ''}
            placeholder="Next.js, NestJS, PostgreSQL"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tags">Tags</Label>
          <Input
            id="tags"
            name="tags"
            defaultValue={source?.tags.map((tag) => tag.name).join(', ') ?? ''}
            placeholder="web, personnel, innovation"
          />
          <p className="text-xs text-slate-500">
            Séparez les technologies et les tags par des virgules.
          </p>
        </div>
      </section>

      <Button
        type="submit"
        disabled={pending}
        className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
      >
        {pending
          ? 'Enregistrement…'
          : idea
            ? 'Transformer en projet'
            : project
              ? 'Enregistrer les modifications'
              : 'Créer le projet'}
      </Button>
    </form>
  );
}
