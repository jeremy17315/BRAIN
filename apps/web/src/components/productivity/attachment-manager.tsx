'use client';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Download, FileUp, Trash2 } from 'lucide-react';
import type { Attachment } from '@brain/shared';
import { deleteAttachmentAction } from '@/app/(protected)/attachment-actions';
import { ConfirmAction } from '@/components/content/confirm-action';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function AttachmentManager({
  parent,
  attachments,
}: {
  parent: { noteId?: string; resourceId?: string };
  attachments: Attachment[];
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch('/api/attachments', {
        method: 'POST',
        body: new FormData(event.currentTarget),
      });
      // L'hébergeur refuse les gros fichiers avant BRAIN, sans réponse JSON.
      if (response.status === 413) throw new Error('Ce fichier est trop volumineux.');
      const body = (await response.json()) as { message?: string | string[] };
      if (!response.ok) {
        const message = Array.isArray(body.message) ? body.message.join(' ') : body.message;
        throw new Error(message ?? 'Le téléversement a échoué.');
      }
      formRef.current?.reset();
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Le téléversement a échoué.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="font-medium text-[#111c3d]">Pièces jointes ({attachments.length})</h2>
      <div className="space-y-2">
        {attachments.map((attachment) => (
          <div
            key={attachment.id}
            className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm"
          >
            <a
              href={`/api/attachments/${attachment.id}/download`}
              className="inline-flex flex-1 items-center gap-2 font-medium text-violet-700 hover:underline"
            >
              <Download className="size-4" /> {attachment.originalName}
            </a>
            <span className="text-xs text-slate-500">
              {Math.ceil(attachment.sizeBytes / 1024)} Ko
            </span>
            <ConfirmAction
              action={deleteAttachmentAction.bind(null, attachment.id)}
              variant="ghost"
              size="xs"
              confirmation="Supprimer ce fichier ?"
            >
              <Trash2 /> Supprimer
            </ConfirmAction>
          </div>
        ))}
        {attachments.length === 0 ? (
          <p className="text-sm text-slate-500">Aucun fichier associé.</p>
        ) : null}
      </div>
      <form ref={formRef} onSubmit={upload} className="space-y-3 rounded-lg bg-slate-50 p-4">
        {Object.entries(parent).map(([key, value]) => (
          <input key={key} type="hidden" name={key} value={value} />
        ))}
        <Input
          name="file"
          type="file"
          required
          accept="image/*,.pdf,.txt,.md,.json,.zip"
          aria-label="Fichier à ajouter"
        />
        <p className="text-xs text-slate-500">
          Types et taille sont validés par le serveur selon sa configuration.
        </p>
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <Button type="submit" disabled={pending} variant="outline">
          <FileUp />
          {pending ? 'Téléversement…' : 'Ajouter un fichier'}
        </Button>
      </form>
    </div>
  );
}
