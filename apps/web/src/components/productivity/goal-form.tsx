'use client';

import type { Category, Goal, Project } from '@brain/shared';
import { saveGoalAction } from '@/app/(protected)/knowledge-actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { useSyncedForm } from '@/components/sync/use-synced-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { priorityLabels, withLinkedProjects } from '@/lib/content';
import { goalFields, saveGoalOperation } from '@/lib/operations';

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

export function GoalForm({
  goal,
  categories,
  projects,
}: {
  goal?: Goal;
  categories: Category[];
  projects: Project[];
}) {
  const { state, pending, formProps } = useSyncedForm({
    action: saveGoalAction,
    operation: saveGoalOperation,
    fields: goal ? goalFields(goal) : undefined,
    version: goal?.version,
  });
  return (
    <form {...formProps} className="space-y-5">
      {goal ? <input type="hidden" name="id" value={goal.id} /> : null}
      <ActionFeedback state={state} />
      <div className="space-y-2">
        <Label htmlFor="title">Titre de l’objectif</Label>
        <Input id="title" name="title" defaultValue={goal?.title} required maxLength={200} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Résultat attendu</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={goal?.description ?? ''}
          rows={4}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="categoryId">Catégorie</Label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={goal?.category?.id ?? ''}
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
          <Label htmlFor="startDate">Début</Label>
          <Input id="startDate" name="startDate" type="date" defaultValue={goal?.startDate ?? ''} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="targetDate">Date cible</Label>
          <Input
            id="targetDate"
            name="targetDate"
            type="date"
            defaultValue={goal?.targetDate ?? ''}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="priority">Priorité</Label>
          <select
            id="priority"
            name="priority"
            defaultValue={goal?.priority ?? 'MEDIUM'}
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
            defaultValue={goal?.status ?? 'NOT_STARTED'}
            className={selectClass}
            disabled={goal?.status === 'ARCHIVED'}
          >
            <option value="NOT_STARTED">Non commencé</option>
            <option value="IN_PROGRESS">En cours</option>
            <option value="ON_HOLD">En pause</option>
            <option value="ACHIEVED">Atteint</option>
            <option value="ABANDONED">Abandonné</option>
            {goal?.status === 'ARCHIVED' ? <option value="ARCHIVED">Archivé</option> : null}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="progress">Progression (%)</Label>
          <Input
            id="progress"
            name="progress"
            type="number"
            min="0"
            max="100"
            defaultValue={goal?.progress ?? 0}
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="projectIds">Projets associés</Label>
        <select
          id="projectIds"
          name="projectIds"
          multiple
          size={6}
          defaultValue={goal?.projects.map((project) => project.id) ?? []}
          className="w-full rounded-lg border border-input bg-white px-2.5 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {withLinkedProjects(projects, goal?.projects).map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
        <p className="text-xs text-slate-500">
          Maintenez Ctrl/Cmd pour sélectionner plusieurs projets.
        </p>
      </div>
      <Button
        type="submit"
        disabled={pending}
        className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
      >
        {pending ? 'Enregistrement…' : goal ? 'Enregistrer' : 'Créer l’objectif'}
      </Button>
    </form>
  );
}
