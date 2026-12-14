import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export function StatsCard({
  icon: Icon,
  label,
  value,
  detail,
  tone = 'violet',
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  detail: string;
  tone?: 'violet' | 'green' | 'orange' | 'blue';
}) {
  const tones = {
    violet: 'bg-violet-100 text-violet-700',
    green: 'bg-emerald-100 text-emerald-700',
    orange: 'bg-orange-100 text-orange-700',
    blue: 'bg-blue-100 text-blue-700',
  };
  return (
    <Card className="bg-white">
      <CardContent className="flex items-center gap-4 pt-5">
        <span className={`rounded-xl p-2.5 ${tones[tone]}`}>
          <Icon className="size-5" />
        </span>
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-2xl font-semibold text-[#111c3d]">{value}</p>
          <p className="text-xs text-slate-400">{detail}</p>
        </div>
      </CardContent>
    </Card>
  );
}
