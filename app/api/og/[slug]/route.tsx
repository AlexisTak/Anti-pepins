import { ImageResponse } from 'next/og';
import { SITE_URL } from '@/lib/seo/site-url';
import { NextRequest } from 'next/server';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

import { getPostBySlug, getAuthor } from '@/lib/blog/loader';

export const runtime = 'nodejs';
export const contentType = 'image/png';

// 1 hour default, 24 hours for production builds.
const CACHE_MAX_AGE = process.env.NODE_ENV === 'production' ? 86400 : 3600;

function splitTitle(title: string): string[] {
  if (title.length <= 40) return [title];
  const words = title.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if ((current + ' ' + word).trim().length > 44 && current.length > 0) {
      lines.push(current.trim());
      current = word;
    } else {
      current = (current + ' ' + word).trim();
    }
  }
  if (current.length > 0) lines.push(current.trim());

  return lines.slice(0, 3);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) {
    return new Response('Post not found', { status: 404 });
  }

  const author = getAuthor(post.frontmatter.author);
  const fm = post.frontmatter;
  const title = fm.seo.title ?? fm.title;
  const category = fm.categories[0] ?? 'Anti-arnaque';

  const logoData = await readFile(join(process.cwd(), 'public', 'logo.webp'));
  const logoPng = await sharp(logoData).png().toBuffer();
  const logoSrc = `data:image/png;base64,${logoPng.toString('base64')}`;

  const titleLines = splitTitle(title);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#0F172A',
          padding: 64,
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={72} height={72} alt="" />
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 700, color: '#FFFFFF' }}>
              Anti-Pépins
            </div>
            <div style={{ fontSize: 18, color: '#94A3B8' }}>
              Blog anti-arnaques
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            marginTop: 48,
            gap: 8,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignSelf: 'flex-start',
              borderRadius: 9999,
              backgroundColor: '#1E40AF',
              padding: '8px 16px',
              fontSize: 16,
              fontWeight: 600,
              color: '#FFFFFF',
              textTransform: 'uppercase',
              letterSpacing: 1,
            }}
          >
            {category}
          </div>

          {titleLines.map((line, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                fontSize: line.length > 32 ? 52 : 64,
                fontWeight: 800,
                color: '#FFFFFF',
                lineHeight: 1.1,
              }}
            >
              {line}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flex: 1 }} />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #334155',
            paddingTop: 24,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: '#1D4ED8',
                color: '#FFFFFF',
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              {(author?.frontmatter.name ?? 'A').charAt(0).toUpperCase()}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ fontSize: 18, fontWeight: 600, color: '#FFFFFF' }}>
                {author?.frontmatter.name ?? 'Anti-Pépins'}
              </div>
              <div style={{ fontSize: 14, color: '#94A3B8' }}>
                {new Date(fm.datePublished).toLocaleDateString('fr-FR', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </div>
            </div>
          </div>

          <div style={{ fontSize: 16, color: '#94A3B8' }}>
            {new URL(SITE_URL).hostname}
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': `public, max-age=${CACHE_MAX_AGE}, stale-while-revalidate=${CACHE_MAX_AGE * 2}`,
      },
    },
  );
}
