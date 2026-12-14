import { TaskForm } from '@/components/productivity/task-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getProjects } from '@/lib/content-api';
import { readSearchParams } from '@/lib/search-params';
import type { RawSearchParams } from '@/lib/search-params';

export default async function NewTaskPage({ searchParams }: { searchParams: RawSearchParams }) {
  const [values, projects] = await Promise.all([
    readSearchParams(searchParams),
    getProjects({ page: 1, pageSize: 100 }),
  ]);
  return (
    <div className="mx-auto max-w-3xl">
      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="text-2xl text-[#111c3d]">Nouvelle tâche</CardTitle>
          <CardDescription>
            Créez une tâche indépendante ou associez-la à un projet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TaskForm projects={projects.items} defaultProjectId={values.projectId} />
        </CardContent>
      </Card>
    </div>
  );
}
