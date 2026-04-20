import type { Metadata } from 'next';
import { MainLayout, SectionHeader } from '@/components/layout';

export const metadata: Metadata = {
  title: 'Mentions légales - Anti Pepins',
  description: "Mentions légales du site Anti Pepins, une initiative de l'association Biscuits IA.",
};

export default function MentionsLegalesPage() {
  return (
    <MainLayout>
      <section className="bg-slate-50 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Mentions légales"
            subtitle="Informations légales relatives au site Anti Pepins"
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
              <a href="mailto:contact@biscuits-ia.com" className="text-emerald-600 hover:underline">
                contact@biscuits-ia.com
              </a>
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
            <p className="text-slate-700 mt-3">
              La base de données est hébergée par :<br />
              <strong>Supabase</strong> (basé aux États-Unis, conforme RGPD et LCEN)<br />
              <a href="https://supabase.com" className="text-emerald-600 hover:underline" target="_blank" rel="noopener noreferrer">
                https://supabase.com
              </a>
            </p>
            <p className="text-slate-700 mt-3">
              Le contenu du blog est géré par :<br />
              <strong>Sanity</strong> (CMS, basé aux États-Unis, conforme RGPD)<br />
              <a href="https://www.sanity.io" className="text-emerald-600 hover:underline" target="_blank" rel="noopener noreferrer">
                https://www.sanity.io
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
              informations diffusées sur le site. Les signalements effectués par les utilisateurs
              sont publiés à titre informatif et ne constituent pas une preuve juridique.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Cadre légal - LCEN et régulation</h2>
            <p className="text-slate-700">
              En vertu de la <strong>Loi pour la Confiance dans l&apos;Économie Numérique (LCEN)</strong> du 21 juin 2004,
              l&apos;association Biscuits IA, en tant que{' '}
              <strong>prestataire hébergeant du contenu généré par les utilisateurs</strong>,
              s&apos;engage à :
            </p>
            <ul className="list-disc pl-6 text-slate-700 space-y-2 mt-2">
              <li>Respecter le secret des correspondances et les données confidentielles.</li>
              <li>Conserver les données de trafic pendant 12 mois pour la prévention des abus (obligation légale).</li>
              <li>Faciliter la lutte contre la fraude et la prévention des Escroqueries.</li>
              <li>Mettre en place une procédure rapide de suppression de contenus manifestement illicites.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Signalement de contenu illicite</h2>
            <p className="text-slate-700">
              Conformément à l&apos;article 6-I-7 de la LCEN et à la{' '}
              <a href="https://www.arcom.fr" className="text-emerald-600 hover:underline" target="_blank" rel="noopener noreferrer">
                directive 2010/13/UE (lignes directrices sur l&apos;audiovisuel)
              </a>,
              si vous identifiez du contenu manifestement illicite sur la plateforme
              (contenu terroriste, exploitation d&apos;enfants, incitation à la haine, etc.), 
              vous pouvez le signaler directement à :
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-slate-700 mt-3">
              <p><strong>Email de signalement :</strong></p>
              <p>
                <a href="mailto:contact@biscuits-ia.com" className="text-emerald-600 hover:underline">
                  contact@biscuits-ia.com
                </a>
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
            <p className="text-slate-700 mt-3">
              Tout signalement sera traité dans les meilleurs délais par notre équipe de modération.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Équipe de modération et bénévoles</h2>
            <p className="text-slate-700">
              Anti Pepins fonctionne grâce à une équipe de bénévoles modérateurs qui examinent
              et valident les signalements avant publication. Ces bénévoles sont soumis à une
              obligation de confidentialité stricte et ne peuvent utiliser les données que dans
              le cadre de leurs responsabilités de modération.
            </p>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
