import { NextResponse } from 'next/server';
import { getPostBySlug } from '@/lib/blog/loader';

export const dynamic = 'force-static';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post || (post.frontmatter.draft && process.env.NODE_ENV === 'production')) {
    return new NextResponse('Article non trouvé', { status: 404 });
  }

  return new NextResponse(post.content, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  });
}
