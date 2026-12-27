import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  Archive,
  Bell,
  BrainCircuit,
  CalendarDays,
  CheckCheck,
  CheckCircle2,
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  Library,
  Lightbulb,
  NotebookPen,
  Pause,
  Play,
  Search,
  Shapes,
  Target,
  UserRound,
} from 'lucide-react';
import type {
  Activity as ActivityType,
  Category,
  DashboardStats,
  DeadlineItem,
  Goal,
  Idea,
  Note,
  Project,
  Resource,
  StatusCount,
  Tag,
  Task,
} from '@brain/shared';
import { ActivityFeed } from '@/components/insights/activity-feed';
import { StatsCard } from '@/components/insights/stats-card';
import { StatusChart } from '@/components/insights/status-chart';
import { IdeaCard } from '@/components/content/idea-card';
import { ProjectCard } from '@/components/content/project-card';
import { TaskCards } from '@/app/preview/task-cards';
import { GoalCard } from '@/components/productivity/goal-card';
import { NoteCard } from '@/components/productivity/note-card';
import { ResourceCard } from '@/components/productivity/resource-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, ideaStatusLabels, priorityLabels, projectStatusLabels } from '@/lib/content';

export const metadata = {
  title: 'BRAIN — Aperçu visuel',
  description: 'Aperçu des écrans de l’application BRAIN avec des données fictives.',
};

// ---------------------------------------------------------------------------
// Données fictives (aperçu uniquement — aucun appel à l’API)
// ---------------------------------------------------------------------------

const categories: Record<string, Category> = {
  dev: {
    id: 'c-dev',
    name: 'Développement informatique',
    color: '#2563EB',
    icon: 'code',
    createdAt: '2026-01-02',
    updatedAt: '2026-01-02',
  },
  perso: {
    id: 'c-perso',
    name: 'Projets personnels',
    color: '#DB2777',
    icon: 'home',
    createdAt: '2026-01-02',
    updatedAt: '2026-01-02',
  },
  pro: {
    id: 'c-pro',
    name: 'Projets professionnels',
    color: '#4F46E5',
    icon: 'building',
    createdAt: '2026-01-02',
    updatedAt: '2026-01-02',
  },
};

const tags: Record<string, Tag> = {
  urgent: {
    id: 't-urgent',
    name: 'urgent',
    color: '#DC2626',
    createdAt: '2026-01-02',
    updatedAt: '2026-01-02',
  },
  web: {
    id: 't-web',
    name: 'web',
    color: '#2563EB',
    createdAt: '2026-01-02',
    updatedAt: '2026-01-02',
  },
  design: {
    id: 't-design',
    name: 'design',
    color: '#9333EA',
    createdAt: '2026-01-02',
    updatedAt: '2026-01-02',
  },
  santé: {
    id: 't-sante',
    name: 'santé',
    color: '#059669',
    createdAt: '2026-01-02',
    updatedAt: '2026-01-02',
  },
};

const ideas: Idea[] = [
  {
    id: 'i1',
    title: 'Application de suivi d’habitudes',
    description:
      'Une appli qui aide à ancrer de nouvelles routines avec des rappels bienveillants et des statistiques hebdomadaires.',
    notes: null,
    category: categories.dev,
    tags: [tags.web, tags.urgent],
    priority: 'HIGH',
    status: 'TO_STUDY',
    version: 1,
    transformedProject: null,
    createdAt: '2026-11-20T09:12:00Z',
    updatedAt: '2026-12-01T14:30:00Z',
    archivedAt: null,
  },
  {
    id: 'i2',
    title: 'Newsletter mensuelle sur la productivité',
    description: 'Partager une sélection d’outils et de méthodes une fois par mois.',
    notes: null,
    category: categories.perso,
    tags: [tags.design],
    priority: 'MEDIUM',
    status: 'PLANNED',
    version: 2,
    transformedProject: { id: 'p2', name: 'Newsletter BRAIN' },
    createdAt: '2026-10-05T10:00:00Z',
    updatedAt: '2026-11-12T08:20:00Z',
    archivedAt: null,
  },
  {
    id: 'i3',
    title: 'Table basse modulaire',
    description: null,
    notes: 'Étudier des matériaux recyclés.',
    category: categories.perso,
    tags: [],
    priority: 'LOW',
    status: 'NEW',
    version: 1,
    transformedProject: null,
    createdAt: '2026-12-08T18:45:00Z',
    updatedAt: '2026-12-08T18:45:00Z',
    archivedAt: null,
  },
];

const projects: Project[] = [
  {
    id: 'p1',
    name: 'Refonte du tableau de bord BRAIN',
    description:
      'Moderniser le dashboard avec de nouvelles visualisations et un chargement plus rapide.',
    objective: 'Réduire le temps de lecture des indicateurs clés.',
    coverImageUrl: null,
    category: categories.dev,
    tags: [tags.web, tags.design],
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    startDate: '2026-11-01',
    deadline: '2027-02-15',
    budget: 8000,
    technologies: ['Next.js', 'NestJS', 'Prisma'],
    originIdea: null,
    progress: 62,
    taskTotal: 14,
    taskDone: 9,
    version: 3,
    createdAt: '2026-11-01T08:00:00Z',
    updatedAt: '2026-12-10T12:00:00Z',
    archivedAt: null,
  },
  {
    id: 'p2',
    name: 'Newsletter BRAIN',
    description: 'Concevoir et publier la première édition de la newsletter mensuelle.',
    objective: '100 abonnés après 3 numéros.',
    coverImageUrl: null,
    category: categories.perso,
    tags: [tags.design],
    priority: 'MEDIUM',
    status: 'PLANNED',
    startDate: '2026-12-01',
    deadline: '2027-01-31',
    budget: null,
    technologies: ['Mailchimp'],
    originIdea: { id: 'i2', title: 'Newsletter mensuelle sur la productivité' },
    progress: 20,
    taskTotal: 6,
    taskDone: 1,
    version: 1,
    createdAt: '2026-12-01T09:00:00Z',
    updatedAt: '2026-12-05T09:00:00Z',
    archivedAt: null,
  },
  {
    id: 'p3',
    name: 'Plan de reprise sportive',
    description: 'Programme progressif pour retrouver une activité physique régulière.',
    objective: '3 séances par semaine.',
    coverImageUrl: null,
    category: categories.perso,
    tags: [tags.santé],
    priority: 'LOW',
    status: 'ON_HOLD',
    startDate: '2026-09-01',
    deadline: null,
    budget: null,
    technologies: [],
    originIdea: null,
    progress: 40,
    taskTotal: 10,
    taskDone: 4,
    version: 2,
    createdAt: '2026-09-01T07:00:00Z',
    updatedAt: '2026-11-20T07:00:00Z',
    archivedAt: null,
  },
];

const tasks: Task[] = [
  {
    id: 't1',
    title: 'Intégrer le graphique de statuts',
    description: 'Afficher la répartition des projets et des tâches par statut sur le dashboard.',
    project: { id: 'p1', name: 'Refonte du tableau de bord BRAIN' },
    tags: [tags.web],
    subTasks: [],
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    startDate: '2026-12-01',
    dueDate: '2026-12-20',
    completedAt: null,
    estimatedMinutes: 240,
    actualMinutes: 120,
    position: 1,
    progress: 55,
    version: 1,
    createdAt: '2026-12-01T09:00:00Z',
    updatedAt: '2026-12-12T09:00:00Z',
  },
  {
    id: 't2',
    title: 'Rédiger la maquette de la newsletter',
    description: 'Proposer 3 directions visuelles pour la première édition.',
    project: { id: 'p2', name: 'Newsletter BRAIN' },
    tags: [tags.design],
    subTasks: [],
    priority: 'MEDIUM',
    status: 'TODO',
    startDate: null,
    dueDate: '2026-12-22',
    completedAt: null,
    estimatedMinutes: 180,
    actualMinutes: null,
    position: 2,
    progress: 0,
    version: 1,
    createdAt: '2026-12-05T09:00:00Z',
    updatedAt: '2026-12-05T09:00:00Z',
  },
  {
    id: 't3',
    title: 'Corriger le fil d’activité',
    description: 'Les libellés d’action ne s’affichent pas correctement.',
    project: null,
    tags: [],
    subTasks: [],
    priority: 'URGENT',
    status: 'WAITING',
    startDate: '2026-12-10',
    dueDate: '2026-12-15',
    completedAt: null,
    estimatedMinutes: 60,
    actualMinutes: null,
    position: 3,
    progress: 30,
    version: 4,
    createdAt: '2026-12-10T09:00:00Z',
    updatedAt: '2026-12-11T09:00:00Z',
  },
  {
    id: 't4',
    title: 'Préparer la séance de cardio',
    description: null,
    project: { id: 'p3', name: 'Plan de reprise sportive' },
    tags: [tags.santé],
    subTasks: [],
    priority: 'LOW',
    status: 'DONE',
    startDate: '2026-11-18',
    dueDate: '2026-11-18',
    completedAt: '2026-11-18T19:00:00Z',
    estimatedMinutes: 45,
    actualMinutes: 50,
    position: 4,
    progress: 100,
    version: 1,
    createdAt: '2026-11-18T08:00:00Z',
    updatedAt: '2026-11-18T20:00:00Z',
  },
];

const goals: Goal[] = [
  {
    id: 'g1',
    title: 'Lancer la v1 de BRAIN',
    description: 'Mettre en production une première version complète et stable.',
    category: categories.dev,
    startDate: '2026-08-01',
    targetDate: '2027-03-31',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    progress: 70,
    projects: [{ id: 'p1', name: 'Refonte du tableau de bord BRAIN', status: 'IN_PROGRESS' }],
    version: 1,
    createdAt: '2026-08-01T08:00:00Z',
    updatedAt: '2026-12-10T08:00:00Z',
    archivedAt: null,
  },
  {
    id: 'g2',
    title: 'Équilibre vie pro / perso',
    description: 'Réserver du temps non numérique chaque week-end.',
    category: categories.perso,
    startDate: '2026-09-01',
    targetDate: '2026-12-31',
    priority: 'MEDIUM',
    status: 'ON_HOLD',
    progress: 45,
    projects: [{ id: 'p3', name: 'Plan de reprise sportive', status: 'ON_HOLD' }],
    version: 1,
    createdAt: '2026-09-01T08:00:00Z',
    updatedAt: '2026-11-25T08:00:00Z',
    archivedAt: null,
  },
];

const notes: Note[] = [
  {
    id: 'n1',
    title: 'Notes de conception — Dashboard',
    content:
      'Privilégier 4 cartes de stats en haut, puis deux graphiques côte à côte. Garder une colonne « activité récente » à droite.',
    category: categories.dev,
    project: { id: 'p1', name: 'Refonte du tableau de bord BRAIN' },
    tags: [tags.web, tags.design],
    attachments: [],
    version: 2,
    createdAt: '2026-11-15T10:00:00Z',
    updatedAt: '2026-12-09T10:00:00Z',
    archivedAt: null,
  },
  {
    id: 'n2',
    title: 'Idées de contenus',
    content:
      'Interviews d’utilisateurs, retours d’expérience, astuces de productivité hebdomadaires.',
    category: categories.perso,
    project: null,
    tags: [],
    attachments: [],
    version: 1,
    createdAt: '2026-12-02T10:00:00Z',
    updatedAt: '2026-12-02T10:00:00Z',
    archivedAt: null,
  },
];

const resources: Resource[] = [
  {
    id: 'r1',
    type: 'GITHUB_REPOSITORY',
    title: 'Dépôt BRAIN',
    description: 'Code source de la plateforme (web + api).',
    url: 'https://github.com/jeremy17315/BRAIN',
    category: categories.dev,
    project: { id: 'p1', name: 'Refonte du tableau de bord BRAIN' },
    attachments: [],
    metadata: null,
    version: 1,
    createdAt: '2026-08-10T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    archivedAt: null,
  },
  {
    id: 'r2',
    type: 'DOCUMENTATION',
    title: 'Guide de démarrage rapide',
    description: 'Documentation interne pour installer le projet en local.',
    url: 'https://github.com/jeremy17315/BRAIN/blob/main/README.md',
    category: categories.dev,
    project: null,
    attachments: [],
    metadata: null,
    version: 1,
    createdAt: '2026-08-12T10:00:00Z',
    updatedAt: '2026-08-12T10:00:00Z',
    archivedAt: null,
  },
  {
    id: 'r3',
    type: 'LINK',
    title: 'Inspiration design — dashboards',
    description: 'Collection de tableaux de bord pour le compte personnel.',
    url: 'https://example.com/dashboards',
    category: categories.perso,
    project: null,
    attachments: [],
    metadata: null,
    version: 1,
    createdAt: '2026-11-28T10:00:00Z',
    updatedAt: '2026-11-28T10:00:00Z',
    archivedAt: null,
  },
];

const stats: DashboardStats = {
  projects: { total: 12, inProgress: 4, completed: 5, onHold: 3 },
  tasks: { total: 48, done: 29, overdue: 2, today: 5 },
};

const projectStatusCounts: StatusCount[] = [
  { status: 'IDEA', count: 2 },
  { status: 'TO_PLAN', count: 1 },
  { status: 'PLANNED', count: 2 },
  { status: 'IN_PROGRESS', count: 4 },
  { status: 'ON_HOLD', count: 3 },
  { status: 'COMPLETED', count: 5 },
  { status: 'ABANDONED', count: 0 },
  { status: 'ARCHIVED', count: 1 },
];

const taskStatusCounts: StatusCount[] = [
  { status: 'TODO', count: 12 },
  { status: 'IN_PROGRESS', count: 9 },
  { status: 'WAITING', count: 4 },
  { status: 'DONE', count: 29 },
  { status: 'CANCELLED', count: 2 },
];

const upcoming: DeadlineItem[] = [
  {
    id: 'u1',
    type: 'TASK_DUE',
    title: 'Intégrer le graphique de statuts',
    date: '2026-12-20T00:00:00Z',
    resourceType: 'task',
    resourceId: 't1',
    projectId: 'p1',
  },
  {
    id: 'u2',
    type: 'PROJECT_DEADLINE',
    title: 'Refonte du tableau de bord BRAIN',
    date: '2027-02-15T00:00:00Z',
    resourceType: 'project',
    resourceId: 'p1',
    projectId: null,
  },
  {
    id: 'u3',
    type: 'TASK_DUE',
    title: 'Rédiger la maquette de la newsletter',
    date: '2026-12-22T00:00:00Z',
    resourceType: 'task',
    resourceId: 't2',
    projectId: 'p2',
  },
];

const latestIdeas = ideas.slice(0, 5).map((idea) => ({
  id: idea.id,
  title: idea.title,
  status: idea.status,
  priority: idea.priority,
  createdAt: idea.createdAt,
}));

const recentActivities: ActivityType[] = [
  {
    id: 'a1',
    entityType: 'PROJECT',
    entityId: 'p1',
    action: 'updated',
    metadata: { title: 'Refonte du tableau de bord BRAIN' },
    createdAt: '2026-12-12T09:10:00Z',
  },
  {
    id: 'a2',
    entityType: 'TASK',
    entityId: 't1',
    action: 'updated',
    metadata: { title: 'Intégrer le graphique de statuts' },
    createdAt: '2026-12-12T08:40:00Z',
  },
  {
    id: 'a3',
    entityType: 'IDEA',
    entityId: 'i3',
    action: 'created',
    metadata: { title: 'Table basse modulaire' },
    createdAt: '2026-12-08T18:45:00Z',
  },
  {
    id: 'a4',
    entityType: 'GOAL',
    entityId: 'g1',
    action: 'updated',
    metadata: { title: 'Lancer la v1 de BRAIN' },
    createdAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'a5',
    entityType: 'NOTE',
    entityId: 'n1',
    action: 'updated',
    metadata: { title: 'Notes de conception — Dashboard' },
    createdAt: '2026-12-09T10:00:00Z',
  },
];

const taskStatusLabels = {
  TODO: 'À faire',
  IN_PROGRESS: 'En cours',
  WAITING: 'En attente',
  DONE: 'Terminé',
  CANCELLED: 'Annulé',
};

function NavButton({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: typeof Activity;
  label: string;
}) {
  return (
    <Button variant="ghost" size="sm" render={<Link href={href} />}>
      <Icon />
      <span className="hidden lg:inline">{label}</span>
    </Button>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function PreviewPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex min-h-18 max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <Link href="/preview" className="flex items-center gap-2.5">
            <span className="rounded-xl bg-[#111c3d] p-2 text-white">
              <BrainCircuit className="size-5" />
            </span>
            <span className="font-bold tracking-[0.2em] text-[#111c3d]">BRAIN</span>
          </Link>
          <nav
            className="flex max-w-full items-center gap-1 overflow-x-auto"
            aria-label="Navigation principale"
          >
            <NavButton href="/dashboard" icon={LayoutDashboard} label="Tableau de bord" />
            <NavButton href="/search" icon={Search} label="Recherche" />
            <NavButton href="/activities" icon={Activity} label="Activité" />
            <NavButton href="/ideas" icon={Lightbulb} label="Idées" />
            <NavButton href="/projects" icon={FolderKanban} label="Projets" />
            <NavButton href="/tasks" icon={CheckSquare} label="Tâches" />
            <NavButton href="/calendar" icon={CalendarDays} label="Calendrier" />
            <NavButton href="/notes" icon={NotebookPen} label="Notes" />
            <NavButton href="/resources" icon={Library} label="Ressources" />
            <NavButton href="/goals" icon={Target} label="Objectifs" />
            <NavButton href="/archives" icon={Archive} label="Archives" />
            <NavButton href="/reminders" icon={Bell} label="Rappels" />
            <NavButton href="/categories" icon={Shapes} label="Catégories" />
            <NavButton href="/profile" icon={UserRound} label="Profil" />
          </nav>
          <div className="flex items-center gap-3">
            <div className="hidden text-right md:block">
              <p className="text-sm font-medium">Aperçu</p>
              <p className="max-w-40 truncate text-xs text-slate-500">données fictives</p>
            </div>
            <span className="grid size-9 place-items-center rounded-full bg-[#111c3d] text-sm font-semibold text-white">
              AP
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl space-y-10 px-5 py-8 sm:px-8 sm:py-10">
        <section className="space-y-3">
          <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
            Aperçu visuel — données fictives
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">
            BRAIN — Galerie des écrans
          </h1>
          <p className="max-w-2xl leading-7 text-slate-600">
            Cette page réutilise les vrais composants de l’application (tableau de bord, cartes
            d’idées, projets, tâches, objectifs, notes, ressources) avec des données d’exemple.
            Aucune connexion au backend n’est requise pour la visualiser.
          </p>
        </section>

        {/* Section Tableau de bord */}
        <section className="space-y-5">
          <h2 className="text-xl font-semibold text-[#111c3d]">Tableau de bord</h2>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatsCard
              icon={FolderKanban}
              label="Projets total"
              value={stats.projects.total}
              detail="Hors archives"
              tone="blue"
            />
            <StatsCard
              icon={Play}
              label="Projets en cours"
              value={stats.projects.inProgress}
              detail="Actuellement actifs"
            />
            <StatsCard
              icon={CheckCircle2}
              label="Projets terminés"
              value={stats.projects.completed}
              detail="Objectifs réalisés"
              tone="green"
            />
            <StatsCard
              icon={Pause}
              label="Projets en pause"
              value={stats.projects.onHold}
              detail="À reprendre"
              tone="orange"
            />
            <StatsCard
              icon={CheckSquare}
              label="Tâches total"
              value={stats.tasks.total}
              detail="Hors annulées"
              tone="blue"
            />
            <StatsCard
              icon={CheckCheck}
              label="Tâches terminées"
              value={stats.tasks.done}
              detail={`${stats.tasks.total - stats.tasks.done} restantes`}
              tone="green"
            />
            <StatsCard
              icon={AlertTriangle}
              label="Tâches en retard"
              value={stats.tasks.overdue}
              detail="Échéance dépassée"
              tone="orange"
            />
            <StatsCard
              icon={CalendarDays}
              label="Prévues aujourd’hui"
              value={stats.tasks.today}
              detail="À traiter aujourd’hui"
            />
          </section>

          <section className="grid gap-5 lg:grid-cols-2">
            <StatusChart
              title="Projets par statut"
              data={projectStatusCounts}
              labels={projectStatusLabels}
            />
            <StatusChart
              title="Tâches par statut"
              data={taskStatusCounts}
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
                {upcoming.map((item) => (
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
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardHeader>
                <CardTitle>Dernières idées</CardTitle>
                <CardDescription>Les cinq idées les plus récemment enregistrées.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {latestIdeas.map((idea) => (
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
              </CardContent>
            </Card>
          </section>

          <Card className="bg-white">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Activité récente</CardTitle>
                <CardDescription>Mutations enregistrées dans votre espace.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <ActivityFeed activities={recentActivities} />
            </CardContent>
          </Card>
        </section>

        {/* Section Idées */}
        <section className="space-y-5">
          <h2 className="text-xl font-semibold text-[#111c3d]">Idées</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ideas.map((idea) => (
              <IdeaCard key={idea.id} idea={idea} />
            ))}
          </div>
        </section>

        {/* Section Projets */}
        <section className="space-y-5">
          <h2 className="text-xl font-semibold text-[#111c3d]">Projets</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </section>

        {/* Section Tâches */}
        <section className="space-y-5">
          <h2 className="text-xl font-semibold text-[#111c3d]">Tâches</h2>
          <TaskCards tasks={tasks} />
        </section>

        {/* Section Objectifs */}
        <section className="space-y-5">
          <h2 className="text-xl font-semibold text-[#111c3d]">Objectifs</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {goals.map((goal) => (
              <GoalCard key={goal.id} goal={goal} />
            ))}
          </div>
        </section>

        {/* Section Notes */}
        <section className="space-y-5">
          <h2 className="text-xl font-semibold text-[#111c3d]">Notes</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {notes.map((note) => (
              <NoteCard key={note.id} note={note} />
            ))}
          </div>
        </section>

        {/* Section Ressources */}
        <section className="space-y-5">
          <h2 className="text-xl font-semibold text-[#111c3d]">Ressources</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {resources.map((resource) => (
              <ResourceCard key={resource.id} resource={resource} />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
