import { ProjectForm } from '@/components/content/project-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getCategories } from '@/lib/content-api';

export default async function NewProjectPage() {
  const categories = await getCategories();
  return (
    <div className="mx-auto max-w-4xl">
      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="text-2xl text-[#111c3d]">Nouveau projet</CardTitle>
          <CardDescription>
            Définissez le résultat attendu, puis ajustez la planification. Les tâches seront
            ajoutées en phase 4.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProjectForm categories={categories} />
        </CardContent>
      </Card>
    </div>
  );
}
