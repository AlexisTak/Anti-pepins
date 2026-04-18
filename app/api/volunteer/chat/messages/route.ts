import { NextResponse } from 'next/server';
import { jsonResponse } from '@/lib/api-helpers';

export async function GET(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'HEAD' });
}

export async function DELETE(): Promise<NextResponse> {
  return jsonResponse({ error: 'Les bénévoles ne peuvent pas supprimer les conversations.' }, 403);
}

export async function POST(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'HEAD' });
}

export async function PUT(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'HEAD' });
}

export async function PATCH(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'HEAD' });
}
