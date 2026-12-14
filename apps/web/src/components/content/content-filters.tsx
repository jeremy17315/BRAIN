import Link from 'next/link';
import type { Category } from '@brain/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ideaStatusLabels, priorityLabels, projectStatusLabels } from '@/lib/content';

interface ContentFiltersProps {
  type: 'ideas' | 'projects';
  categories: Category[];
  values: Record<string, string | undefined>;
  view?: string;
}

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

export function ContentFilters({ type, categories, values, view }: ContentFiltersProps) {
  const statuses = type === 'ideas' ? ideaStatusLabels : projectStatusLabels;
  const basePath = `/${type}`;
  return (
    <form
      method="get"
      action={basePath}
      className="rounded-xl border border-slate-200 bg-white p-4"
    >
      {view ? <input type="hidden" name="view" value={view} /> : null}
      <div className="grid items-end gap-4 md:grid-cols-2 lg:grid-cols-6">
        <div className="space-y-2 lg:col-span-2">
          <Label htmlFor="q">Recherche</Label>
          <Input id="q" name="q" defaultValue={values.q} placeholder="Titre, description…" />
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
          <Label htmlFor="status">Statut</Label>
          <select
            id="status"
            name="status"
            defaultValue={values.status ?? ''}
            className={selectClass}
          >
            <option value="">Actifs</option>
            {Object.entries(statuses).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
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
          <Label htmlFor="sort">Tri</Label>
          <select
            id="sort"
            name="sort"
            defaultValue={values.sort ?? 'recent'}
            className={selectClass}
          >
            <option value="recent">Plus récents</option>
            <option value="oldest">Plus anciens</option>
            <option value="title">Titre</option>
            {type === 'projects' ? <option value="deadline">Échéance</option> : null}
          </select>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Button type="submit" size="sm" className="bg-[#111c3d] text-white hover:bg-[#1d2c55]">
          Appliquer
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          render={<Link href={view ? `${basePath}?view=${view}` : basePath} />}
        >
          Réinitialiser
        </Button>
      </div>
    </form>
  );
}
