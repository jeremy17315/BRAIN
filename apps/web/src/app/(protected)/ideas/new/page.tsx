import { IdeaForm } from '@/components/content/idea-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getCategories } from '@/lib/content-api';

export default async function NewIdeaPage() {
  const categories = await getCategories();
  return (
    <div className="mx-auto max-w-3xl">
      <Card className="bg-white">
        <CardHeader>
          <CardTitle className="text-2xl text-[#111c3d]">Nouvelle idée</CardTitle>
          <CardDescription>
            Seul le titre est nécessaire. Vous pourrez compléter ou transformer cette idée plus
            tard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <IdeaForm categories={categories} />
        </CardContent>
      </Card>
    </div>
  );
}
