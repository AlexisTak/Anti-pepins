import type { Metadata } from "next";
import FAQClient from "./FAQClient";

export const metadata: Metadata = {
  title: 'FAQ Anti-Arnaques | Questions Fréquentes sur les Escroqueries - Anti-Pépins',
  description: 'Trouvez des réponses à vos questions sur les arnaques, les escroqueries en ligne et notre collectif. Apprenez à vous protéger et à reconnaître les signes d\'arnaque.',
  keywords: ['faq arnaque', 'questions arnaque', 'réponses escroquerie', 'conseils anti-arnaque', 'protection arnaque', 'arnaque en ligne', 'arnaque internet'],
  openGraph: {
    title: 'FAQ Anti-Arnaques — Anti-Pépins',
    description: 'Trouvez des réponses à vos questions sur les arnaques et les escroqueries en ligne.',
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/faq',
    images: [{
      url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
      width: 250,
      height: 250,
      alt: 'FAQ Anti-Arnaques - Anti-Pépins',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FAQ Anti-Arnaques — Anti-Pépins',
    description: 'Trouvez des réponses à vos questions sur les arnaques et les escroqueries en ligne.',
    images: ['https://anti-pepins.biscuits-ia.com/logo.webp'],
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com/faq',
  },
};

export default function FAQPage() {
  return <FAQClient />;
}