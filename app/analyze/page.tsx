import type { Metadata } from "next";
import AnalyzeClient from "./AnalyzeClient";

export const metadata: Metadata = {
  title: "Analyseur d'arnaques Gratuit | Détecteur de Messages Suspects - Anti-Pépins",
  description: "Analysez gratuitement les URL, emails, numéros de téléphone et messages suspects pour détecter les arnaques grâce à notre outil intelligent combinant IA et règles expertes.",
  keywords: ['analyseur arnaque', 'détecteur arnaque', 'vérification message suspect', 'analyse email arnaque', 'vérification URL', 'analyse numéro téléphone', 'outil anti-arnaque', 'détection escroquerie'],
  openGraph: {
    title: "Analyseur d'arnaques Gratuit — Anti-Pépins",
    description: "Outil gratuit d'analyse anti-arnaque : détectez les URL, emails, numéros de téléphone et messages suspects grâce à notre technologie IA.",
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/analyze',
    images: [{
      url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
      width: 250,
      height: 250,
      alt: 'Analyseur d\'arnaques - Anti-Pépins',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Analyseur d'arnaques Gratuit — Anti-Pépins",
    description: "Détectez les messages suspects grâce à notre outil gratuit d'analyse anti-arnaque utilisant l'IA.",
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
