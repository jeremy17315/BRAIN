import { notFound } from 'next/navigation';
import { Archive, RotateCcw, Trash2 } from 'lucide-react';
import { noteLifecycleAction } from '@/app/(protected)/knowledge-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { AttachmentManager } from '@/components/productivity/attachment-manager';
import { NoteForm } from '@/components/productivity/note-form';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/content';
import { lifecycleOperation } from '@/lib/operations';
import { getCategories, getNote, getProjects } from '@/lib/content-api';

export default async function NoteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [note, categories, projects] = await Promise.all([
    getNote(id),
    getCategories(),
    getProjects({ page: 1, pageSize: 100 }),
  ]);
  if (!note) notFound();
  const archived = Boolean(note.archivedAt);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="flex gap-2">
            {note.category ? <Badge>{note.category.name}</Badge> : null}
            {note.project ? <Badge variant="outline">{note.project.name}</Badge> : null}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111c3d]">{note.title}</h1>
          <p className="text-sm text-slate-500">
            Modifiée le {formatDate(note.updatedAt)} · version {note.version}
          </p>
        </div>
        <div className="flex gap-2">
          <ConfirmAction
            action={noteLifecycleAction.bind(null, note.id, archived ? 'restore' : 'archive')}
            operation={lifecycleOperation(
              'note',
              note.id,
              archived ? 'restore' : 'archive',
              note.title,
            )}
            version={note.version}
          >
            {archived ? <RotateCcw /> : <Archive />}
            {archived ? 'Restaurer' : 'Archiver'}
          </ConfirmAction>
          <ConfirmAction
            action={noteLifecycleAction.bind(null, note.id, 'delete')}
            operation={lifecycleOperation('note', note.id, 'delete', note.title)}
            version={note.version}
            variant="destructive"
            confirmation="Supprimer cette note ?"
          >
            <Trash2 /> Supprimer
          </ConfirmAction>
        </div>
      </section>
      <Card className="bg-white">
        <CardHeader>
          <CardTitle>Contenu de la note</CardTitle>
        </CardHeader>
        <CardContent>
          <NoteForm note={note} categories={categories} projects={projects.items} />
        </CardContent>
      </Card>
      <Card className="bg-white">
        <CardContent className="pt-6">
          <AttachmentManager parent={{ noteId: note.id }} attachments={note.attachments} />
        </CardContent>
      </Card>
    </div>
  );
}
