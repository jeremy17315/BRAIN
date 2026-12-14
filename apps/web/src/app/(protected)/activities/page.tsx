import Link from 'next/link';
import { ActivityFeed } from '@/components/insights/activity-feed';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { getActivities } from '@/lib/content-api';
import { entityLabels } from '@/lib/insights';
import { readSearchParams } from '@/lib/search-params';
import type { RawSearchParams } from '@/lib/search-params';

export default async function ActivitiesPage({ searchParams }: { searchParams: RawSearchParams }) {
  const values = await readSearchParams(searchParams);
  const activities = await getActivities({ limit: 50, entityType: values.entityType });
  return (
    <div className="space-y-7">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">
          Historique d’activité
        </h1>
        <p className="mt-2 text-slate-600">
          Les 50 dernières mutations enregistrées dans votre espace.
        </p>
      </section>
      <form
        method="get"
        action="/activities"
        className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4"
      >
        <div className="space-y-2">
          <Label htmlFor="entityType">Type d’élément</Label>
          <select
            id="entityType"
            name="entityType"
            defaultValue={values.entityType ?? ''}
            className="h-9 rounded-lg border border-input bg-white px-2.5 text-sm"
          >
            <option value="">Tous</option>
            {Object.entries(entityLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit">Filtrer</Button>
        <Button type="button" variant="outline" render={<Link href="/activities" />}>
          Réinitialiser
        </Button>
      </form>
      <ActivityFeed activities={activities} />
    </div>
  );
}
