import { NoteForm } from '@/components/productivity/note-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getCategories, getProjects } from '@/lib/content-api';

export default async function NewNotePage() {
  const [categories, projects] = await Promise.all([
    getCategories(),
    getProjects({ page: 1, pageSize: 100 }),
  ]);
  return (
    <div className="mx-auto max-w-4xl">
      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="text-2xl text-[#111c3d]">Nouvelle note</CardTitle>
          <CardDescription>
            Conservez une information avec ses tags et ses relations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NoteForm categories={categories} projects={projects.items} />
        </CardContent>
      </Card>
    </div>
  );
}
