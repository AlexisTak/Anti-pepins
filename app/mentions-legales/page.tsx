import type { Metadata } from 'next';
import { MainLayout, SectionHeader } from '@/components/layout';

export const metadata: Metadata = {
  title: 'Mentions légales',
  description: "Éditeur, hébergeur, directeur de publication et cadre légal du site Anti-Pépins, ainsi que la procédure de signalement d'un contenu illicite (LCEN).",
  alternates: { canonical: '/mentions-legales' },
};

export default function MentionsLegalesPage() {
  return (
    <MainLayout>
      <section className="bg-slate-50 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            as="h1"
            title="Mentions légales"
            subtitle="Informations légales relatives au site Anti-Pépins"
          />
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Éditeur du site</h2>
            <p className="text-slate-700">
              Le site <strong>Anti Pepins</strong> est édité par l&apos;association{' '}
              <a href="https://biscuits-ia.com" className="text-emerald-600 hover:underline">
                Biscuits IA
              </a>. Association loi 1901 à but non lucratif.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Siège social</h2>
            <p className="text-slate-700">
              <a href="https://biscuits-ia.com/legal/mentions-legales" className="text-emerald-600 hover:underline">
                Association Biscuits IA
              </a>
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Contact</h2>
            <p className="text-slate-700">
              Pour toute question relative au site, vous pouvez nous contacter à l&apos;adresse suivante :{' '}
              <strong>contact@biscuits-ia.com</strong>
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Directeur de la publication</h2>
            <p className="text-slate-700">
              Le directeur de la publication est le président de l&apos;association Biscuits IA.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Hébergement et fournisseurs de services</h2>
            <p className="text-slate-700">
              Le site est hébergé par :<br />
              <strong>Vercel Inc.</strong><br />
              340 S Lemon Ave, Walnut, CA 91789, USA<br />
              <a href="https://vercel.com/" className="text-emerald-600 hover:underline" target="_blank" rel="noopener noreferrer">
                https://vercel.com/
              </a>
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Propriété intellectuelle</h2>
            <p className="text-slate-700">
              L&apos;ensemble des contenus présents sur ce site (textes, images, logos, icônes, code source)
              sont la propriété exclusive de l&apos;association Biscuits IA ou sont utilisés avec l&apos;autorisation
              de leurs propriétaires. Toute reproduction, représentation ou utilisation, même partielle,
              est strictement interdite sans autorisation préalable.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Limitation de responsabilité</h2>
            <p className="text-slate-700">
              Anti Pepins s&apos;efforce de fournir des informations fiables et à jour. Toutefois,
              l&apos;association ne saurait être tenue responsable des erreurs ou omissions dans les
              informations diffusées sur le site.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Cadre légal - LCEN et régulation</h2>
            <p className="text-slate-700">Anti-Pépins ne publie pas de signalements d’utilisateurs. La page Signalement oriente vers les services compétents.</p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Signalement de contenu illicite</h2>
            <p className="text-slate-700">
              Si vous identifiez du contenu manifestement illicite sur la plateforme
              (contenu terroriste, exploitation d&apos;enfants, incitation à la haine, etc.), 
              vous pouvez le signaler directement à :
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-slate-700 mt-3">
              <p><strong>Email de signalement :</strong></p>
              <p>
                <strong>contact@biscuits-ia.com</strong>
                {' '}(objet : &quot;Signalement contenu illicite&quot;)
              </p>
              <p className="text-sm mt-2">
                Vous pouvez également signaler auprès de :<br />
                <strong>ARCOM</strong> (Autorité de Régulation de la Communication Audiovisuelle et Numérique)<br />
                <a href="https://www.arcom.fr" className="text-emerald-600 hover:underline" target="_blank" rel="noopener noreferrer">
                  www.arcom.fr
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
