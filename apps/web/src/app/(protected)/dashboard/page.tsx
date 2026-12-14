import Link from 'next/link';
import {
  AlertTriangle,
  CalendarDays,
  CheckCheck,
  CheckCircle2,
  CheckSquare,
  FolderKanban,
  Lightbulb,
  Pause,
  Play,
} from 'lucide-react';
import { ActivityFeed } from '@/components/insights/activity-feed';
import { StatsCard } from '@/components/insights/stats-card';
import { StatusChart } from '@/components/insights/status-chart';
import { QuickIdeaForm } from '@/components/content/quick-idea-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, ideaStatusLabels, priorityLabels, projectStatusLabels } from '@/lib/content';
import { getDashboard } from '@/lib/content-api';

const taskStatusLabels = {
  TODO: 'À faire',
  IN_PROGRESS: 'En cours',
  WAITING: 'En attente',
  DONE: 'Terminé',
  CANCELLED: 'Annulé',
};

export default async function DashboardPage() {
  const dashboard = await getDashboard();
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
          <CheckCircle2 /> Données calculées par l’API
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">Votre espace BRAIN</h1>
        <p className="max-w-2xl leading-7 text-slate-600">
          Statistiques réelles, échéances et activité récente de votre espace personnel.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          icon={FolderKanban}
          label="Projets total"
          value={dashboard.stats.projects.total}
          detail="Hors archives"
          tone="blue"
        />
        <StatsCard
          icon={Play}
          label="Projets en cours"
          value={dashboard.stats.projects.inProgress}
          detail="Actuellement actifs"
        />
        <StatsCard
          icon={CheckCircle2}
          label="Projets terminés"
          value={dashboard.stats.projects.completed}
          detail="Objectifs réalisés"
          tone="green"
        />
        <StatsCard
          icon={Pause}
          label="Projets en pause"
          value={dashboard.stats.projects.onHold}
          detail="À reprendre"
          tone="orange"
        />
        <StatsCard
          icon={CheckSquare}
          label="Tâches total"
          value={dashboard.stats.tasks.total}
          detail="Hors annulées"
          tone="blue"
        />
        <StatsCard
          icon={CheckCheck}
          label="Tâches terminées"
          value={dashboard.stats.tasks.done}
          detail={`${dashboard.stats.tasks.total - dashboard.stats.tasks.done} restantes`}
          tone="green"
        />
        <StatsCard
          icon={AlertTriangle}
          label="Tâches en retard"
          value={dashboard.stats.tasks.overdue}
          detail="Échéance dépassée"
          tone="orange"
        />
        <StatsCard
          icon={CalendarDays}
          label="Prévues aujourd’hui"
          value={dashboard.stats.tasks.today}
          detail="À traiter aujourd’hui"
        />
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <StatusChart
          title="Projets par statut"
          data={dashboard.projectStatusCounts}
          labels={projectStatusLabels}
        />
        <StatusChart
          title="Tâches par statut"
          data={dashboard.taskStatusCounts}
          labels={taskStatusLabels}
        />
      </section>

      <section className="grid items-start gap-5 lg:grid-cols-2">
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>Prochaines échéances</CardTitle>
            <CardDescription>Les 30 à 60 prochains jours, triées par date.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboard.upcoming.map((item) => (
              <Link
                key={item.id}
                href={
                  item.resourceType === 'task'
                    ? `/tasks/${item.resourceId}`
                    : `/projects/${item.resourceId}`
                }
                className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
              >
                <CalendarDays className="size-4 text-orange-500" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-[#111c3d]">
                    {item.title}
                  </span>
                  <span className="text-xs text-slate-500">
                    {item.type === 'TASK_DUE' ? 'Tâche' : 'Projet'} · {formatDate(item.date)}
                  </span>
                </span>
              </Link>
            ))}
            {dashboard.upcoming.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 p-5 text-sm text-slate-500">
                Aucune échéance à venir.
              </p>
            ) : null}
          </CardContent>
        </Card>
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>Dernières idées</CardTitle>
            <CardDescription>Les cinq idées les plus récemment enregistrées.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboard.latestIdeas.map((idea) => (
              <Link
                key={idea.id}
                href={`/ideas/${idea.id}`}
                className="block rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
              >
                <span className="block truncate text-sm font-medium text-[#111c3d]">
                  {idea.title}
                </span>
                <span className="mt-1 flex flex-wrap gap-2 text-xs text-slate-500">
                  <span>{ideaStatusLabels[idea.status]}</span>
                  <span>·</span>
                  <span>{priorityLabels[idea.priority]}</span>
                  <span>·</span>
                  <span>{formatDate(idea.createdAt)}</span>
                </span>
              </Link>
            ))}
            {dashboard.latestIdeas.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 p-5 text-sm text-slate-500">
                Aucune idée enregistrée. Utilisez la capture rapide ci-dessous.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </section>

      <Card className="border-violet-200 bg-violet-50/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[#111c3d]">
            <Lightbulb className="size-5 text-violet-600" /> Capture rapide
          </CardTitle>
          <CardDescription>Enregistrez une idée sans formulaire complexe.</CardDescription>
        </CardHeader>
        <CardContent>
          <QuickIdeaForm />
        </CardContent>
      </Card>

      <Card className="bg-white">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Activité récente</CardTitle>
            <CardDescription>Mutations enregistrées dans votre espace.</CardDescription>
          </div>
          <Button variant="outline" size="sm" render={<Link href="/activities" />}>
            Tout l’historique
          </Button>
        </CardHeader>
        <CardContent>
          <ActivityFeed activities={dashboard.recentActivities} />
        </CardContent>
      </Card>
    </div>
  );
}
