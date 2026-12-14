import { authenticatedApi } from '@/lib/auth';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const response = await authenticatedApi(`/attachments/${id}/download`);
  if (!response.ok) {
    return Response.json(
      { message: 'Fichier introuvable ou inaccessible.' },
      { status: response.status },
    );
  }
  const headers = new Headers();
  for (const name of ['Content-Type', 'Content-Disposition', 'Content-Length']) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(response.body, { status: 200, headers });
}
