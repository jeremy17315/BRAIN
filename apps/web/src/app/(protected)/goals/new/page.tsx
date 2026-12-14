import { GoalForm } from '@/components/productivity/goal-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getCategories, getProjects } from '@/lib/content-api';

export default async function NewGoalPage() {
  const [categories, projects] = await Promise.all([
    getCategories(),
    getProjects({ page: 1, pageSize: 100 }),
  ]);
  return (
    <div className="mx-auto max-w-4xl">
      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="text-2xl text-[#111c3d]">Nouvel objectif</CardTitle>
          <CardDescription>
            Un objectif décrit un résultat ; les projets décrivent les actions pour y parvenir.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <GoalForm categories={categories} projects={projects.items} />
        </CardContent>
      </Card>
    </div>
  );
}
