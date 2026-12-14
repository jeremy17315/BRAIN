import { ResourceForm } from '@/components/productivity/resource-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getCategories, getProjects } from '@/lib/content-api';

export default async function NewResourcePage() {
  const [categories, projects] = await Promise.all([
    getCategories(),
    getProjects({ page: 1, pageSize: 100 }),
  ]);
  return (
    <div className="mx-auto max-w-3xl">
      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="text-2xl text-[#111c3d]">Nouvelle ressource</CardTitle>
          <CardDescription>
            Enregistrez un lien ou créez une ressource avant d’y ajouter des fichiers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResourceForm categories={categories} projects={projects.items} />
        </CardContent>
      </Card>
    </div>
  );
}
