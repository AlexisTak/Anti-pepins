import { ImageResponse } from 'next/og'

export const size = {
  width: 1200,
  height: 630,
}

export const contentType = 'image/png'
export const runtime = 'nodejs'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          padding: '56px',
          background: 'linear-gradient(135deg, #052e2b 0%, #065f46 55%, #d1fae5 100%)',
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
            border: '1px solid rgba(255,255,255,0.18)',
            padding: '40px',
            background: 'rgba(2, 6, 23, 0.22)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div
              style={{
                display: 'flex',
                fontSize: 28,
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#a7f3d0',
              }}
            >
              Blog Anti-Pepins
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 860 }}>
            <div style={{ display: 'flex', fontSize: 68, fontWeight: 800, lineHeight: 1.05 }}>
              Alertes et conseils pour eviter les Escroqueries en ligne
            </div>
            <div style={{ display: 'flex', fontSize: 28, lineHeight: 1.35, color: '#dcfce7' }}>
              Guides pratiques, signaux d'alerte et reflexes de protection pour phishing, faux sites, fraude bancaire et usurpation.
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', fontSize: 24, color: '#ecfdf5' }}>
              anti-pepins.biscuits-ia.com/blog
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '14px 22px',
                background: '#ecfccb',
                color: '#14532d',
                fontSize: 24,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
              }}
            >
              Anti-Escroquerie
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  )
}
