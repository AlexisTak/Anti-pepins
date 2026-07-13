import type { Metadata } from 'next';
import ContactClient from './ContactClient';

export const metadata: Metadata = {
  title: 'Contactez-nous - Anti Pepins',
  description: "Une question, une suggestion, ou besoin d'aide ? Notre collectif est là pour vous accompagner.",
  keywords: ['contact anti Escroquerie', 'signaler Escroquerie', 'aide Escroquerie', 'support anti Escroquerie', 'collectif anti Escroquerie'],
  alternates: { canonical: '/contact' },
  openGraph: {
    title: 'Contactez-nous - Anti Pepins',
    description: "Une question, une suggestion, ou besoin d'aide ? Notre collectif est là pour vous accompagner.",
    url: 'https://anti-pepins.biscuits-ia.com/contact',
    type: 'website',
    images: [
      {
        url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
        width: 512,
        height: 512,
        alt: 'Contact Anti Pepins',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'Contactez-nous - Anti Pepins',
    description: "Une question, une suggestion, ou besoin d'aide ? Notre collectif est là pour vous accompagner.",
    images: ['https://anti-pepins.biscuits-ia.com/logo.webp'],
  },
};

export default function ContactPage() {
  return <ContactClient />;
}
