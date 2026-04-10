import type { Metadata } from 'next';
import ContactClient from './ContactClient';

export const metadata: Metadata = {
  title: 'Contactez-nous - Anti Pepins',
  description: "Une question, une suggestion, ou besoin d'aide ? Notre collectif est là pour vous accompagner.",
  keywords: ['contact anti arnaque', 'signaler arnaque', 'aide arnaque', 'support anti arnaque', 'collectif anti arnaque'],
  openGraph: {
    title: 'Contactez-nous - Anti Pepins',
    description: "Une question, une suggestion, ou besoin d'aide ? Notre collectif est là pour vous accompagner.",
    url: 'https://anti-pepins.fr/contact',
    type: 'website',
    images: [
      {
        url: 'https://anti-pepins.fr/logo.webp',
        width: 1200,
        height: 630,
        alt: 'Contact Anti Pepins',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contactez-nous - Anti Pepins',
    description: "Une question, une suggestion, ou besoin d'aide ? Notre collectif est là pour vous accompagner.",
    images: ['https://anti-pepins.fr/logo.webp'],
  },
};

export default function ContactPage() {
  return <ContactClient />;
}
