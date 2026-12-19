import { SITE_URL } from '@/lib/seo/site-url';
import type { Metadata } from "next";
import FAQClient from "./FAQClient";

export const metadata: Metadata = {
  title: 'FAQ : vos questions sur les arnaques',
  description: "Comment reconnaître un phishing ? Que faire après un paiement ? Vos données sont-elles conservées ? Toutes les réponses sur les arnaques et sur Anti-Pépins.",
  keywords: ['faq arnaque', 'questions arnaque', 'réponses escroquerie', 'conseils anti-arnaque', 'protection arnaque', 'arnaque en ligne', 'arnaque internet'],
  openGraph: {
    title: 'FAQ : vos questions sur les arnaques — Anti-Pépins',
    description: 'Trouvez des réponses à vos questions sur les arnaques et les escroqueries en ligne.',
    type: 'website',
    url: `${SITE_URL}/faq`,
    images: [{
      url: `${SITE_URL}/logo.webp`,
      width: 250,
      height: 250,
      alt: 'FAQ Anti-arnaques - Anti-Pépins',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FAQ : vos questions sur les arnaques — Anti-Pépins',
    description: 'Trouvez des réponses à vos questions sur les arnaques et les escroqueries en ligne.',
    images: [`${SITE_URL}/logo.webp`],
  },
  alternates: {
    canonical: `${SITE_URL}/faq`,
    languages: {
      'fr-FR': `${SITE_URL}/faq`,
      'fr': `${SITE_URL}/faq`,
    },
  },
};

export default function FAQPage() {
  // Generate FAQ Schema.org structured data
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "Comment signaler une arnaque ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "La page Signalement indique le service compétent. Anti-Pépins ne reçoit pas de signalement."
        }
      },
      {
        "@type": "Question",
        "name": "Mes données sont-elles sécurisées ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Le site ne conserve pas d’historique des analyses ni les réponses aux quiz dans une base de données. Consultez la politique de confidentialité."
        }
      },
      {
        "@type": "Question",
        "name": "Comment contribuer au projet ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Retrouvez le code public et les modalités de contribution sur la page À propos."
        }
      },
      {
        "@type": "Question",
        "name": "Un signalement peut-il servir en justice ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Anti-Pépins ne reçoit pas de signalements et ne dépose pas plainte à votre place."
        }
      },
      {
        "@type": "Question",
        "name": "Qui est responsable des signalements ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Le service externe qui reçoit votre signalement vous indique comment il le traite."
        }
      },
      {
        "@type": "Question",
        "name": "Où sont décrites les démarches pour signaler un contenu illégal ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Les mentions légales indiquent les démarches et les informations nécessaires."
        }
      }
    ]
  };

  return (
    <>
      {/* FAQ Schema.org structured data */}
      <script
        id="faq-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqSchema)
        }}
      />
      <FAQClient />
    </>
  );
}
