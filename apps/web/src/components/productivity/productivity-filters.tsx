import Link from 'next/link';
import type { Category, Project } from '@brain/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

export function ProductivityFilters({
  kind,
  categories,
  projects,
  values,
}: {
  kind: 'notes' | 'resources' | 'goals';
  categories: Category[];
  projects: Project[];
  values: Record<string, string | undefined>;
}) {
  const path = `/${kind}`;
  return (
    <form method="get" action={path} className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="grid items-end gap-4 md:grid-cols-3 lg:grid-cols-6">
        <div className="space-y-2">
          <Label htmlFor="q">Recherche</Label>
          <Input id="q" name="q" defaultValue={values.q} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="categoryId">Catégorie</Label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={values.categoryId ?? ''}
            className={selectClass}
          >
            <option value="">Toutes</option>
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
        {kind === 'resources' ? (
          <div className="space-y-2">
            <Label htmlFor="type">Type</Label>
            <select id="type" name="type" defaultValue={values.type ?? ''} className={selectClass}>
              <option value="">Tous</option>
              <option value="LINK">Lien</option>
              <option value="DOCUMENTATION">Documentation</option>
              <option value="GITHUB_REPOSITORY">GitHub</option>
              <option value="IMAGE">Image</option>
              <option value="PDF">PDF</option>
              <option value="FILE">Fichier</option>
              <option value="OTHER">Autre</option>
            </select>
          </div>
        ) : null}
        {kind === 'goals' ? (
          <div className="space-y-2">
            <Label htmlFor="status">Statut</Label>
            <select
              id="status"
              name="status"
              defaultValue={values.status ?? ''}
              className={selectClass}
            >
              <option value="">Actifs</option>
              <option value="NOT_STARTED">Non commencé</option>
              <option value="IN_PROGRESS">En cours</option>
              <option value="ON_HOLD">En pause</option>
              <option value="ACHIEVED">Atteint</option>
              <option value="ABANDONED">Abandonné</option>
              <option value="ARCHIVED">Archivé</option>
            </select>
          </div>
        ) : null}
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
            <option value="updated">Modification</option>
            {kind === 'goals' ? <option value="target">Date cible</option> : null}
          </select>
        </div>
        <label className="flex h-9 items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="archived"
            value="true"
            defaultChecked={values.archived === 'true'}
            className="size-4"
          />{' '}
          Archives
        </label>
      </div>
      <div className="mt-4 flex gap-2">
        <Button type="submit" size="sm">
          Appliquer
        </Button>
        <Button type="button" variant="outline" size="sm" render={<Link href={path} />}>
          Réinitialiser
        </Button>
      </div>
    </form>
  );
}
