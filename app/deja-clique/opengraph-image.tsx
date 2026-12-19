import { ImageResponse } from 'next/og';
import { brandIconDataUrl } from '@/lib/seo/brand-image';

export const runtime = 'nodejs';
export const alt = 'Vous avez cliqué ? Voici les 6 étapes — Anti-Pépins';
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
          backgroundColor: '#FFFBEB',
          borderTop: '16px solid #FCD34D',
          padding: 80,
        }}
      >
        <div style={{ display: 'flex', fontSize: 28, fontWeight: 700, color: '#B45309', textTransform: 'uppercase', letterSpacing: 2 }}>
          Pas de panique
        </div>
        <div style={{ display: 'flex', marginTop: 24, fontSize: 64, fontWeight: 700, color: '#0F172A', textAlign: 'center' }}>
          Vous avez cliqué ?
        </div>
        <div style={{ display: 'flex', marginTop: 16, fontSize: 40, fontWeight: 600, color: '#B45309', textAlign: 'center' }}>
          Les 6 étapes immédiates à suivre
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 40, fontSize: 28, color: '#475569' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={42} height={42} alt="" />
          Anti-Pépins — Guide gratuit, sans inscription
        </div>
      </div>
    ),
    { ...size }
  );
}
