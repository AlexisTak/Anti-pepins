import { NextResponse } from 'next/server';
import { z } from 'zod';
import { gradeQuiz } from '@/lib/quiz-catalog';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const MAX_BODY_BYTES = 8192;
const submitSchema = z.object({
  answers: z.record(z.string().uuid(), z.string().uuid()),
}).strict();

async function parseBody(req: Request): Promise<{ payload: unknown } | { error: 400 | 413 }> {
  if (Number(req.headers.get('content-length')) > MAX_BODY_BYTES) return { error: 413 };
  if (!req.body) return { error: 400 };

  const reader = req.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let json = '';

  try {
    for (;;) {
      const current = await reader.read();
      if (current.done) break;
      size += current.value.byteLength;
      if (size > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => {});
        return { error: 413 };
      }
      json += decoder.decode(current.value, { stream: true });
    }
    return { payload: JSON.parse(json + decoder.decode()) };
  } catch {
    return { error: 400 };
  } finally {
    reader.releaseLock();
  }
}

export async function POST(req: Request, { params }: RouteParams) {
  const contentType = req.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (contentType !== 'application/json') {
    return NextResponse.json({ error: 'Content-Type invalide. JSON requis.' }, { status: 415 });
  }

  const body = await parseBody(req);
  if ('error' in body) {
    return NextResponse.json({
      error: body.error === 413 ? 'Réponses trop volumineuses.' : 'Données invalides.',
    }, { status: body.error });
  }
  const parsed = submitSchema.safeParse(body.payload);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });
  }

  const { id } = await params;
  const attempt = gradeQuiz(id, parsed.data.answers);
  if (attempt.kind === 'not-found') {
    return NextResponse.json({ error: 'Quiz introuvable.' }, { status: 404 });
  }
  if (attempt.kind === 'invalid-answers') {
    return NextResponse.json({ error: 'Les réponses doivent correspondre à ce quiz.' }, { status: 400 });
  }
  return NextResponse.json(attempt.completion, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
