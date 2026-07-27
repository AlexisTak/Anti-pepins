import type { Metadata } from 'next';
import { MainLayout, SectionHeader } from '@/components/layout';

export const metadata: Metadata = {
  // Pas d'entités HTML ici : `metadata` n'est pas du JSX, `&apos;` s'afficherait
  // littéralement dans la balise <title>.
  title: "Conditions générales d'utilisation",
  description: "Les conditions d'utilisation du site Anti-Pépins : service proposé, règles de signalement et de modération, responsabilités, propriété intellectuelle.",
  alternates: { canonical: '/cgu' },
};

export default function CGUPage() {
  return (
    <MainLayout>
      <section className="bg-slate-50 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            as="h1"
            title="Conditions Générales d&apos;Utilisation"
            subtitle="Les présentes conditions régissent l&apos;utilisation du site Anti-Pépins"
          />
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">1. Objet</h2>
            <p className="text-slate-700">
              Les présentes conditions générales d&apos;utilisation (ci-après &laquo; CGU &raquo;) ont pour objet de définir les modalités et conditions d&apos;utilisation du site Anti Pepins (ci-après &laquo; le Site &raquo;), ainsi que les droits et obligations des utilisateurs.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">2. Acceptation des conditions</h2>
            <p className="text-slate-700">
              L&apos;accès et l&apos;utilisation du Site impliquent l&apos;acceptation pleine et entière des présentes CGU. Si vous n&apos;acceptez pas ces conditions, vous devez vous abstenir d&apos;utiliser le Site.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">3. Description du service</h2>
            <p className="text-slate-700">
              Anti Pepins est une plateforme communautaire permettant aux utilisateurs de :
            </p>
            <ul className="list-disc pl-6 text-slate-700 space-y-2 mt-2">
              <li>Signaler des arnaques et tentatives de fraude</li>
              <li>Analyser des messages suspects (URLs, emails, téléphones, messages)</li>
              <li>Consulter une base de données d&apos;arnaques répertoriées</li>
              <li>Accéder à des ressources éducatives sur la sécurité en ligne</li>
              <li>Être orienté vers les associations et services spécialisés d&apos;aide aux victimes</li>
              <li>Partager des témoignages d&apos;expérience (après modération)</li>
              <li>S&apos;inscrire à la newsletter pour recevoir des mises à jour</li>
            </ul>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">4. Création de compte</h2>
            <p className="text-slate-700">
              Certaines fonctionnalités du Site peuvent nécessiter la création d&apos;un compte utilisateur. L&apos;utilisateur s&apos;engage à fournir des informations exactes et à les maintenir à jour. Il est responsable de la confidentialité de ses identifiants de connexion.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">5. Contenu des utilisateurs et signalements</h2>
            <p className="text-slate-700">
              Les utilisateurs sont responsables du contenu qu&apos;ils publient sur le Site. Ils s&apos;engagent à :
            </p>
            <ul className="list-disc pl-6 text-slate-700 space-y-2 mt-2">
              <li>Ne pas publier de contenu illicite, diffamatoire ou injurieux</li>
              <li>Ne pas publier de données personnelles de tiers sans leur consentement</li>
              <li>Respecter les droits de propriété intellectuelle</li>
              <li>Fournir des informations véridiques lors des signalements</li>
              <li>Ne pas utiliser la plateforme pour du harcèlement ou de la diffamation</li>
              <li>Reporter les abus de manière bonne foi et éthique</li>
            </ul>
            <p className="text-slate-700 mt-2">
              <strong>Limitation :</strong> Les signalements sont des rapports communautaires à titre informatif
              et ne constituent pas un preuve juridique. Anti Pepins n&apos;est pas responsable de l&apos;exactitude
              ou de la validité des signalements fournis par les utilisateurs.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">5b. Témoignages</h2>
            <p className="text-slate-700">
              Les utilisateurs peuvent soumettre des témoignages d&apos;expérience. Ces témoignages sont :
            </p>
            <ul className="list-disc pl-6 text-slate-700 space-y-2 mt-2">
              <li>Soumis à une modération pour vérifier le respect des présentes CGU</li>
              <li>Possiblement édités ou pseudonymisés avant publication</li>
              <li>Publiés à titre informatif et ne constituent pas un avis professionnel</li>
            </ul>
            <p className="text-slate-700 mt-2">
              L&apos;équipe de modération se réserve le droit de rejeter ou de supprimer un témoignage
              sans notification préalable s&apos;il viole les présentes CGU.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">5c. Orientation vers les services d&apos;aide aux victimes</h2>
            <p className="text-slate-700">
              La plateforme <strong>ne traite pas les dossiers individuels</strong> et ne fournit aucun accompagnement
              personnalisé. Elle oriente les utilisateurs vers les associations et services publics compétents
              (Info Escroqueries, France Victimes, Cybermalveillance.gouv.fr, plateformes de signalement officielles).
            </p>
            <p className="text-slate-700 mt-2">
              Ces organismes sont <strong>indépendants d&apos;Anti-Pépins</strong>. Nous n&apos;exerçons aucun contrôle sur
              leurs services et ne saurions être tenus responsables de leur disponibilité, de leurs délais de réponse
              ou du contenu de leurs conseils.
            </p>
            <p className="text-slate-700 mt-2">
              <strong>Limitations :</strong> les informations diffusées par la plateforme sont fournies à titre
              informatif et ne remplacent ni un conseil juridique professionnel, ni un dépôt de plainte.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">5d. Outil d&apos;analyse IA</h2>
            <p className="text-slate-700">
              L&apos;analyseur textuel (IA optionnelle) fournit des évaluations heuristiques de contenu suspect :
            </p>
            <ul className="list-disc pl-6 text-slate-700 space-y-2 mt-2">
              <li>Les résultats de l&apos;analyse sont à titre informatif uniquement</li>
              <li>L&apos;analyse ne remplace pas un jugement professionnel</li>
              <li>Les textessoumis peuvent être traités par Mistral AI pour l&apos;analyse (voir Politique de Confidentialité)</li>
              <li>Nous recommandons de ne pas soumettre d&apos;informations extrêmement sensibles</li>
            </ul>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">5e. Newsletter</h2>
            <p className="text-slate-700">
              L&apos;inscription à la newsletter d&apos;Anti Pepins est optionnelle et basée sur le consentement :
            </p>
            <ul className="list-disc pl-6 text-slate-700 space-y-2 mt-2">
              <li>Vous recevrez un email de confirmation avant d&apos;être inscrit (double opt-in)</li>
              <li>Vous pouvez vous désinscrire à tout moment via le lien de désinscription dans les emails</li>
              <li>Nous ne partageons votre email avec aucun tiers</li>
              <li>La fréquence des envois sera communiquée avant l&apos;inscription</li>
            </ul>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">6. Modération</h2>
            <p className="text-slate-700">
              L&apos;équipe de modération d&apos;Anti Pepins se réserve le droit de supprimer ou de modifier tout contenu qui ne respecterait pas les présentes CGU, sans préavis. Les signalements approuvés peuvent être rendus publics de manière anonymisée.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">6b. Obligations des administrateurs et modérateurs</h2>
            <p className="text-slate-700">
              Les administrateurs et modérateurs bénévoles d&apos;Anti Pepins s&apos;engagent à :
            </p>
            <ul className="list-disc pl-6 text-slate-700 space-y-2 mt-2">
              <li>Traiter tous les utilisateurs avec respect et équité</li>
              <li>Maintenir la confidentialité des données des utilisateurs</li>
              <li>Appliquer les règles de modération de manière cohérente et impartiale</li>
              <li>Agir en toute bonne foi et dans l&apos;intérêt de la communauté</li>
              <li>Signaler les abus ou contenus illicites aux autorités compétentes si nécessaire</li>
            </ul>
            <p className="text-slate-700 mt-2">
              Les administrateurs et modérateurs ne peuvent utiliser les données des utilisateurs
              que pour les finalités spécifiées dans la Politique de Confidentialité et sont soumis
              à une obligation de confidentialité stricte.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">7. Propriété intellectuelle</h2>
            <p className="text-slate-700">
              Le contenu du Site (textes, images, code source, design) est la propriété de l&apos;association Biscuits IA ou est utilisé avec autorisation.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">8. Responsabilité</h2>
            <p className="text-slate-700">
              Anti Pepins s&apos;efforce de fournir des informations fiables, mais ne saurait être tenu responsable des erreurs ou omissions. Les signalements sont publiés à titre informatif et ne constituent pas une preuve juridique.
            </p>
            <p className="text-slate-700 mt-2">
              <strong>Limitations de responsabilité :</strong>
            </p>
            <ul className="list-disc pl-6 text-slate-700 space-y-2 mt-2">
              <li>Les analyses fournies par la plateforme sont indicatives et ne remplacent pas une expertise professionnelle</li>
              <li>Les informations diffusées ne constituent pas des avis juridiques</li>
              <li>Anti Pepins n&apos;est responsable ni de l&apos;exactitude ni de la complétude des signalements d&apos;utilisateurs</li>
              <li>Les pertes ou dégâts causés par la dépendance aux informations de la plateforme relèvent de la responsabilité de l&apos;utilisateur</li>
              <li>Anti Pepins ne peut pas garantir la disponibilité permanente du service</li>
            </ul>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">9. Données personnelles</h2>
            <p className="text-slate-700">
              Le traitement des données personnelles est effectué conformément à notre politique de confidentialité et au RGPD. Pour plus d&apos;informations, consultez notre page{' '}
              <a href="/rgpd" className="text-emerald-600 hover:underline">
                Politique de confidentialité
              </a>.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">10. Modification des CGU</h2>
            <p className="text-slate-700">
              Anti Pepins se réserve le droit de modifier les présentes CGU à tout moment. Les utilisateurs seront informés des modifications importantes par tout moyen approprié.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">11. Droit applicable</h2>
            <p className="text-slate-700">
              Les présentes CGU sont soumises au droit français. En cas de litige, les tribunaux compétents seront ceux du ressort du siège social de l&apos;association Biscuits IA.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">12. Contact</h2>
            <p className="text-slate-700">
              Pour toute question relative aux CGU, vous pouvez nous contacter à l&apos;adresse :{' '}
              <a href="mailto:contact@biscuits-ia.com" className="text-emerald-600 hover:underline">
                contact@biscuits-ia.com
              </a>
            </p>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
