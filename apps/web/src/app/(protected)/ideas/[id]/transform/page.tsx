import { notFound, redirect } from 'next/navigation';
import { ProjectForm } from '@/components/content/project-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getCategories, getIdea } from '@/lib/content-api';

export default async function TransformIdeaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [idea, categories] = await Promise.all([getIdea(id), getCategories()]);
  if (!idea) {
    notFound();
  }
  if (idea.transformedProject) {
    redirect(`/projects/${idea.transformedProject.id}`);
  }
  if (idea.status === 'ARCHIVED') {
    redirect(`/ideas/${idea.id}`);
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="text-2xl text-[#111c3d]">Transformer « {idea.title} »</CardTitle>
          <CardDescription>
            Ajustez les informations du projet. L’idée d’origine et ses relations seront conservées.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProjectForm idea={idea} categories={categories} />
        </CardContent>
      </Card>
    </div>
  );
}
