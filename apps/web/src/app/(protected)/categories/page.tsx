import { Shapes } from 'lucide-react';
import { CategoryForm } from '@/components/content/category-form';
import { getCategories } from '@/lib/content-api';

export default async function CategoriesPage() {
  const categories = await getCategories();
  return (
    <div className="space-y-7">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">Catégories</h1>
        <p className="mt-2 max-w-2xl leading-7 text-slate-600">
          Personnalisez les catégories utilisées par vos idées et projets. La suppression logique
          conserve les contenus associés.
        </p>
      </section>
      <section>
        <h2 className="mb-3 font-medium text-[#111c3d]">Nouvelle catégorie</h2>
        <div className="max-w-xl">
          <CategoryForm />
        </div>
      </section>
      <section>
        <h2 className="mb-3 font-medium text-[#111c3d]">Vos catégories ({categories.length})</h2>
        {categories.length > 0 ? (
          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {categories.map((category) => (
              <CategoryForm key={category.id} category={category} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
            <Shapes className="mx-auto mb-3 size-7 text-violet-500" />
            Aucune catégorie active. Créez-en une ci-dessus.
          </div>
        )}
      </section>
    </div>
  );
}
