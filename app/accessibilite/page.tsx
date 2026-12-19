import type { Metadata } from "next";
import { MainLayout } from "@/components/layout";

export const metadata: Metadata = {
  title: "Accessibilité d’Anti-Pépins",
  description: "État de l’évaluation de l’accessibilité d’Anti-Pépins et moyens de signaler un obstacle.",
  alternates: { canonical: "/accessibilite" },
};

const linkClass = "font-medium text-emerald-800 underline underline-offset-2 hover:text-emerald-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

export default function AccessibilitePage(): React.JSX.Element {
  return (
    <MainLayout>
      <article className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="mb-8 text-3xl font-bold text-slate-900">Accessibilité d’Anti-Pépins</h1>

        <section className="mb-10" aria-labelledby="etat-accessibilite">
          <h2 id="etat-accessibilite" className="mb-4 text-xl font-semibold text-slate-800">
            État de l’évaluation
          </h2>
          <p className="leading-relaxed text-slate-700">
            L’association Biscuits IA, éditrice d’Anti-Pépins, souhaite rendre ses contenus et ses services accessibles.
          </p>
          <p className="mt-4 leading-relaxed text-slate-700">
            Aucun résultat d’audit RGAA en cours de validité n’est disponible. Le site ne revendique aucun niveau
            de conformité et ne publie pas de taux de conformité. Les vérifications locales de certains parcours ne
            remplacent pas un audit complet.
          </p>
        </section>

        <section className="mb-10" aria-labelledby="signalement-accessibilite">
          <h2 id="signalement-accessibilite" className="mb-4 text-xl font-semibold text-slate-800">
            Signaler un problème d’accessibilité
          </h2>
          <p className="leading-relaxed text-slate-700">
            Pour demander une autre manière d’accéder à un contenu, utilisez l’adresse de l’éditeur indiquée dans les mentions légales. Précisez la page et décrivez l’obstacle sans transmettre de données personnelles inutiles.
          </p>
        </section>

        <section aria-labelledby="recours-accessibilite">
          <h2 id="recours-accessibilite" className="mb-4 text-xl font-semibold text-slate-800">Voies de recours</h2>
          <p className="leading-relaxed text-slate-700">
            Si notre réponse ne vous permet pas d’accéder au contenu ou si vous n’obtenez pas de réponse,
            vous pouvez <a href="https://formulaire.defenseurdesdroits.fr" className={linkClass}>saisir le Défenseur des droits</a>.
          </p>
        </section>
      </article>
    </MainLayout>
  );
}
