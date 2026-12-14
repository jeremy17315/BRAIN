import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
}: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <Icon className="mx-auto mb-4 size-8 text-violet-500" />
      <h2 className="text-lg font-medium text-[#111c3d]">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{description}</p>
      <Button
        className="mt-5 bg-[#111c3d] text-white hover:bg-[#1d2c55]"
        render={<Link href={actionHref} />}
      >
        {actionLabel}
      </Button>
    </div>
  );
}
