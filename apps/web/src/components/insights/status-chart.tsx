import type { StatusCount } from '@brain/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function StatusChart({
  title,
  data,
  labels,
}: {
  title: string;
  data: StatusCount[];
  labels: Record<string, string>;
}) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  return (
    <Card className="bg-white">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {data.map((item) => {
          const percentage = total === 0 ? 0 : Math.round((item.count / total) * 100);
          return (
            <div key={item.status}>
              <div className="mb-1 flex justify-between text-xs">
                <span>{labels[item.status] ?? item.status}</span>
                <span className="text-slate-500">
                  {item.count} · {percentage}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-violet-500"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
        {total === 0 ? <p className="text-sm text-slate-500">Aucune donnée à afficher.</p> : null}
      </CardContent>
    </Card>
  );
}
