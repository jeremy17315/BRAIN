'use client';

import type { Category, Note, Project } from '@brain/shared';
import { saveNoteAction } from '@/app/(protected)/knowledge-actions';
import { ActionFeedback } from '@/components/auth/action-feedback';
import { useSyncedForm } from '@/components/sync/use-synced-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { withLinkedProjects } from '@/lib/content';
import { noteFields, saveNoteOperation } from '@/lib/operations';

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

export function NoteForm({
  note,
  categories,
  projects,
}: {
  note?: Note;
  categories: Category[];
  projects: Project[];
}) {
  const { state, pending, formProps } = useSyncedForm({
    action: saveNoteAction,
    operation: saveNoteOperation,
    fields: note ? noteFields(note) : undefined,
    version: note?.version,
  });
  return (
    <form {...formProps} className="space-y-5">
      {note ? <input type="hidden" name="id" value={note.id} /> : null}
      <ActionFeedback state={state} />
      <div className="space-y-2">
        <Label htmlFor="title">Titre</Label>
        <Input id="title" name="title" defaultValue={note?.title} required maxLength={200} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="content">Contenu</Label>
        <Textarea
          id="content"
          name="content"
          defaultValue={note?.content ?? ''}
          rows={14}
          required
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="categoryId">Catégorie</Label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={note?.category?.id ?? ''}
            className={selectClass}
          >
            <option value="">Aucune</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="projectId">Projet</Label>
          <select
            id="projectId"
            name="projectId"
            defaultValue={note?.project?.id ?? ''}
            className={selectClass}
          >
            <option value="">Aucun</option>
            {withLinkedProjects(projects, note?.project).map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="tags">Tags</Label>
        <Input
          id="tags"
          name="tags"
          defaultValue={note?.tags.map((tag) => tag.name).join(', ') ?? ''}
          placeholder="documentation, référence"
        />
      </div>
      <Button
        type="submit"
        disabled={pending}
        className="bg-[#111c3d] text-white hover:bg-[#1d2c55]"
      >
        {pending ? 'Enregistrement…' : note ? 'Enregistrer' : 'Créer la note'}
      </Button>
    </form>
  );
}
