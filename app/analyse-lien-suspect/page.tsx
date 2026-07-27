// app/analyse-lien-suspect/page.tsx
// Page pilier du cocon sémantique. Contenu et JSON-LD : lib/seo/cocon/.

import type { Metadata } from 'next';
import { CoconPageView } from '@/components/cocon/CoconPageView';
import { buildCoconMetadata, requireCoconPage } from '@/lib/seo/cocon';

const PAGE = requireCoconPage('analyse-lien-suspect');

export const metadata: Metadata = buildCoconMetadata(PAGE);

export default function AnalyseLienSuspectPage(): React.JSX.Element {
  return <CoconPageView page={PAGE} />;
}
