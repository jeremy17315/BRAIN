import Link from 'next/link';
import type { Project } from '@brain/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { priorityLabels } from '@/lib/content';

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

export function TaskFilters({
  projects,
  values,
  view,
}: {
  projects: Project[];
  values: Record<string, string | undefined>;
  view: string;
}) {
  return (
    <form method="get" action="/tasks" className="rounded-xl border border-slate-200 bg-white p-4">
      <input type="hidden" name="view" value={view} />
      <div className="grid items-end gap-4 md:grid-cols-3 lg:grid-cols-6">
        <div className="space-y-2">
          <Label htmlFor="q">Recherche</Label>
          <Input id="q" name="q" defaultValue={values.q} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="projectId">Projet</Label>
          <select
            id="projectId"
            name="projectId"
            defaultValue={values.projectId ?? ''}
            className={selectClass}
          >
            <option value="">Tous</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Statut</Label>
          <select
            id="status"
            name="status"
            defaultValue={values.status ?? ''}
            className={selectClass}
          >
            <option value="">Tous</option>
            <option value="TODO">À faire</option>
            <option value="IN_PROGRESS">En cours</option>
            <option value="WAITING">En attente</option>
            <option value="DONE">Terminé</option>
            <option value="CANCELLED">Annulé</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="priority">Priorité</Label>
          <select
            id="priority"
            name="priority"
            defaultValue={values.priority ?? ''}
            className={selectClass}
          >
            <option value="">Toutes</option>
            {Object.entries(priorityLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="due">Échéance</Label>
          <select id="due" name="due" defaultValue={values.due ?? ''} className={selectClass}>
            <option value="">Toutes</option>
            <option value="overdue">En retard</option>
            <option value="today">Aujourd’hui</option>
            <option value="week">7 jours</option>
            <option value="none">Sans échéance</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="sort">Tri</Label>
          <select
            id="sort"
            name="sort"
            defaultValue={values.sort ?? 'recent'}
            className={selectClass}
          >
            <option value="recent">Récents</option>
            <option value="oldest">Anciens</option>
            <option value="title">Titre</option>
            <option value="due">Échéance</option>
          </select>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Button type="submit" size="sm">
          Appliquer
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          render={<Link href={`/tasks?view=${view}`} />}
        >
          Réinitialiser
        </Button>
      </div>
    </form>
  );
}
