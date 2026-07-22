### Task 4: `/analyze` Open Graph image + cleanup

**Files:**
- Create: `app/analyze/opengraph-image.tsx`
- Modify: `app/analyze/page.tsx:8-25`

**Interfaces:**
- Consumes: nothing (text/shape only, no image asset).
- Produces: a static-generated `image/png` at `GET /analyze/opengraph-image` (1200×630), auto-wired into `/analyze`'s metadata.

- [ ] **Step 1: Create the analyze OG image generator**

Create `app/analyze/opengraph-image.tsx`:

```tsx
import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = "Analyseur d'arnaques gratuit — Anti-Pépins";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image(): Promise<ImageResponse> {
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
        <div style={{ display: 'flex', marginTop: 16, fontSize: 28, color: '#475569' }}>
          Anti-Pépins — IA + 200 règles, résultat en 5 secondes
        </div>
      </div>
    ),
    { ...size }
  );
}
```

- [ ] **Step 2: Remove the now-redundant explicit images from `/analyze` metadata**

Edit `app/analyze/page.tsx` — in the `openGraph` block, delete the `images` array (currently lines 13-18):

```typescript
    images: [{
      url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
      width: 250,
      height: 250,
      alt: 'Analyseur d\'arnaques - Anti-Pépins',
    }],
```

so `openGraph` ends with `url: 'https://anti-pepins.biscuits-ia.com/analyze',` (no trailing `images` key), and in the `twitter` block, delete the `images` line (currently line 24):

```typescript
    images: ['https://anti-pepins.biscuits-ia.com/logo.webp'],
```

so `twitter` ends with `description` (no trailing `images` key).

- [ ] **Step 3: Verify with a production build**

Run: `npm run build`
Expected: build succeeds; route summary includes `/analyze/opengraph-image`.

- [ ] **Step 4: Commit**

```bash
git add app/analyze/opengraph-image.tsx app/analyze/page.tsx
git commit -m "feat(seo): generate real Open Graph image for /analyze"
```

---

