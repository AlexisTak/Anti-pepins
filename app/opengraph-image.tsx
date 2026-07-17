import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

export const runtime = 'nodejs';
export const alt = "Anti-Pépins — Analysez un message suspect en quelques secondes";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image(): Promise<ImageResponse> {
  const logoData = await readFile(join(process.cwd(), 'public', 'logo.webp'));
  // satori (next/og's renderer) fails to decode WebP data URIs — convert to PNG first.
  const logoPng = await sharp(logoData).png().toBuffer();
  const logoSrc = `data:image/png;base64,${logoPng.toString('base64')}`;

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
          backgroundImage: 'linear-gradient(135deg, #F0FDF4 0%, #FFFFFF 60%, #DCFCE7 100%)',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={120} height={120} style={{ borderRadius: 24 }} alt="" />
        <div style={{ display: 'flex', marginTop: 32, fontSize: 64, fontWeight: 700, color: '#0F172A' }}>
          Anti-Pépins
        </div>
        <div style={{ display: 'flex', marginTop: 16, fontSize: 32, color: '#15803D', fontWeight: 600 }}>
          Analysez un message suspect en 5 secondes
        </div>
      </div>
    ),
    { ...size }
  );
}
