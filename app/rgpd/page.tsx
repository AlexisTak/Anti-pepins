import type { Metadata } from 'next';
import { MainLayout, SectionHeader } from '@/components/layout';

export const metadata: Metadata = {
  title:       'Politique de confidentialité (RGPD)',
  description: "Données traitées par Anti-Pépins, critères de conservation et modalités d’exercice de vos droits.",
  alternates: { canonical: '/rgpd' },
};

const CONTACT_EMAIL = 'contact@biscuits-ia.com' as const;
const LAST_UPDATED = '19 décembre 2026';

const EMAIL_RGPD_TEMPLATE = [
  "Objet : Exercice de mon droit [d'accès / de rectification / d'effacement / à la portabilité / d'opposition / de limitation]",
  '',
  'Bonjour,',
  '',
  "Je souhaite exercer mon droit [préciser le droit] concernant mes données personnelles sur la plateforme Anti Pepins.",
  '',
  'Informations utiles pour retrouver ma demande :',
  '- Service concerné : [courriel, analyse ou ancienne donnée]',
  '- Référence ou date approximative : [si vous en disposez]',
  '',
  'Merci de me dire si une information complémentaire est nécessaire. Je ne joins pas de pièce d’identité à ce premier message.',
  '',
  'Cordialement,',
  '[Votre nom]',
  '[Date]',
].join('\n');

function RgpdSection({
  title,
  children,
}: {
  readonly title: string;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-900 mb-4">{title}</h2>
      {children}
    </div>
  );
}

function Ul({ children }: { readonly children: React.ReactNode }): React.JSX.Element {
  return (
    <ul className="list-disc pl-6 text-slate-700 space-y-1">
      {children}
    </ul>
  );
}

function P({ children, className }: { readonly children: React.ReactNode; className?: string }): React.JSX.Element {
  return <p className={`text-slate-700 mb-2 ${className || ''}`.trim()}>{children}</p>;
}

export default function RGPDPage(): React.JSX.Element {
  return (
    <MainLayout>
      <section className="bg-slate-50 py-16" aria-labelledby="rgpd-heading">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="rgpd-heading"
            as="h1"
            title="Politique de Confidentialité"
            subtitle="Comment Anti-Pépins protège vos données conformément au RGPD et à la loi Informatique et Libertés" />
        </div>
      </section>

      <section className="py-16" aria-label="Contenu de la politique de confidentialité">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

          {/* Introduction */}
          <div>
            <P>
              La présente politique de confidentialité décrit comment vos données personnelles
              sont collectées, utilisées et protégées lorsque vous utilisez la plateforme Anti Pepins,
              conformément au{' '}
              <strong>Règlement Général sur la Protection des Données (UE) 2016/679 (RGPD)</strong>
              {' '}et à la{' '}
              <strong>loi n° 78-17 du 6 janvier 1978 relative à l&apos;informatique, aux fichiers et aux libertés</strong>
              {' '}(modifiée).
            </P>
            <P>
              Anti Pepins est une initiative open-source de l&apos;association{' '}
              <a href="https://biscuits-ia.com"
                className="text-emerald-600 hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Biscuits IA
              </a>.
            </P>
          </div>

          {/* 1. Responsable de traitement */}
          <RgpdSection title="1. Responsable du traitement">
            <P>Le responsable du traitement des données est :</P>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-slate-700">
              <p><strong>Association Biscuits IA</strong></p>
              <p>Association loi 1901</p>
              <p>Email : <strong>{CONTACT_EMAIL}</strong></p>
              <p>Site : <a href="https://biscuits-ia.com" className="text-emerald-600 hover:underline" target="_blank" rel="noopener noreferrer">biscuits-ia.com</a></p>
            </div>
            <p className="text-slate-700 mt-2">
              Pour toute question relative à la protection de vos données, vous pouvez contacter
              notre référent protection des données à l&apos;adresse{' '}
              <strong>{CONTACT_EMAIL}</strong>.
            </p>
          </RgpdSection>

          {/* 2. Données collectées */}
          <RgpdSection title="2. Données personnelles collectées">
            <P>Le site traite les éléments soumis pour fournir une analyse, sans créer d’historique dans une base de données. Le site ne propose plus de formulaire de contact ni de signalement interne.</P>
            <Ul>
              <li><strong>Courriel :</strong> si vous nous écrivez depuis votre messagerie, votre adresse et votre message servent à répondre à votre demande.</li>
              <li><strong>Données techniques :</strong> l’adresse IP peut être traitée pour la prévention des abus et par les services d’hébergement ou de sécurité.</li>
            </Ul>
          </RgpdSection>

          {/* 3. Bases légales et finalités */}
          <RgpdSection title="3. Bases légales et finalités du traitement">
            <P>
              Conformément à l&apos;article 6 du RGPD, chaque traitement repose sur une base légale :
            </P>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-slate-700 border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold border-b border-slate-200">Finalité</th>
                    <th className="text-left px-4 py-3 font-semibold border-b border-slate-200">Base légale (Art. 6 RGPD)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-100">
                    <td className="px-4 py-3">Analyse demandée ou réponse à un courriel</td>
                    <td className="px-4 py-3">Fourniture du service demandé ou intérêt légitime selon la demande</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="px-4 py-3">Prévention des abus (rate limiting, IP)</td>
                    <td className="px-4 py-3">Intérêt légitime (sécurité de la plateforme)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3">Mesure d&apos;audience, si vous avez activé cette préférence</td>
                    <td className="px-4 py-3">Choix exprimé dans le bandeau de préférences</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </RgpdSection>

          {/* 4. Destinataires */}
          <RgpdSection title="4. Destinataires des données">
            <P>Vos données sont accessibles aux catégories suivantes :</P>
            <Ul>
              <li><strong>Les prestataires nécessaires au service</strong> : selon les traitements décrits ci-dessous.</li>
            </Ul>
            <P>
              Nous ne vendons, ne louons et ne partageons <strong>aucune donnée personnelle</strong> avec
              des tiers à des fins commerciales ou publicitaires.
            </P>
          </RgpdSection>

          {/* 4b. Outil d’analyse */}
          <RgpdSection title="4b. Données traitées par l’outil d’analyse">
            <P>
              L’outil traite les éléments que vous lui soumettez : adresses, numéros, liens, messages,
              captures d’écran et contexte éventuel. Lorsque le service d’intelligence artificielle est
              disponible et sollicité, le contenu nécessaire à l’analyse peut être transmis à{' '}
              <strong>Ollama Cloud</strong>, y compris une image ou le texte qui en est extrait.
            </P>
            <P>
              Anti-Pépins ne conserve pas le contenu ni le résultat dans un historique ou un cache applicatif. Cela ne signifie ni que les prestataires ne conservent aucune donnée, ni que les données antérieures ont été effacées.
            </P>
            <P>
              Ne joignez pas de coordonnées bancaires, codes d’accès ou autres données personnelles
              inutiles à l’analyse. Vous pouvez les masquer avant l’envoi.
            </P>
            <P className="text-sm text-slate-600">
              Si Ollama Cloud est activé, consultez{' '}
              <a href="https://ollama.com/privacy" className="text-emerald-700 underline">la politique de confidentialité d’Ollama</a>.
            </P>
          </RgpdSection>

          {/* 5. Prestataires et localisation */}
          <RgpdSection title="5. Prestataires techniques et localisation">
            <P>Selon le service utilisé et la configuration du site, les prestataires et services suivants peuvent intervenir :</P>
            <Ul>
              <li><strong>Vercel</strong> : hébergement et distribution du site.</li>
              <li><strong>Ollama Cloud</strong> : analyse du texte ou des images si l’IA est sollicitée.</li>
              <li><strong>Google Safe Browsing, RDAP et services publics de recherche d’entreprises</strong> :
                vérification des liens, domaines ou identifiants concernés, selon le type d’analyse.</li>
            </Ul>
            <P>
              Les régions de traitement et les garanties de transfert dépendent des services
              et de la configuration du déploiement. Pour une demande sur la localisation ou
              les garanties applicables, utilisez le contact indiqué à la section 1.
            </P>
          </RgpdSection>

          {/* 6. Durée de conservation */}
          <RgpdSection title="6. Conservation des données">
            <P>Les analyses et les réponses aux quiz ne sont pas enregistrées par l’application. La conservation des courriels reçus, des données antérieures et des journaux des prestataires relève de circuits distincts.</P>
            <P>
              Pour connaître la durée applicable à vos données ou demander leur effacement,
              utilisez le contact indiqué à la section 1. Une échéance technique ne signifie
              pas que chaque copie est effacée à la même date.
            </P>
          </RgpdSection>

          {/* 7. Droits */}
          <RgpdSection title="7. Vos droits">
            <P>
              Conformément aux articles 15 à 22 du RGPD et aux articles 49 à 56 de la loi
              Informatique et Libertés, vous disposez des droits suivants :
            </P>
            <Ul>
              <li><strong>Droit d&apos;accès</strong> (Art. 15 RGPD) : obtenir la confirmation que des données vous concernant sont traitées et en recevoir une copie.</li>
              <li><strong>Droit de rectification</strong> (Art. 16 RGPD) : corriger des données inexactes ou incomplètes.</li>
              <li><strong>Droit à l&apos;effacement</strong> (Art. 17 RGPD) : demander la suppression de vos données, sous réserve des obligations légales de conservation.</li>
              <li><strong>Droit à la limitation du traitement</strong> (Art. 18 RGPD) : obtenir la limitation du traitement dans certains cas.</li>
              <li><strong>Droit d&apos;opposition</strong> (Art. 21 RGPD) : vous opposer au traitement fondé sur l&apos;intérêt légitime, pour des raisons tenant à votre situation particulière.</li>
              <li><strong>Droit à la portabilité</strong> (Art. 20 RGPD) : recevoir vos données dans un format structuré, couramment utilisé et lisible par machine.</li>
              <li><strong>Droit de retirer votre consentement</strong> à tout moment, sans que cela ne remette en cause la licéité du traitement effectué avant le retrait.</li>
            </Ul>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mt-4">
              <h3 className="font-semibold text-slate-900 mb-2">
                Directives post-mortem (Art. 85 loi Informatique et Libertés)
              </h3>
              <p className="text-slate-700 text-sm">
                Vous pouvez définir des directives relatives à la conservation, à l&apos;effacement
                et à la communication de vos données après votre décès. Ces directives peuvent être
                enregistrées auprès d&apos;un tiers de confiance certifié par la CNIL, ou directement
                auprès de nous à l&apos;adresse{' '}
                <strong>{CONTACT_EMAIL}</strong>.
              </p>
            </div>

            <P>
              Pour exercer vos droits, contactez-nous à{' '}
              <strong>{CONTACT_EMAIL}</strong>.
              Nous répondrons dans un délai maximum d&apos;<strong>un mois</strong> à compter de la
              réception de votre demande (Art. 12.3 RGPD). Ce délai peut être prolongé de deux mois
              en cas de demande complexe, auquel cas vous en serez informé.
            </P>
            <P>
              Ne joignez pas de pièce d&apos;identité à votre première demande. En cas de doute
              raisonnable sur votre identité, seules les informations supplémentaires
              nécessaires à la vérification peuvent être demandées (Art. 12.6 RGPD).
            </P>

            <div className="bg-slate-100 p-4 rounded-lg mt-4">
              <h3 className="font-semibold mb-2 text-slate-900">
                Modèle d&apos;email pour exercer vos droits :
              </h3>
              <pre className="whitespace-pre-wrap text-sm text-slate-700 font-mono">
                {EMAIL_RGPD_TEMPLATE}
              </pre>
            </div>
          </RgpdSection>

          {/* 8. Réclamation CNIL */}
          <RgpdSection title="8. Droit de réclamation auprès de la CNIL">
            <P>
              Si vous estimez que le traitement de vos données ne respecte pas la réglementation
              en vigueur, vous avez le droit d&apos;introduire une réclamation auprès de la{' '}
              <strong>Commission Nationale de l&apos;Informatique et des Libertés (CNIL)</strong> :
            </P>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-slate-700">
              <p><strong>CNIL</strong></p>
              <p>3 Place de Fontenoy, TSA 80715</p>
              <p>75334 Paris Cedex 07</p>
              <p>Téléphone : 01 53 73 22 22</p>
              <p>
                Site :{' '}
                <a
                  href="https://www.cnil.fr"
                  className="text-emerald-600 hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  www.cnil.fr
                </a>
              </p>
              <p>
                Plainte en ligne :{' '}
                <a
                  href="https://www.cnil.fr/fr/plaintes"
                  className="text-emerald-600 hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  www.cnil.fr/fr/plaintes
                </a>
              </p>
            </div>
            <p className="text-slate-600 text-sm mt-2">
              Nous vous encourageons toutefois à nous contacter en premier lieu afin de résoudre
              votre demande à l&apos;amiable.
            </p>
          </RgpdSection>

          {/* 9. Sécurité */}
          <RgpdSection title="9. Sécurité des données">
            <P>
              L’accès aux fonctions d’administration est restreint. Des contrôles limitent
              l’usage automatisé de certains formulaires et des opérations d’administration
              sont journalisées. N’utilisez pas les formulaires pour transmettre des mots de
              passe, codes d’accès ou documents d’identité qui ne sont pas nécessaires.
            </P>
            <P>
              Une violation de données personnelles est documentée. Si elle est susceptible
              de présenter un risque pour les personnes, elle est notifiée à l’autorité compétente,
              si possible dans les 72 heures suivant la prise de connaissance de la violation. En cas de risque élevé,
              les personnes concernées sont en principe informées sans délai injustifié
              (articles 33 et 34 du RGPD).
            </P>
          </RgpdSection>

          {/* 10. Cookies */}
          <RgpdSection title="10. Cookies">
            <P>
              Conformément à l&apos;article 82 de la loi Informatique et Libertés et aux
              recommandations de la CNIL, nous vous informons de l&apos;utilisation des cookies suivants :
            </P>

            <h3 className="font-semibold text-slate-900 mt-4 mb-2">Cookies strictement nécessaires (exemptés de consentement)</h3>
            <P>
              Ces cookies sont indispensables au fonctionnement du site et ne peuvent pas être désactivés :
            </P>
            <Ul>
              <li><strong>cookie-consent</strong> : mémorise vos préférences dans un cookie, avec une durée configurée à un an.</li>
            </Ul>

            <h3 className="font-semibold text-slate-900 mt-4 mb-2">Mesure d&apos;audience et de performance</h3>
            <P>
              Si vous activez la catégorie « Analytiques », le site charge
              <strong> Vercel Analytics et Speed Insights</strong> pour mesurer l’audience
              et les performances. Ces outils ne sont pas chargés si cette catégorie reste
              désactivée. Le réglage marketing du bandeau ne signifie pas qu’un outil
              publicitaire est chargé.
            </P>
            <P>
              Vous pouvez modifier vos préférences à tout moment via le bandeau cookies accessible
              en bas de page. Rechargez la page pour que les outils chargés prennent en compte
              le nouveau choix. Le refus n&apos;empêche pas l&apos;utilisation du site.
            </P>
          </RgpdSection>

          {/* 11. Analyse automatisée */}
          <RgpdSection title="11. Analyse automatisée">
            <P>
              L&apos;outil d&apos;analyse de messages suspects fournit des indications automatisées
              à titre informatif. Le résultat peut être incomplet ou erroné et ne constitue
              pas un avis juridique. Si un résultat vous concerne et que vous souhaitez le
              contester ou le faire corriger, utilisez le contact indiqué à la section 1.
            </P>
          </RgpdSection>

          {/* 12. Mineurs */}
          <RgpdSection title="12. Protection des mineurs">
            <P>
              La plateforme ne s’adresse pas aux mineurs de moins de 15 ans. Si vous êtes
              parent ou responsable légal et pensez que des données concernant un enfant ont
              été soumises, contactez-nous via le canal indiqué à la section 1. Ne communiquez
              pas de document d’identité ou d’autre donnée sensible dans votre premier message.
            </P>
          </RgpdSection>

          {/* 13. Modifications */}
          <RgpdSection title="13. Modifications de la politique">
            <P>
              Nous nous réservons le droit de modifier la présente politique à tout moment.
              En cas de modification substantielle, une notification sera affichée sur le site.
              Nous vous invitons à consulter régulièrement cette page.
            </P>
            <P>
              L&apos;utilisation continue de la plateforme après publication des modifications
              vaut prise de connaissance de la politique mise à jour. Les modifications ne
              s&apos;appliquent pas rétroactivement aux données collectées avant leur publication.
            </P>
          </RgpdSection>


        </div>
      </section>

      <p className="text-sm text-slate-500 text-center pb-8">
        Dernière mise à jour : {LAST_UPDATED}
      </p>
    </MainLayout>
  );
}
