import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PaginationControlsProps {
  basePath: string;
  page: number;
  totalPages: number;
  total: number;
  query: Record<string, string | undefined>;
}

export function PaginationControls({
  basePath,
  page,
  totalPages,
  total,
  query,
}: PaginationControlsProps) {
  function href(target: number): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value) {
        params.set(key, value);
      }
    }
    params.set('page', String(target));
    return `${basePath}?${params.toString()}`;
  }

  if (totalPages <= 1) {
    return <p className="text-sm text-slate-500">{total} élément(s)</p>;
  }

  return (
    <nav className="flex items-center justify-between" aria-label="Pagination">
      <p className="text-sm text-slate-500">
        {total} élément(s) · page {page} sur {totalPages}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Button variant="outline" size="sm" render={<Link href={href(page - 1)} />}>
            <ChevronLeft /> Précédent
          </Button>
        ) : null}
        {page < totalPages ? (
          <Button variant="outline" size="sm" render={<Link href={href(page + 1)} />}>
            Suivant <ChevronRight />
          </Button>
        ) : null}
      </div>
    </nav>
  );
}
