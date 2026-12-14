import { authenticatedApi } from '@/lib/auth';

export async function POST(request: Request): Promise<Response> {
  try {
    const formData = await request.formData();
    const response = await authenticatedApi('/attachments', {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(60_000),
    });
    return new Response(response.body, {
      status: response.status,
      headers: { 'Content-Type': response.headers.get('Content-Type') ?? 'application/json' },
    });
  } catch {
    return Response.json(
      { message: 'Le fichier n’a pas pu être transmis à l’API.' },
      { status: 503 },
    );
  }
}
