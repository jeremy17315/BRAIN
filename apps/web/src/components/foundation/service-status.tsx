import { CheckCircle2, Database, PanelsTopLeft, Server, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getFoundationStatus } from '@/lib/api';

interface StatusCardProps {
  title: string;
  description: string;
  available: boolean | null;
  detail: string;
  icon: React.ReactNode;
}

function StatusCard({ title, description, available, detail, icon }: StatusCardProps) {
  const isUnknown = available === null;

  return (
    <Card className="border-white/70 bg-white/85 shadow-sm backdrop-blur">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="rounded-xl bg-slate-100 p-2.5 text-slate-700">{icon}</div>
          <Badge
            variant={available ? 'default' : isUnknown ? 'outline' : 'destructive'}
            className={available ? 'bg-emerald-600 text-white hover:bg-emerald-600' : ''}
          >
            {available ? 'Opérationnel' : isUnknown ? 'Non vérifiable' : 'Indisponible'}
          </Badge>
        </div>
        <CardTitle className="pt-3 text-lg text-slate-950">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-sm leading-6 text-slate-600">{description}</p>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          {available ? (
            <CheckCircle2 className="size-4 text-emerald-600" />
          ) : (
            <XCircle className={`size-4 ${isUnknown ? 'text-slate-400' : 'text-orange-500'}`} />
          )}
          {detail}
        </div>
      </CardContent>
    </Card>
  );
}

export async function ServiceStatus() {
  const status = await getFoundationStatus();

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <StatusCard
        title="Next.js"
        description="Interface Web rendue par le serveur Next.js."
        available
        detail="Frontend Web disponible"
        icon={<PanelsTopLeft className="size-5" />}
      />
      <StatusCard
        title="NestJS"
        description="Point d’entrée REST unique pour les clients Web et mobile."
        available={status.api !== null}
        detail={
          status.api ? `API v${status.api.version} joignable` : 'Aucune réponse du endpoint live'
        }
        icon={<Server className="size-5" />}
      />
      <StatusCard
        title="PostgreSQL 17"
        description="Base relationnelle interrogée par Prisma lors du test readiness."
        available={status.database === 'unknown' ? null : status.database === 'up'}
        detail={
          status.database === 'up'
            ? 'Requête SELECT 1 réussie'
            : status.database === 'down'
              ? 'La base ne répond pas à Prisma'
              : 'API requise pour vérifier la base'
        }
        icon={<Database className="size-5" />}
      />
    </div>
  );
}
