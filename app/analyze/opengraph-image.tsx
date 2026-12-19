import { ImageResponse } from 'next/og';
import { brandIconDataUrl } from '@/lib/seo/brand-image';

export const runtime = 'nodejs';
export const alt = "Analyseur d'arnaques gratuit — Anti-Pépins";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image(): Promise<ImageResponse> {
  const logoSrc = await brandIconDataUrl();
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FFFFFF',
          padding: 80,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#FEF2F2',
            border: '4px solid #FECACA',
            borderRadius: 24,
            padding: '32px 48px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 96,
              height: 96,
              marginRight: 24,
              borderRadius: 48,
              backgroundColor: '#DC2626',
              color: '#FFFFFF',
              fontSize: 40,
              fontWeight: 700,
            }}
          >
            92
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 24, fontWeight: 700, color: '#B91C1C', textTransform: 'uppercase' }}>
              Critique — 92/100
            </div>
            <div style={{ display: 'flex', fontSize: 32, fontWeight: 700, color: '#0F172A' }}>
              Ne cliquez pas sur ce lien
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', marginTop: 48, fontSize: 56, fontWeight: 700, color: '#0F172A', textAlign: 'center' }}>
          Analyseur d&apos;arnaques gratuit
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16, fontSize: 28, color: '#475569' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={42} height={42} alt="" />
          Anti-Pépins — IA + 200 règles, résultat en 5 secondes
        </div>
      </div>
    ),
    { ...size }
  );
}
