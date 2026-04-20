import type { Metadata } from "next";
import FAQClient from "./FAQClient";
import Script from "next/script";

export const metadata: Metadata = {
  title: 'FAQ Anti-Escroqueries | Questions Fréquentes sur les Escroqueries - Anti-Pépins',
  description: 'Trouvez des réponses à vos questions sur les Escroqueries, les escroqueries en ligne et notre collectif. Apprenez à vous protéger et à reconnaître les signes d\'Escroquerie.',
  keywords: ['faq Escroquerie', 'questions Escroquerie', 'réponses escroquerie', 'conseils anti-Escroquerie', 'protection Escroquerie', 'Escroquerie en ligne', 'Escroquerie internet'],
  openGraph: {
    title: 'FAQ Anti-Escroqueries — Anti-Pépins',
    description: 'Trouvez des réponses à vos questions sur les Escroqueries et les escroqueries en ligne.',
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/faq',
    images: [{
      url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
      width: 250,
      height: 250,
      alt: 'FAQ Anti-Escroqueries - Anti-Pépins',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FAQ Anti-Escroqueries — Anti-Pépins',
    description: 'Trouvez des réponses à vos questions sur les Escroqueries et les escroqueries en ligne.',
    images: ['https://anti-pepins.biscuits-ia.com/logo.webp'],
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com/faq',
    languages: {
      'fr-FR': 'https://anti-pepins.biscuits-ia.com/faq',
      'fr': 'https://anti-pepins.biscuits-ia.com/faq',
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
        "name": "Comment signaler une Escroquerie ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Rendez-vous sur la page Signalement et remplissez le formulaire avec un titre descriptif, une description détaillée et des preuves (captures d'écran, emails, etc.). Votre signalement sera traité sous 48h par notre équipe de modération."
        }
      },
      {
        "@type": "Question",
        "name": "Mes données sont-elles sécurisées ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Oui, nous respectons le RGPD et chiffrons toutes les données sensibles. Consultez notre politique de confidentialité pour plus d'informations."
        }
      },
      {
        "@type": "Question",
        "name": "Comment devenir modérateur ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Envoyez un email à contact@biscuits-ia.com avec votre expérience en modération, votre motivation et votre disponibilité. Une formation vous sera proposée avant de commencer."
        }
      },
      {
        "@type": "Question",
        "name": "Comment signaler un problème sur la plateforme ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Utilisez le bouton en bas de page ou envoyez un email à contact@biscuits-ia.com."
        }
      },
      {
        "@type": "Question",
        "name": "Un signalement peut-il servir en justice ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Les signalements publiés sur Anti-Pépins sont des informations publiques destinées à informer. Ils ne constituent pas des preuves juridiques. Pour une procédure judiciaire, il faut obtenir des preuves officielles (plainte, constats d'huissier, etc.)."
        }
      },
      {
        "@type": "Question",
        "name": "Qui est responsable des signalements ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "L'association Biscuits IA est responsable de la plateforme. Les signalements sont publiés sous la responsabilité de leurs auteurs, après modération."
        }
      },
      {
        "@type": "Question",
        "name": "Comment signaler un contenu illégal ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Contactez-nous immédiatement à contact@biscuits-ia.com. Nous retirerons le contenu dans les 24h et le signalerons aux autorités compétentes si nécessaire."
        }
      }
    ]
  };

  return (
    <>
      {/* FAQ Schema.org structured data */}
      <Script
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
