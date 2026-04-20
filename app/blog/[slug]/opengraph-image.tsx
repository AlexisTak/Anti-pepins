import { ImageResponse } from 'next/og'
import { client } from '@/sanity/client'

const OG_POST_QUERY = `
  *[_type == "post" && slug.current == $slug][0] {
    title,
    excerpt,
    dangerLevel,
    scamType,
    "category": categories[0]->title
  }
`

const DANGER_LABELS: Record<string, string> = {
  low: 'Niveau faible',
  medium: 'Niveau modere',
  high: 'Niveau eleve',
  critical: 'Niveau critique',
}

export const size = {
  width: 1200,
  height: 630,
}

export const contentType = 'image/png'
export const runtime = 'nodejs'

type OgPost = {
  title?: string
  excerpt?: string
  dangerLevel?: 'low' | 'medium' | 'high' | 'critical'
  scamType?: string
  category?: string
}

interface OgImageProps {
  params: Promise<{ slug: string }>
}

export default async function OpenGraphImage({ params }: Readonly<OgImageProps>) {
  const { slug } = await params
  const post = await client.fetch<OgPost | null>(OG_POST_QUERY, { slug })

  const title = post?.title ?? 'Alerte Escroquerie'
  const excerpt = (post?.excerpt ?? 'Conseils et reflexes pour reconnaitre cette Escroquerie et s en proteger.').slice(0, 140)
  const eyebrow = [post?.category, post?.scamType?.replaceAll('_', ' ')].filter(Boolean).join(' • ') || 'Blog Anti-Pepins'
  const level = post?.dangerLevel ? DANGER_LABELS[post.dangerLevel] : 'Vigilance'
  const levelColors = {
    low: { bg: '#dcfce7', text: '#166534' },
    medium: { bg: '#fef3c7', text: '#92400e' },
    high: { bg: '#fee2e2', text: '#991b1b' },
    critical: { bg: '#ffe4e6', text: '#9f1239' },
  }
  const badge = post?.dangerLevel ? levelColors[post.dangerLevel] : { bg: '#d1fae5', text: '#065f46' }

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          padding: '44px',
          background: 'linear-gradient(135deg, #022c22 0%, #065f46 50%, #0f172a 100%)',
          color: '#f8fafc',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: '100%',
            height: '100%',
            border: '1px solid rgba(255,255,255,0.16)',
            background: 'rgba(15, 23, 42, 0.35)',
            padding: '40px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', fontSize: 24, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a7f3d0' }}>
              {eyebrow}
            </div>
            <div
              style={{
                display: 'flex',
                padding: '12px 18px',
                background: badge.bg,
                color: badge.text,
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              {level}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22, maxWidth: 920 }}>
            <div style={{ display: 'flex', fontSize: 72, fontWeight: 800, lineHeight: 1.03 }}>
              {title}
            </div>
            <div style={{ display: 'flex', fontSize: 28, lineHeight: 1.35, color: '#e2e8f0' }}>
              {excerpt}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', fontSize: 24, color: '#dcfce7' }}>
              anti-pepins.biscuits-ia.com/blog/{slug}
            </div>
            <div style={{ display: 'flex', fontSize: 24, fontWeight: 700 }}>
              Anti-Pepins
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  )
}
