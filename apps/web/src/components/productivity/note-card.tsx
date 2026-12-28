import Link from 'next/link';
import { Archive, RotateCcw } from 'lucide-react';
import type { Note } from '@brain/shared';
import { noteLifecycleAction } from '@/app/(protected)/knowledge-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/content';
import { lifecycleOperation } from '@/lib/operations';

export function NoteCard({ note }: { note: Note }) {
  const archived = Boolean(note.archivedAt);
  return (
    <Card className="bg-white">
      <CardHeader>
        <div className="flex flex-wrap gap-2">
          {note.category ? <Badge variant="secondary">{note.category.name}</Badge> : null}
          {note.project ? <Badge variant="outline">{note.project.name}</Badge> : null}
        </div>
        <CardTitle className="pt-2">
          <Link href={`/notes/${note.id}`} className="hover:text-violet-700 hover:underline">
            {note.title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="line-clamp-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">
          {note.content || 'Aucun contenu.'}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {note.tags.map((tag) => (
            <Badge key={tag.id} variant="outline">
              #{tag.name}
            </Badge>
          ))}
        </div>
      </CardContent>
      <CardFooter className="justify-between text-xs text-slate-500">
        <span>{formatDate(note.updatedAt)}</span>
        <ConfirmAction
          action={noteLifecycleAction.bind(null, note.id, archived ? 'restore' : 'archive')}
          operation={lifecycleOperation(
            'note',
            note.id,
            archived ? 'restore' : 'archive',
            note.title,
          )}
          version={note.version}
          variant="ghost"
          size="xs"
        >
          {archived ? <RotateCcw /> : <Archive />}
          {archived ? 'Restaurer' : 'Archiver'}
        </ConfirmAction>
      </CardFooter>
    </Card>
  );
}
