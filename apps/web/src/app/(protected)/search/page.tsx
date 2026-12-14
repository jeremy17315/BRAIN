import Link from 'next/link';
import { Search } from 'lucide-react';
import type { SearchableEntityType } from '@brain/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDate } from '@/lib/content';
import { getSearch } from '@/lib/content-api';
import { entityLabels, searchHref } from '@/lib/insights';
import { readSearchParams } from '@/lib/search-params';
import type { RawSearchParams } from '@/lib/search-params';

const types: SearchableEntityType[] = ['IDEA', 'PROJECT', 'TASK', 'NOTE', 'GOAL', 'RESOURCE'];

export default async function SearchPage({ searchParams }: { searchParams: RawSearchParams }) {
  const values = await readSearchParams(searchParams);
  const query = (values.q ?? '').trim();
  const selected = values.types
    ?.split(',')
    .filter((type): type is SearchableEntityType => types.includes(type as SearchableEntityType));
  const response =
    query.length >= 2
      ? await getSearch({ q: query, types: selected?.join(','), limit: 30 })
      : { query, results: [] };

  return (
    <div className="space-y-7">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">Recherche globale</h1>
        <p className="mt-2 text-slate-600">
          Retrouvez vos idées, projets, tâches, notes, objectifs et ressources.
        </p>
      </section>
      <form
        method="get"
        action="/search"
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            name="q"
            defaultValue={query}
            placeholder="Au moins 2 caractères…"
            aria-label="Recherche globale"
            required
            minLength={2}
            className="h-11 flex-1"
          />
          <Button type="submit" className="h-11 bg-[#111c3d] text-white hover:bg-[#1d2c55]">
            <Search /> Rechercher
          </Button>
        </div>
        <fieldset className="flex flex-wrap gap-3">
          <legend className="mb-2 text-xs font-medium text-slate-500">Types</legend>
          {types.map((type) => (
            <label key={type} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="types"
                value={type}
                defaultChecked={selected?.includes(type)}
                className="size-4"
              />
              {entityLabels[type]}
            </label>
          ))}
        </fieldset>
      </form>
      <section className="space-y-3">
        <p className="text-sm text-slate-500">
          {query.length >= 2
            ? `${response.results.length} résultat(s) pour « ${query} »`
            : 'Saisissez au moins deux caractères.'}
        </p>
        {response.results.map((result) => (
          <Link
            key={`${result.type}:${result.id}`}
            href={searchHref(result.type, result.id)}
            className="block rounded-xl border border-slate-200 bg-white p-4 hover:bg-slate-50"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{entityLabels[result.type]}</Badge>
              {result.status ? <Badge variant="outline">{result.status}</Badge> : null}
              <span className="text-xs text-slate-400">{formatDate(result.updatedAt)}</span>
            </div>
            <h2 className="mt-2 font-medium text-[#111c3d]">{result.title}</h2>
            {result.excerpt ? (
              <p className="mt-1 line-clamp-2 text-sm text-slate-600">{result.excerpt}</p>
            ) : null}
          </Link>
        ))}
        {query.length >= 2 && response.results.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Search className="mx-auto mb-3 size-7 text-violet-500" />
            <p className="text-slate-500">Aucun résultat dans les types sélectionnés.</p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
