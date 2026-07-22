### Task 5: `/deja-clique` — OG image, HowTo schema, full metadata

**Files:**
- Create: `app/deja-clique/opengraph-image.tsx`
- Create: `app/deja-clique/howto-schema.ts`
- Test: `app/deja-clique/howto-schema.test.ts`
- Modify: `app/deja-clique/page.tsx:23-27` (metadata), and page body (wire in the JSON-LD script)

**Interfaces:**
- Consumes: `EmergencyStep` shape already defined in `app/deja-clique/page.tsx` (`{ num, title, body, icon, cta, timing, critical }`) — `buildHowToSchema` only needs `title` and `body` from each step, passed as `{ title: string; body: string }[]` to keep the schema module decoupled from the `LucideIcon` type.
- Produces: `buildHowToSchema(steps: { title: string; body: string }[]): Record<string, unknown>` (named export from `app/deja-clique/howto-schema.ts`), returning a schema.org `HowTo` object. Also a static-generated `image/png` at `GET /deja-clique/opengraph-image`.

- [ ] **Step 1: Write the failing test for the HowTo schema builder**

Create `app/deja-clique/howto-schema.test.ts`:

```typescript
import { buildHowToSchema } from './howto-schema';

describe('buildHowToSchema', () => {
  it('builds a schema.org HowTo with one HowToStep per input step, in order', () => {
    const steps = [
      { title: 'Coupez Internet', body: 'Déconnectez-vous du Wi-Fi.' },
      { title: 'Changez vos mots de passe', body: 'Boîte mail en priorité.' },
    ];

    const schema = buildHowToSchema(steps);

    expect(schema['@context']).toBe('https://schema.org');
    expect(schema['@type']).toBe('HowTo');
    expect(Array.isArray(schema.step)).toBe(true);
    expect((schema.step as unknown[]).length).toBe(2);
    expect(schema.step).toEqual([
      { '@type': 'HowToStep', position: 1, name: 'Coupez Internet', text: 'Déconnectez-vous du Wi-Fi.' },
      { '@type': 'HowToStep', position: 2, name: 'Changez vos mots de passe', text: 'Boîte mail en priorité.' },
    ]);
  });

  it('returns an empty step array for no input steps', () => {
    const schema = buildHowToSchema([]);
    expect(schema.step).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest app/deja-clique/howto-schema.test.ts`
Expected: FAIL — `Cannot find module './howto-schema'`.

- [ ] **Step 3: Implement the schema builder**

Create `app/deja-clique/howto-schema.ts`:

```typescript
interface HowToStepInput {
  title: string;
  body: string;
}

export function buildHowToSchema(steps: HowToStepInput[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: "J'ai déjà cliqué — que faire ? Les 6 étapes immédiates",
    description:
      "Les gestes à faire dans l'ordre après avoir cliqué sur un lien suspect : limiter les dégâts, prévenir votre banque et porter plainte.",
    step: steps.map((s, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: s.title,
      text: s.body,
    })),
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest app/deja-clique/howto-schema.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Wire the schema into the page and add full metadata**

Edit `app/deja-clique/page.tsx`:

Add imports at the top (after the existing `import type { ActionStep } from '@/components/ds';`):

```typescript
import Script from 'next/script';
import { buildHowToSchema } from './howto-schema';
```

Replace the existing `metadata` export (lines 23-27) with:

```typescript
export const metadata: Metadata = {
  title: 'J\'ai déjà cliqué — que faire ? Les 6 étapes immédiates',
  description:
    "Vous avez cliqué sur un lien suspect ? Voici les 6 gestes à faire dans l'ordre pour limiter les dégâts, prévenir votre banque et porter plainte.",
  openGraph: {
    title: "J'ai déjà cliqué — que faire ? — Anti-Pépins",
    description:
      "Voici les 6 gestes à faire dans l'ordre pour limiter les dégâts, prévenir votre banque et porter plainte.",
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/deja-clique',
  },
  twitter: {
    card: 'summary_large_image',
    title: "J'ai déjà cliqué — que faire ? — Anti-Pépins",
    description:
      "Voici les 6 gestes à faire dans l'ordre pour limiter les dégâts, prévenir votre banque et porter plainte.",
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com/deja-clique',
    languages: {
      'fr-FR': 'https://anti-pepins.biscuits-ia.com/deja-clique',
      fr: 'https://anti-pepins.biscuits-ia.com/deja-clique',
    },
  },
};
```

Inside `DejaCliquePage`, right after the `actionSteps` declaration (after the closing `}));` of the `STEPS.map` call, add:

```typescript
  const howToSchema = buildHowToSchema(STEPS.map((s) => ({ title: s.title, body: s.body })));
```

Then, as the first child inside the returned `<MainLayout>` (right after `<MainLayout>` opens, before the `{/* Hero — bandeau d'urgence sobre */}` comment), add:

```tsx
      <Script
        id="howto-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />
```

- [ ] **Step 6: Create the deja-clique OG image generator**

Create `app/deja-clique/opengraph-image.tsx`:

```tsx
import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = 'Vous avez cliqué ? Voici les 6 étapes — Anti-Pépins';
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
        <div style={{ display: 'flex', marginTop: 40, fontSize: 28, color: '#475569' }}>
          Anti-Pépins — Guide gratuit, sans inscription
        </div>
      </div>
    ),
    { ...size }
  );
}
```

- [ ] **Step 7: Verify with a production build**

Run: `npm run build`
Expected: build succeeds; route summary includes `/deja-clique/opengraph-image`.

- [ ] **Step 8: Run the full test suite**

Run: `npm test`
Expected: PASS — all suites including the new `app/deja-clique/howto-schema.test.ts` pass, no regressions in `lib/analyzer` tests.

- [ ] **Step 9: Commit**

```bash
git add app/deja-clique/opengraph-image.tsx app/deja-clique/howto-schema.ts app/deja-clique/howto-schema.test.ts app/deja-clique/page.tsx
git commit -m "feat(seo): HowTo schema, full OG/Twitter metadata and OG image for /deja-clique"
```

---

