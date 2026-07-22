### Task 3: Default Open Graph image + home page cleanup

**Files:**
- Create: `app/opengraph-image.tsx`
- Modify: `app/page.tsx:24-55` (remove stale explicit OG/Twitter images)

**Interfaces:**
- Consumes: `public/logo.webp` (existing asset, read from disk at build time).
- Produces: a static-generated `image/png` served at `GET /opengraph-image` (1200×630), auto-wired by Next into the root route's `openGraph.images`/`twitter.images`, overriding any explicit `images` array on that same route per Next's file-convention precedence.

- [ ] **Step 1: Create the default OG image generator**

Create `app/opengraph-image.tsx`:

```tsx
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const runtime = 'nodejs';
export const alt = "Anti-Pépins — Analysez un message suspect en quelques secondes";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image(): Promise<ImageResponse> {
  const logoData = await readFile(join(process.cwd(), 'public', 'logo.webp'));
  const logoSrc = `data:image/webp;base64,${logoData.toString('base64')}`;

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
```

- [ ] **Step 2: Remove the now-redundant explicit images from the home page**

Edit `app/page.tsx` — in the `openGraph` block, delete the `images` array (lines 35-42):

```typescript
    images: [
      {
        url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
        width: 1200,
        height: 630,
        alt: 'Logo Anti-Pépins',
      },
    ],
```

so `openGraph` ends with `siteName` (no trailing `images` key), and in the `twitter` block, delete the `images` line:

```typescript
    images: ['https://anti-pepins.biscuits-ia.com/logo.webp'],
```

so `twitter` ends with `description` (no trailing `images` key).

- [ ] **Step 3: Verify with a production build**

Run: `npm run build`
Expected: build succeeds; output includes a generated route for `/opengraph-image` (look for `○ /opengraph-image` or similar in the route summary). A build failure here means the `ImageResponse` JSX or the `logo.webp` read is broken — fix before continuing.

- [ ] **Step 4: Commit**

```bash
git add app/opengraph-image.tsx app/page.tsx
git commit -m "feat(seo): generate real Open Graph image for the homepage"
```

---

