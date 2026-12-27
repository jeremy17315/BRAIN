// Faux backend BRAIN — sert des données fictives aux endpoints du front.
// Utilisé uniquement pour la revue visuelle dans l'environnement sandbox
// (l'API NestJS + Prisma ne peut pas démarrer ici : binaires Prisma bloqués).
// État en mémoire mutable : les créations/éditions/archivages fonctionnent
// pendant la navigation, mais rien n'est persisté (réinitialisé au redémarrage).

import http from 'node:http';

const PORT = Number(process.env.MOCK_API_PORT ?? 3001);
const BASE = '/api/v1';

const nowIso = () => new Date().toISOString();
const genId = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

// --- JWT factice : payload { exp } lointain (le proxy ne vérifie que exp) ---
const fakeAccessToken =
  'eyJhbGciOiJIUzI1NiJ9.' +
  Buffer.from(JSON.stringify({ sub: 'u1', exp: 9999999999 })).toString('base64url') +
  '.mock';
const fakeRefreshToken = 'mock-refresh-token';

const user = {
  id: 'u1',
  email: 'apercu@brain.local',
  firstName: 'Aperçu',
  lastName: 'BRAIN',
  avatarUrl: null,
  locale: 'fr-FR',
  timezone: 'Europe/Paris',
  lastLoginAt: '2026-12-14T09:00:00.000Z',
  createdAt: '2026-01-02T08:00:00.000Z',
  updatedAt: '2026-12-14T09:00:00.000Z',
};

const db = {
  categories: [
    {
      id: 'c-dev',
      name: 'Développement informatique',
      color: '#2563EB',
      icon: 'code',
      createdAt: '2026-01-02T08:00:00.000Z',
      updatedAt: '2026-01-02T08:00:00.000Z',
    },
    {
      id: 'c-pro',
      name: 'Projets professionnels',
      color: '#4F46E5',
      icon: 'building',
      createdAt: '2026-01-02T08:00:00.000Z',
      updatedAt: '2026-01-02T08:00:00.000Z',
    },
    {
      id: 'c-perso',
      name: 'Projets personnels',
      color: '#DB2777',
      icon: 'home',
      createdAt: '2026-01-02T08:00:00.000Z',
      updatedAt: '2026-01-02T08:00:00.000Z',
    },
    {
      id: 'c-innov',
      name: 'Innovation et recherche',
      color: '#059669',
      icon: 'lightbulb',
      createdAt: '2026-01-02T08:00:00.000Z',
      updatedAt: '2026-01-02T08:00:00.000Z',
    },
  ],
  tags: [
    {
      id: 't-urgent',
      name: 'urgent',
      color: '#DC2626',
      createdAt: '2026-01-02T08:00:00.000Z',
      updatedAt: '2026-01-02T08:00:00.000Z',
    },
    {
      id: 't-web',
      name: 'web',
      color: '#2563EB',
      createdAt: '2026-01-02T08:00:00.000Z',
      updatedAt: '2026-01-02T08:00:00.000Z',
    },
    {
      id: 't-design',
      name: 'design',
      color: '#9333EA',
      createdAt: '2026-01-02T08:00:00.000Z',
      updatedAt: '2026-01-02T08:00:00.000Z',
    },
    {
      id: 't-sante',
      name: 'santé',
      color: '#059669',
      createdAt: '2026-01-02T08:00:00.000Z',
      updatedAt: '2026-01-02T08:00:00.000Z',
    },
  ],
  ideas: [
    {
      id: 'i1',
      title: 'Application de suivi d’habitudes',
      description:
        'Une appli qui aide à ancrer de nouvelles routines avec des rappels bienveillants et des statistiques hebdomadaires.',
      notes: null,
      categoryId: 'c-dev',
      tags: ['web', 'urgent'],
      priority: 'HIGH',
      status: 'TO_STUDY',
      version: 1,
      transformedProject: null,
      createdAt: '2026-11-20T09:12:00.000Z',
      updatedAt: '2026-12-01T14:30:00.000Z',
      archivedAt: null,
    },
    {
      id: 'i2',
      title: 'Newsletter mensuelle sur la productivité',
      description: 'Partager une sélection d’outils et de méthodes une fois par mois.',
      notes: null,
      categoryId: 'c-perso',
      tags: ['design'],
      priority: 'MEDIUM',
      status: 'PLANNED',
      version: 2,
      transformedProject: { id: 'p2', name: 'Newsletter BRAIN' },
      createdAt: '2026-10-05T10:00:00.000Z',
      updatedAt: '2026-11-12T08:20:00.000Z',
      archivedAt: null,
    },
    {
      id: 'i3',
      title: 'Table basse modulaire',
      description: null,
      notes: 'Étudier des matériaux recyclés.',
      categoryId: 'c-perso',
      tags: [],
      priority: 'LOW',
      status: 'NEW',
      version: 1,
      transformedProject: null,
      createdAt: '2026-12-08T18:45:00.000Z',
      updatedAt: '2026-12-08T18:45:00.000Z',
      archivedAt: null,
    },
  ],
  projects: [
    {
      id: 'p1',
      name: 'Refonte du tableau de bord BRAIN',
      description:
        'Moderniser le dashboard avec de nouvelles visualisations et un chargement plus rapide.',
      objective: 'Réduire le temps de lecture des indicateurs clés.',
      coverImageUrl: null,
      categoryId: 'c-dev',
      tags: ['web', 'design'],
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      startDate: '2026-11-01',
      deadline: '2027-02-15',
      budget: 8000,
      technologies: ['Next.js', 'NestJS', 'Prisma'],
      originIdeaId: null,
      progress: 62,
      taskTotal: 14,
      taskDone: 9,
      version: 3,
      createdAt: '2026-11-01T08:00:00.000Z',
      updatedAt: '2026-12-10T12:00:00.000Z',
      archivedAt: null,
    },
    {
      id: 'p2',
      name: 'Newsletter BRAIN',
      description: 'Concevoir et publier la première édition de la newsletter mensuelle.',
      objective: '100 abonnés après 3 numéros.',
      coverImageUrl: null,
      categoryId: 'c-perso',
      tags: ['design'],
      priority: 'MEDIUM',
      status: 'PLANNED',
      startDate: '2026-12-01',
      deadline: '2027-01-31',
      budget: null,
      technologies: ['Mailchimp'],
      originIdeaId: 'i2',
      progress: 20,
      taskTotal: 6,
      taskDone: 1,
      version: 1,
      createdAt: '2026-12-01T09:00:00.000Z',
      updatedAt: '2026-12-05T09:00:00.000Z',
      archivedAt: null,
    },
    {
      id: 'p3',
      name: 'Plan de reprise sportive',
      description: 'Programme progressif pour retrouver une activité physique régulière.',
      objective: '3 séances par semaine.',
      coverImageUrl: null,
      categoryId: 'c-perso',
      tags: ['santé'],
      priority: 'LOW',
      status: 'ON_HOLD',
      startDate: '2026-09-01',
      deadline: null,
      budget: null,
      technologies: [],
      originIdeaId: null,
      progress: 40,
      taskTotal: 10,
      taskDone: 4,
      version: 2,
      createdAt: '2026-09-01T07:00:00.000Z',
      updatedAt: '2026-11-20T07:00:00.000Z',
      archivedAt: null,
    },
  ],
  tasks: [
    {
      id: 't1',
      title: 'Intégrer le graphique de statuts',
      description: 'Afficher la répartition des projets et des tâches par statut sur le dashboard.',
      projectId: 'p1',
      tags: ['web'],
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
      createdAt: '2026-12-01T09:00:00.000Z',
      updatedAt: '2026-12-12T09:00:00.000Z',
    },
    {
      id: 't2',
      title: 'Rédiger la maquette de la newsletter',
      description: 'Proposer 3 directions visuelles pour la première édition.',
      projectId: 'p2',
      tags: ['design'],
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
      createdAt: '2026-12-05T09:00:00.000Z',
      updatedAt: '2026-12-05T09:00:00.000Z',
    },
    {
      id: 't3',
      title: 'Corriger le fil d’activité',
      description: 'Les libellés d’action ne s’affichent pas correctement.',
      projectId: null,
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
      createdAt: '2026-12-10T09:00:00.000Z',
      updatedAt: '2026-12-11T09:00:00.000Z',
    },
    {
      id: 't4',
      title: 'Préparer la séance de cardio',
      description: null,
      projectId: 'p3',
      tags: ['santé'],
      subTasks: [],
      priority: 'LOW',
      status: 'DONE',
      startDate: '2026-11-18',
      dueDate: '2026-11-18',
      completedAt: '2026-11-18T19:00:00.000Z',
      estimatedMinutes: 45,
      actualMinutes: 50,
      position: 4,
      progress: 100,
      version: 1,
      createdAt: '2026-11-18T08:00:00.000Z',
      updatedAt: '2026-11-18T20:00:00.000Z',
    },
  ],
  goals: [
    {
      id: 'g1',
      title: 'Lancer la v1 de BRAIN',
      description: 'Mettre en production une première version complète et stable.',
      categoryId: 'c-dev',
      startDate: '2026-08-01',
      targetDate: '2027-03-31',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      progress: 70,
      projectIds: ['p1'],
      version: 1,
      createdAt: '2026-08-01T08:00:00.000Z',
      updatedAt: '2026-12-10T08:00:00.000Z',
      archivedAt: null,
    },
    {
      id: 'g2',
      title: 'Équilibre vie pro / perso',
      description: 'Réserver du temps non numérique chaque week-end.',
      categoryId: 'c-perso',
      startDate: '2026-09-01',
      targetDate: '2026-12-31',
      priority: 'MEDIUM',
      status: 'ON_HOLD',
      progress: 45,
      projectIds: ['p3'],
      version: 1,
      createdAt: '2026-09-01T08:00:00.000Z',
      updatedAt: '2026-11-25T08:00:00.000Z',
      archivedAt: null,
    },
  ],
  notes: [
    {
      id: 'n1',
      title: 'Notes de conception — Dashboard',
      content:
        'Privilégier 4 cartes de stats en haut, puis deux graphiques côte à côte. Garder une colonne « activité récente » à droite.',
      categoryId: 'c-dev',
      projectId: 'p1',
      tags: ['web', 'design'],
      attachments: [],
      version: 2,
      createdAt: '2026-11-15T10:00:00.000Z',
      updatedAt: '2026-12-09T10:00:00.000Z',
      archivedAt: null,
    },
    {
      id: 'n2',
      title: 'Idées de contenus',
      content:
        'Interviews d’utilisateurs, retours d’expérience, astuces de productivité hebdomadaires.',
      categoryId: 'c-perso',
      projectId: null,
      tags: [],
      attachments: [],
      version: 1,
      createdAt: '2026-12-02T10:00:00.000Z',
      updatedAt: '2026-12-02T10:00:00.000Z',
      archivedAt: null,
    },
  ],
  resources: [
    {
      id: 'r1',
      type: 'GITHUB_REPOSITORY',
      title: 'Dépôt BRAIN',
      description: 'Code source de la plateforme (web + api).',
      url: 'https://github.com/jeremy17315/BRAIN',
      categoryId: 'c-dev',
      projectId: 'p1',
      attachments: [],
      metadata: null,
      version: 1,
      createdAt: '2026-08-10T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
      archivedAt: null,
    },
    {
      id: 'r2',
      type: 'DOCUMENTATION',
      title: 'Guide de démarrage rapide',
      description: 'Documentation interne pour installer le projet en local.',
      url: 'https://github.com/jeremy17315/BRAIN/blob/main/README.md',
      categoryId: 'c-dev',
      projectId: null,
      attachments: [],
      metadata: null,
      version: 1,
      createdAt: '2026-08-12T10:00:00.000Z',
      updatedAt: '2026-08-12T10:00:00.000Z',
      archivedAt: null,
    },
    {
      id: 'r3',
      type: 'LINK',
      title: 'Inspiration design — dashboards',
      description: 'Collection de tableaux de bord pour le compte personnel.',
      url: 'https://example.com/dashboards',
      categoryId: 'c-perso',
      projectId: null,
      attachments: [],
      metadata: null,
      version: 1,
      createdAt: '2026-11-28T10:00:00.000Z',
      updatedAt: '2026-11-28T10:00:00.000Z',
      archivedAt: null,
    },
  ],
  reminders: [
    {
      id: 'rem1',
      title: 'Relancer la rédaction de la newsletter',
      remindAt: '2026-12-18T09:00:00.000Z',
      channel: 'IN_APP',
      status: 'PENDING',
      taskId: null,
      projectId: 'p2',
      calendarEventId: null,
      sentAt: null,
      createdAt: '2026-12-05T09:00:00.000Z',
      updatedAt: '2026-12-05T09:00:00.000Z',
    },
  ],
  calendarEvents: [
    {
      id: 'ce1',
      title: 'Atelier design hebdo',
      description: 'Point rapide sur les maquettes.',
      location: 'Salle C',
      projectId: 'p1',
      categoryId: 'c-dev',
      startAt: '2026-12-16T14:00:00.000Z',
      endAt: '2026-12-16T15:00:00.000Z',
      allDay: false,
      version: 1,
      createdAt: '2026-12-01T08:00:00.000Z',
      updatedAt: '2026-12-01T08:00:00.000Z',
    },
  ],
};

// --- Résolveurs de relations ---
const find = (list, id) => list.find((x) => x.id === id) ?? null;
const resolveCategory = (id) => (id ? find(db.categories, id) : null);
const resolveProject = (id) => {
  const p = id ? find(db.projects, id) : null;
  return p ? { id: p.id, name: p.name } : null;
};
const resolveProjectFull = (id) => (id ? find(db.projects, id) : null);
const mapTags = (tags) =>
  Array.isArray(tags)
    ? tags
        .filter(Boolean)
        .map((t) =>
          typeof t === 'string'
            ? { id: `tag-${t}`, name: t, color: null, createdAt: nowIso(), updatedAt: nowIso() }
            : t,
        )
    : [];

// --- Hydratation : stocke les ids bruts, expose les objets complets au GET ---
function hydrate(kind, e) {
  const out = { ...e };
  if ('categoryId' in e) out.category = resolveCategory(e.categoryId);
  if ('projectId' in e) out.project = resolveProject(e.projectId);
  if ('tags' in e) out.tags = mapTags(e.tags);
  if ('transformedProject' in e && e.transformedProject && e.transformedProject.id) {
    const p = find(db.projects, e.transformedProject.id);
    if (p) out.transformedProject = { id: p.id, name: p.name };
  }
  if (kind === 'goals' && 'projectIds' in e) {
    out.projects = (e.projectIds || [])
      .map((pid) => {
        const p = find(db.projects, pid);
        return p ? { id: p.id, name: p.name, status: p.status } : null;
      })
      .filter(Boolean);
  }
  if (kind === 'calendarEvents') {
    out.project = resolveProject(e.projectId);
    out.category = resolveCategory(e.categoryId);
  }
  return out;
}
const hydrateList = (kind) => db[kind].map((e) => hydrate(kind, e));
const hydrateById = (kind, id) => {
  const e = find(db[kind], id);
  return e ? hydrate(kind, e) : null;
};

// --- Constructeurs ---
function buildIdea(b) {
  return {
    id: genId('i'),
    title: b.title || 'Sans titre',
    description: b.description ?? null,
    notes: b.notes ?? null,
    categoryId: b.categoryId || null,
    tags: mapTags(b.tags),
    priority: b.priority || 'MEDIUM',
    status: b.status || 'NEW',
    version: 1,
    transformedProject: null,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    archivedAt: null,
  };
}
function buildProject(b) {
  return {
    id: genId('p'),
    name: b.name || 'Sans titre',
    description: b.description ?? null,
    objective: b.objective ?? null,
    coverImageUrl: b.coverImageUrl ?? null,
    categoryId: b.categoryId || null,
    tags: mapTags(b.tags),
    priority: b.priority || 'MEDIUM',
    status: b.status || 'IDEA',
    startDate: b.startDate ?? null,
    deadline: b.deadline ?? null,
    budget: typeof b.budget === 'number' ? b.budget : null,
    technologies: Array.isArray(b.technologies)
      ? b.technologies
      : b.technologies
        ? String(b.technologies)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
    originIdeaId: b.originIdeaId ?? null,
    progress: b.progress ?? 0,
    taskTotal: b.taskTotal ?? 0,
    taskDone: b.taskDone ?? 0,
    version: 1,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    archivedAt: null,
  };
}
function buildTask(b) {
  return {
    id: genId('t'),
    title: b.title || 'Sans titre',
    description: b.description ?? null,
    projectId: b.projectId || null,
    tags: mapTags(b.tags),
    subTasks: [],
    priority: b.priority || 'MEDIUM',
    status: b.status || 'TODO',
    startDate: b.startDate ?? null,
    dueDate: b.dueDate ?? null,
    completedAt: b.status === 'DONE' ? nowIso() : null,
    estimatedMinutes: b.estimatedMinutes ?? null,
    actualMinutes: b.actualMinutes ?? null,
    position: b.position ?? 0,
    progress: b.status === 'DONE' ? 100 : (b.progress ?? 0),
    version: 1,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
}
function buildNote(b) {
  return {
    id: genId('n'),
    title: b.title || 'Sans titre',
    content: b.content ?? '',
    categoryId: b.categoryId || null,
    projectId: b.projectId || null,
    tags: mapTags(b.tags),
    attachments: [],
    version: 1,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    archivedAt: null,
  };
}
function buildResource(b) {
  return {
    id: genId('r'),
    type: b.type || 'LINK',
    title: b.title || 'Sans titre',
    description: b.description ?? null,
    url: b.url ?? null,
    categoryId: b.categoryId || null,
    projectId: b.projectId || null,
    attachments: [],
    metadata: null,
    version: 1,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    archivedAt: null,
  };
}
function buildGoal(b) {
  return {
    id: genId('g'),
    title: b.title || 'Sans titre',
    description: b.description ?? null,
    categoryId: b.categoryId || null,
    startDate: b.startDate ?? null,
    targetDate: b.targetDate ?? null,
    priority: b.priority || 'MEDIUM',
    status: b.status || 'NOT_STARTED',
    progress: b.progress ?? 0,
    projectIds: Array.isArray(b.projectIds) ? b.projectIds : [],
    version: 1,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    archivedAt: null,
  };
}
function buildCategory(b) {
  return {
    id: genId('c'),
    name: b.name || 'Nouvelle catégorie',
    color: b.color ?? null,
    icon: b.icon ?? null,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
}
function buildReminder(b) {
  return {
    id: genId('rem'),
    title: b.title || 'Rappel',
    remindAt: b.remindAt || nowIso(),
    channel: b.channel || 'IN_APP',
    status: 'PENDING',
    taskId: b.taskId ?? null,
    projectId: b.projectId ?? null,
    calendarEventId: b.calendarEventId ?? null,
    sentAt: null,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
}
function buildCalendarEvent(b) {
  return {
    id: genId('ce'),
    title: b.title || 'Événement',
    description: b.description ?? null,
    location: b.location ?? null,
    projectId: b.projectId ?? null,
    categoryId: b.categoryId ?? null,
    startAt: b.startAt || nowIso(),
    endAt: b.endAt ?? null,
    allDay: Boolean(b.allDay),
    version: 1,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
}

// --- Mise à jour générique ---
function applyUpdate(kind, e, b) {
  const copy = { ...e };
  const now = nowIso();
  const textFields = [
    'title',
    'name',
    'description',
    'notes',
    'content',
    'objective',
    'url',
    'location',
  ];
  for (const f of textFields) if (b[f] !== undefined) copy[f] = b[f];
  if (b.categoryId !== undefined) copy.categoryId = b.categoryId || null;
  if (b.projectId !== undefined) copy.projectId = b.projectId || null;
  if (b.tags !== undefined) copy.tags = mapTags(b.tags);
  if (b.priority !== undefined) copy.priority = b.priority;
  if (b.status !== undefined) copy.status = b.status;
  if (b.startDate !== undefined) copy.startDate = b.startDate;
  if (b.deadline !== undefined) copy.deadline = b.deadline;
  if (b.targetDate !== undefined) copy.targetDate = b.targetDate;
  if (b.progress !== undefined) copy.progress = b.progress;
  if (kind === 'projects') {
    if (b.coverImageUrl !== undefined) copy.coverImageUrl = b.coverImageUrl;
    if (b.budget !== undefined) copy.budget = b.budget;
    if (b.technologies !== undefined)
      copy.technologies = Array.isArray(b.technologies)
        ? b.technologies
        : String(b.technologies || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    if (b.originIdeaId !== undefined) copy.originIdeaId = b.originIdeaId || null;
  }
  if (kind === 'tasks') {
    if (b.dueDate !== undefined) copy.dueDate = b.dueDate;
    if (b.estimatedMinutes !== undefined) copy.estimatedMinutes = b.estimatedMinutes;
    if (b.actualMinutes !== undefined) copy.actualMinutes = b.actualMinutes;
    if (b.position !== undefined) copy.position = b.position;
    if (b.status === 'DONE' && copy.completedAt == null) copy.completedAt = now;
    if (b.status && b.status !== 'DONE') copy.completedAt = null;
  }
  if (kind === 'goals' && b.projectIds !== undefined)
    copy.projectIds = Array.isArray(b.projectIds) ? b.projectIds : [];
  if (kind === 'calendarEvents') {
    if (b.startAt !== undefined) copy.startAt = b.startAt;
    if (b.endAt !== undefined) copy.endAt = b.endAt;
    if (b.allDay !== undefined) copy.allDay = Boolean(b.allDay);
  }
  copy.updatedAt = now;
  if (copy.version !== undefined) copy.version += 1;
  return copy;
}

function archiveEntity(kind, e) {
  const copy = { ...e };
  if (kind === 'notes' || kind === 'resources') copy.archivedAt = nowIso();
  else copy.status = 'ARCHIVED';
  copy.updatedAt = nowIso();
  if (copy.version !== undefined) copy.version += 1;
  return copy;
}
function restoreEntity(kind, e) {
  const copy = { ...e };
  if (kind === 'notes' || kind === 'resources') copy.archivedAt = null;
  else copy.status = kind === 'projects' ? 'IDEA' : kind === 'goals' ? 'NOT_STARTED' : 'NEW';
  copy.updatedAt = nowIso();
  if (copy.version !== undefined) copy.version += 1;
  return copy;
}

// --- Verrou optimiste (If-Match / expectedVersion) ---
// Retourne null si la requête est valide, ou un objet { status, body } si elle ne l'est pas.
function checkVersion(req, body, entity) {
  if (!entity) return null;
  const header = req.headers['if-match'];
  const raw =
    body?.expectedVersion !== undefined
      ? body.expectedVersion
      : header && /^\s*(\d+)\s*$/.test(String(header))
        ? Number(String(header).trim())
        : undefined;
  if (raw === undefined || raw === null) return null; // pas de verrou demandé
  const expected = Number(raw);
  if (Number.isNaN(expected)) {
    return { status: 400, body: { message: 'If-Match/expectedVersion invalide.' } };
  }
  if (entity.version !== expected) {
    return {
      status: 409,
      body: {
        message: `Conflit de version : version attendue ${expected}, serveur ${entity.version}.`,
        expectedVersion: expected,
        serverVersion: entity.version,
      },
    };
  }
  return null;
}

// --- Dashboard (dérivé de l'état courant) ---
function buildDashboard() {
  const projects = db.projects;
  const tasks = db.tasks;
  const projectStatuses = [
    'IDEA',
    'TO_PLAN',
    'PLANNED',
    'IN_PROGRESS',
    'ON_HOLD',
    'COMPLETED',
    'ABANDONED',
    'ARCHIVED',
  ];
  const taskStatuses = ['TODO', 'IN_PROGRESS', 'WAITING', 'DONE', 'CANCELLED'];
  const countBy = (list, field, values) =>
    values.map((v) => ({ status: v, count: list.filter((x) => x[field] === v).length }));
  return {
    stats: {
      projects: {
        total: projects.length,
        inProgress: projects.filter((p) => p.status === 'IN_PROGRESS').length,
        completed: projects.filter((p) => p.status === 'COMPLETED').length,
        onHold: projects.filter((p) => p.status === 'ON_HOLD').length,
      },
      tasks: {
        total: tasks.length,
        done: tasks.filter((t) => t.status === 'DONE').length,
        overdue: tasks.filter(
          (t) => t.status !== 'DONE' && t.dueDate && new Date(t.dueDate) < new Date(),
        ).length,
        today: tasks.filter(
          (t) =>
            t.dueDate &&
            new Date(t.dueDate).toISOString().slice(0, 10) ===
              new Date().toISOString().slice(0, 10),
        ).length,
      },
    },
    projectStatusCounts: countBy(projects, 'status', projectStatuses),
    taskStatusCounts: countBy(tasks, 'status', taskStatuses),
    upcoming: [
      ...tasks
        .filter((t) => t.dueDate && t.status !== 'DONE')
        .map((t) => ({
          id: `u-${t.id}`,
          type: 'TASK_DUE',
          title: t.title,
          date: t.dueDate,
          resourceType: 'task',
          resourceId: t.id,
          projectId: t.projectId,
        })),
      ...projects
        .filter((p) => p.deadline)
        .map((p) => ({
          id: `u-${p.id}`,
          type: 'PROJECT_DEADLINE',
          title: p.name,
          date: p.deadline,
          resourceType: 'project',
          resourceId: p.id,
          projectId: null,
        })),
    ].sort((a, b) => new Date(a.date) - new Date(b.date)),
    latestIdeas: db.ideas
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5)
      .map((i) => ({
        id: i.id,
        title: i.title,
        status: i.status,
        priority: i.priority,
        createdAt: i.createdAt,
      })),
    recentActivities: [
      {
        id: 'a1',
        entityType: 'PROJECT',
        entityId: 'p1',
        action: 'updated',
        metadata: { title: 'Refonte du tableau de bord BRAIN' },
        createdAt: '2026-12-12T09:10:00.000Z',
      },
      {
        id: 'a2',
        entityType: 'TASK',
        entityId: 't1',
        action: 'updated',
        metadata: { title: 'Intégrer le graphique de statuts' },
        createdAt: '2026-12-12T08:40:00.000Z',
      },
      {
        id: 'a3',
        entityType: 'IDEA',
        entityId: 'i3',
        action: 'created',
        metadata: { title: 'Table basse modulaire' },
        createdAt: '2026-12-08T18:45:00.000Z',
      },
      {
        id: 'a4',
        entityType: 'GOAL',
        entityId: 'g1',
        action: 'updated',
        metadata: { title: 'Lancer la v1 de BRAIN' },
        createdAt: '2026-12-10T08:00:00.000Z',
      },
    ],
  };
}

// --- Helpers réponse ---
function sendJson(res, status, body, extraHeaders = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', ...extraHeaders });
  res.end(JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}
function authCookies() {
  return [
    `brain_access=${fakeAccessToken}; Path=/; HttpOnly; SameSite=Lax`,
    `brain_refresh=${fakeRefreshToken}; Path=/api/v1/auth; HttpOnly; SameSite=Lax`,
  ];
}

// --- Routeur ---
const server = http.createServer(async (req, res) => {
  try {
    await handleRequest(req, res);
  } catch (err) {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    console.error(`[mock-api] erreur sur ${req.method} ${url.pathname}:`, err);
    if (!res.headersSent)
      sendJson(res, 500, { message: `Erreur interne du mock: ${err?.message ?? err}` });
    else if (!res.writableEnded) res.end();
  }
});

async function handleRequest(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const path = url.pathname;
  const method = req.method;
  const body =
    method === 'POST' || method === 'PATCH' || method === 'PUT' || method === 'DELETE'
      ? await readBody(req)
      : {};

  // Auth
  if (path === `${BASE}/auth/login` && method === 'POST')
    return sendJson(res, 200, { user }, { 'Set-Cookie': authCookies() });
  if (path === `${BASE}/auth/refresh` && method === 'POST')
    return sendJson(
      res,
      200,
      { accessToken: fakeAccessToken, refreshToken: fakeRefreshToken, user },
      { 'Set-Cookie': authCookies() },
    );
  if (path === `${BASE}/auth/logout` && method === 'POST')
    return sendJson(
      res,
      200,
      { success: true },
      {
        'Set-Cookie': [
          'brain_access=; Path=/; HttpOnly; Max-Age=0',
          'brain_refresh=; Path=/api/v1/auth; HttpOnly; Max-Age=0',
        ],
      },
    );

  // Santé / utilisateur
  if (path === `${BASE}/health/live` && method === 'GET')
    return sendJson(res, 200, {
      status: 'ok',
      service: 'brain-api-mock',
      time: new Date().toISOString(),
    });
  if (path === `${BASE}/health/ready` && method === 'GET')
    return sendJson(res, 200, { status: 'ok', database: 'up' });
  if (path === `${BASE}/users/me` && method === 'GET') return sendJson(res, 200, user);
  if (path === `${BASE}/users/me/password` && method === 'PATCH')
    return sendJson(res, 200, { success: true });

  // Archives (suppression définitive)
  const archiveMatch = path.match(new RegExp(`^${BASE}/archives/([^/]+)/([^/]+)$`));
  if (archiveMatch && method === 'DELETE') {
    const typeMap = {
      IDEA: 'ideas',
      PROJECT: 'projects',
      NOTE: 'notes',
      RESOURCE: 'resources',
      GOAL: 'goals',
    };
    const kind = typeMap[archiveMatch[1]];
    if (kind) db[kind] = db[kind].filter((x) => x.id !== archiveMatch[2]);
    return sendJson(res, 200, { success: true });
  }

  // Pièces jointes (stubs)
  if (/^${BASE}\/attachments\/[^/]+\/download$/.test(path) && method === 'GET')
    return sendJson(res, 404, { message: 'Mock: aucun fichier' });
  if (/^${BASE}\/attachments\/[^/]+$/.test(path) && method === 'DELETE')
    return sendJson(res, 200, { success: true });
  if (path === `${BASE}/attachments` && method === 'POST')
    return sendJson(res, 201, {
      id: genId('att'),
      fileName: 'mock.txt',
      originalName: 'mock.txt',
      mimeType: 'text/plain',
      sizeBytes: 0,
      checksumSha256: null,
      createdAt: nowIso(),
      noteId: null,
      resourceId: null,
    });

  // Sous-tâches
  const subMatch = path.match(new RegExp(`^${BASE}/tasks/([^/]+)/subtasks/([^/]+)$`));
  if (subMatch && (method === 'PATCH' || method === 'DELETE')) {
    return sendJson(res, 200, { success: true });
  }
  if (new RegExp(`^${BASE}/tasks/([^/]+)/subtasks$`).test(path) && method === 'POST') {
    const task = find(db.tasks, path.split('/')[4]);
    const sub = {
      id: genId('st'),
      title: body.title || 'Sous-tâche',
      isCompleted: false,
      completedAt: null,
      position: 0,
      version: 1,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    if (task) task.subTasks = [...(task.subTasks || []), sub];
    return sendJson(res, 201, sub);
  }

  // Événements calendrier — création (sans id)
  if (path === `${BASE}/calendar/events` && method === 'POST') {
    const ev = buildCalendarEvent(body);
    db.calendarEvents.push(ev);
    return sendJson(res, 201, hydrate('calendarEvents', ev));
  }
  // Événements calendrier (structure calendar/events/:id)
  const ceMatch = path.match(new RegExp(`^${BASE}/calendar/events/([^/]+)$`));
  if (ceMatch) {
    const id = ceMatch[1];
    const entity = find(db.calendarEvents, id);
    if (method === 'PATCH' || method === 'PUT') {
      if (!entity) return sendJson(res, 404, { message: 'Introuvable' });
      const conflict = checkVersion(req, body, entity);
      if (conflict) return sendJson(res, conflict.status, conflict.body);
      const updated = applyUpdate('calendarEvents', entity, body);
      db.calendarEvents = db.calendarEvents.map((x) => (x.id === id ? updated : x));
      return sendJson(res, 200, hydrate('calendarEvents', updated));
    }
    if (method === 'DELETE') {
      if (entity) {
        const conflict = checkVersion(req, body, entity);
        if (conflict) return sendJson(res, conflict.status, conflict.body);
      }
      db.calendarEvents = db.calendarEvents.filter((x) => x.id !== id);
      return sendJson(res, 200, { success: true });
    }
    // GET détail géré plus bas
  }

  // Collections — création (POST sur /collection, sans id)
  const collCreate = path.match(
    new RegExp(`^${BASE}/(ideas|projects|tasks|goals|notes|resources|categories|reminders)$`),
  );
  if (collCreate && method === 'POST') {
    const kind = collCreate[1];
    const builders = {
      ideas: buildIdea,
      projects: buildProject,
      tasks: buildTask,
      goals: buildGoal,
      notes: buildNote,
      resources: buildResource,
      categories: buildCategory,
      reminders: buildReminder,
      calendarEvents: buildCalendarEvent,
    };
    const entity = builders[kind](body);
    db[kind].push(entity);
    return sendJson(res, 201, hydrate(kind, entity));
  }

  // Collections (avec gestion des sous-chemins de cycle de vie)
  const collMatch = path.match(
    new RegExp(
      `^${BASE}/(ideas|projects|tasks|goals|notes|resources|categories|reminders)/([^/]+)(?:/([a-z]+))?$`,
    ),
  );
  if (collMatch) {
    const kind = collMatch[1];
    if (kind) {
      const id = collMatch[2];
      const sub = collMatch[3]; // archive | restore | duplicate | transform
      if (sub) {
        const entity = find(db[kind], id);
        if (!entity) return sendJson(res, 404, { message: 'Introuvable' });
        if (sub !== 'transform') {
          const conflict = checkVersion(req, body, entity);
          if (conflict) return sendJson(res, conflict.status, conflict.body);
        }
        if (sub === 'archive') {
          const updated = archiveEntity(kind, entity);
          db[kind] = db[kind].map((x) => (x.id === id ? updated : x));
          return sendJson(res, 200, hydrate(kind, updated));
        }
        if (sub === 'restore') {
          const updated = restoreEntity(kind, entity);
          db[kind] = db[kind].map((x) => (x.id === id ? updated : x));
          return sendJson(res, 200, hydrate(kind, updated));
        }
        if (sub === 'duplicate') {
          const clone = {
            ...entity,
            id: genId(kind[0]),
            name: `${entity.name} (copie)`,
            status: kind === 'projects' ? 'IDEA' : entity.status,
            progress: 0,
            taskTotal: 0,
            taskDone: 0,
            archivedAt: null,
            version: 1,
            createdAt: nowIso(),
            updatedAt: nowIso(),
          };
          db[kind].push(clone);
          return sendJson(res, 200, hydrate(kind, clone));
        }
        if (sub === 'transform') {
          const project = buildProject({
            ...body,
            name: body.name || entity.title,
            originIdeaId: entity.id,
          });
          db.projects.push(project);
          entity.transformedProject = { id: project.id, name: project.name };
          entity.version = (entity.version ?? 1) + 1;
          entity.updatedAt = nowIso();
          return sendJson(res, 200, hydrate('projects', project));
        }
        return sendJson(res, 404, { message: 'Sous-action inconnue' });
      }
      // Création / mise à jour / suppression
      if (method === 'POST') {
        const builders = {
          ideas: buildIdea,
          projects: buildProject,
          tasks: buildTask,
          goals: buildGoal,
          notes: buildNote,
          resources: buildResource,
          categories: buildCategory,
          reminders: buildReminder,
          calendarEvents: buildCalendarEvent,
        };
        const entity = builders[kind](body);
        db[kind].push(entity);
        return sendJson(res, 201, hydrate(kind, entity));
      }
      if (method === 'PATCH' || method === 'PUT') {
        const entity = find(db[kind], id);
        if (!entity) return sendJson(res, 404, { message: 'Introuvable' });
        const conflict = checkVersion(req, body, entity);
        if (conflict) return sendJson(res, conflict.status, conflict.body);
        const updated = applyUpdate(kind, entity, body);
        db[kind] = db[kind].map((x) => (x.id === id ? updated : x));
        return sendJson(res, 200, hydrate(kind, updated));
      }
      if (method === 'DELETE') {
        const entity = find(db[kind], id);
        if (entity) {
          const conflict = checkVersion(req, body, entity);
          if (conflict) return sendJson(res, conflict.status, conflict.body);
        }
        db[kind] = db[kind].filter((x) => x.id !== id);
        return sendJson(res, 200, { success: true });
      }
    }
  }

  // Lectures (GET) — listes paginées + détails
  if (method === 'GET') {
    if (path === `${BASE}/categories`) return sendJson(res, 200, hydrateList('categories'));
    if (path === `${BASE}/tags`) return sendJson(res, 200, db.tags);
    if (path === `${BASE}/dashboard`) return sendJson(res, 200, buildDashboard());
    if (path === `${BASE}/ideas`) return sendJson(res, 200, paginate(hydrateList('ideas')));
    if (path === `${BASE}/projects`) return sendJson(res, 200, paginate(hydrateList('projects')));
    if (path === `${BASE}/tasks`) return sendJson(res, 200, paginate(hydrateList('tasks')));
    if (path === `${BASE}/goals`) return sendJson(res, 200, paginate(hydrateList('goals')));
    if (path === `${BASE}/notes`) return sendJson(res, 200, paginate(hydrateList('notes')));
    if (path === `${BASE}/resources`) return sendJson(res, 200, paginate(hydrateList('resources')));
    if (path === `${BASE}/reminders`) return sendJson(res, 200, paginate(db.reminders));
    if (path === `${BASE}/calendar`) return sendJson(res, 200, calendarItemsView());
    if (path === `${BASE}/calendar/events`)
      return sendJson(res, 200, hydrateList('calendarEvents'));
    if (path === `${BASE}/archives`)
      return sendJson(res, 200, {
        ideas: hydrateList('ideas').filter((i) => i.status === 'ARCHIVED'),
        projects: hydrateList('projects').filter((p) => p.status === 'ARCHIVED'),
        notes: hydrateList('notes').filter((n) => n.archivedAt),
        resources: hydrateList('resources').filter((r) => r.archivedAt),
        goals: hydrateList('goals').filter((g) => g.status === 'ARCHIVED'),
      });
    if (path === `${BASE}/activities`) return sendJson(res, 200, buildDashboard().recentActivities);
    if (path === `${BASE}/search`) {
      const q = (url.searchParams.get('q') ?? '').toLowerCase();
      const results = q
        ? [...db.projects, ...db.ideas, ...db.tasks]
            .filter((x) => x.title.toLowerCase().includes(q))
            .map((x) => ({
              id: x.id,
              type:
                x === db.projects.find((p) => p.id === x.id)
                  ? 'PROJECT'
                  : x === db.ideas.find((i) => i.id === x.id)
                    ? 'IDEA'
                    : 'TASK',
              title: x.title,
              excerpt: x.description || '',
              status: x.status || null,
              updatedAt: x.updatedAt,
            }))
        : [];
      return sendJson(res, 200, { query: q, results: results.slice(0, 20) });
    }
    const detailMatch = path.match(
      new RegExp(`^${BASE}/(ideas|projects|tasks|goals|notes|resources|calendar/events)/([^/]+)$`),
    );
    if (detailMatch) {
      const dk = detailMatch[1] === 'calendar/events' ? 'calendarEvents' : detailMatch[1];
      const entity = hydrateById(dk, detailMatch[2]);
      return entity ? sendJson(res, 200, entity) : sendJson(res, 404, { message: 'Introuvable' });
    }
  }

  sendJson(res, 404, { message: `Route mock non implémentée : ${method} ${path}` });
}

function paginate(items) {
  const total = items.length;
  return {
    items,
    total,
    page: 1,
    pageSize: Math.max(total, 1),
    totalPages: Math.max(1, Math.ceil(total / 20)),
  };
}
function calendarItemsView() {
  return [
    ...db.tasks
      .filter((t) => t.dueDate)
      .map((t) => ({
        id: `ci-${t.id}`,
        type: 'TASK',
        title: t.title,
        date: t.dueDate.slice(0, 10),
        endDate: null,
        status: t.status,
        resourceType: 'task',
        resourceId: t.id,
        projectId: t.projectId,
        categoryId: null,
      })),
    ...db.projects
      .filter((p) => p.deadline)
      .map((p) => ({
        id: `ci-${p.id}`,
        type: 'PROJECT',
        title: p.name,
        date: p.deadline.slice(0, 10),
        endDate: null,
        status: p.status,
        resourceType: 'project',
        resourceId: p.id,
        projectId: null,
        categoryId: null,
      })),
    ...db.calendarEvents.map((e) => ({
      id: `ci-${e.id}`,
      type: 'EVENT',
      title: e.title,
      date: e.startAt.slice(0, 10),
      endDate: e.endAt ? e.endAt.slice(0, 10) : null,
      status: null,
      resourceType: 'event',
      resourceId: e.id,
      projectId: e.projectId,
      categoryId: e.categoryId,
    })),
  ];
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(
    `[mock-api] BRAIN fake backend (état mutable) en écoute sur http://localhost:${PORT}${BASE}`,
  );
});
