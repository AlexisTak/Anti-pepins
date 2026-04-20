import type { Metadata } from "next";
import AnalyzeClient from "./AnalyzeClient";

export const metadata: Metadata = {
  title: "Analyseur d'Escroqueries Gratuit | Détecteur de Messages Suspects - Anti-Pépins",
  description: "Analysez gratuitement les URL, emails, numéros de téléphone et messages suspects pour détecter les Escroqueries grâce à notre outil intelligent combinant IA et règles expertes.",
  keywords: ['analyseur Escroquerie', 'détecteur Escroquerie', 'vérification message suspect', 'analyse email Escroquerie', 'vérification URL', 'analyse numéro téléphone', 'outil anti-Escroquerie', 'détection escroquerie'],
  openGraph: {
    title: "Analyseur d'Escroqueries Gratuit — Anti-Pépins",
    description: "Outil gratuit d'analyse anti-Escroquerie : détectez les URL, emails, numéros de téléphone et messages suspects grâce à notre technologie IA.",
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/analyze',
    images: [{
      url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
      width: 250,
      height: 250,
      alt: 'Analyseur d\'Escroqueries - Anti-Pépins',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Analyseur d'Escroqueries Gratuit — Anti-Pépins",
    description: "Détectez les messages suspects grâce à notre outil gratuit d'analyse anti-Escroquerie utilisant l'IA.",
    images: ['https://anti-pepins.biscuits-ia.com/logo.webp'],
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com/analyze',
    languages: {
      'fr-FR': 'https://anti-pepins.biscuits-ia.com/analyze',
      'fr': 'https://anti-pepins.biscuits-ia.com/analyze',
    },
  },
};

export default function AnalyzePage() {
  return <AnalyzeClient />;
}
