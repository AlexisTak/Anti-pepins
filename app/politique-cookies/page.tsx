import type { Metadata } from "next";
import PolitiqueCookiesClient from "./PolitiqueCookiesClient";

export const metadata: Metadata = {
  title: "Politique de cookies",
  description: "Quels cookies Anti-Pépins dépose, pourquoi, combien de temps ils sont conservés et comment modifier vos préférences à tout moment. Aucun cookie publicitaire.",
  alternates: { canonical: "/politique-cookies" },
};

export default function PolitiqueCookiesPage() {
  return <PolitiqueCookiesClient />;
}
