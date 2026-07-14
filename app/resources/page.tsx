'use client';

import { MainLayout } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import { HelpBox } from '@/components/FormComponents';
import Link from 'next/link';

interface GuideCardProps {
  icon: string;
  title: string;
  desc: string;
  href: string;
}

function GuideCard({ icon, title, desc, href }: Readonly<GuideCardProps>): React.JSX.Element {
  return (
    <Link
      href={href}
      className="flex items-start gap-4 p-5 bg-white border-2 border-slate-200 rounded-xl hover:border-primary-400 hover:shadow-md transition-all group"
    >
      <span className="text-3xl shrink-0" aria-hidden="true">{icon}</span>
      <div>
        <p className="font-bold text-slate-900 group-hover:text-primary-600 transition-colors">{title}</p>
        <p className="text-sm text-slate-500 mt-0.5">{desc}</p>
      </div>
    </Link>
  );
}

interface FaqItem {
  q: string;
  a: string;
}

function FaqAccordion({ items }: { readonly items: readonly FaqItem[] }): React.JSX.Element {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <details key={item.q} className="p-4 bg-white border-2 border-slate-200 rounded-xl group cursor-pointer">
          <summary className="font-bold text-slate-900 flex items-center gap-2 group-open:text-primary-600 list-none">
            <svg className="w-5 h-5 shrink-0 group-open:rotate-90 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
            {item.q}
          </summary>
          <p className="mt-3 ml-7 text-slate-700 leading-relaxed">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

const GUIDE_CATEGORIES = [
  {
    title: 'Phishing & e-mails frauduleux',
    icon: '📧',
    guides: [
      { icon: '📋', title: '5 signes qu\'un e-mail est frauduleux', desc: 'Repérer les faux e-mails en 2 minutes', href: '/resources' },
      { icon: '🏦', title: 'Faux e-mails de banque', desc: 'Comment votre banque ne vous contacte jamais', href: '/resources' },
    ],
  },
  {
    title: 'Arnaques sentimentales',
    icon: '💔',
    guides: [
      { icon: '💌', title: 'Sites de rencontres : le script type', desc: 'Reconnaître un faux profil romantique', href: '/resources' },
      { icon: '✈️', title: '"Je suis bloqué à l\'étranger"', desc: 'L\'arnaque au billet d\'avion expliquée', href: '/resources' },
    ],
  },
  {
    title: 'Faux sites e-commerce',
    icon: '🛒',
    guides: [
      { icon: '🔍', title: 'Vérifier un site en 2 minutes', desc: 'HTTPS, mentions légales, avis vérifiés', href: '/resources' },
      { icon: '📦', title: 'Colis jamais reçu : que faire ?', desc: 'Démarches et recours disponibles', href: '/resources' },
    ],
  },
  {
    title: 'Arnaques administratives',
    icon: '🏛️',
    guides: [
      { icon: '💰', title: 'Faux remboursements impôts / CAF', desc: 'L\'État ne demande jamais votre RIB par SMS', href: '/resources' },
      { icon: '🚗', title: 'Faux avis de contravention', desc: 'Comment identifier l\'arnaque ANTAI', href: '/resources' },
    ],
  },
] as const;

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    q: 'Mon ordinateur a un virus, que faire ?',
    a: 'Déconnectez-le d\'Internet immédiatement. Ne téléchargez rien, ne cliquez sur aucune popup. Contactez un informaticien professionnel ou Cybermalveillance.gouv.fr.',
  },
  {
    q: 'On me demande de l\'argent en urgence, est-ce normal ?',
    a: 'NON. Les services légitimes (banque, CAF, impôts, police) ne demandent jamais d\'argent par virement urgent ou en carte cadeau. Raccrochez et rappelez le numéro officiel.',
  },
  {
    q: 'J\'ai donné mes coordonnées bancaires, que faire ?',
    a: 'Appelez votre banque immédiatement (numéro au dos de la carte). Demandez l\'opposition sur vos comptes. Déposez plainte à la gendarmerie ou commissariat avec captures d\'écran.',
  },
  {
    q: 'Combien de temps pour être remboursé ?',
    a: 'Les arnaques sont rarement récupérables une fois l\'argent envoyé. Si vous avez payé par carte bancaire, la banque peut parfois faire un chargeback dans les 60 jours. Agissez vite.',
  },
  {
    q: 'Comment empêcher les escrocs de me rappeler ?',
    a: 'Bloquez le numéro (appuyez sur le numéro → Bloquer dans votre téléphone). Signalez le numéro au 33700 (SMS frauduleux). Ne rappellez jamais un numéro inconnu.',
  },
];

export default function ResourcesPage(): React.JSX.Element {
  return (
    <MainLayout>
      {/* Hero */}
      <section className="bg-slate-900 py-14" aria-labelledby="resources-heading">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 id="resources-heading" className="text-4xl font-bold text-white mb-4">
            Ressources & Guides
          </h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">
            Tout ce dont vous avez besoin pour identifier, éviter et signaler les arnaques en ligne.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">

        {/* BLOC 1 — Urgence */}
        <section aria-labelledby="urgence-heading">
          <h2 id="urgence-heading" className="text-2xl font-bold text-red-700 mb-6 flex items-center gap-2">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            J&apos;ai cliqué sur un lien suspect — que faire maintenant ?
          </h2>
          <HelpBox title="Actions immédiates dans les 10 premières minutes" variant="warning">
            <ol className="space-y-3 list-decimal list-inside">
              <li><strong>Ne fermez pas la page</strong> — prenez une capture d&apos;écran de l&apos;URL et du contenu</li>
              <li><strong>Ne remplissez aucun formulaire</strong> ni mot de passe sur ce site</li>
              <li><strong>Changez vos mots de passe</strong> — en commençant par votre e-mail et votre banque</li>
              <li><strong>Appelez votre banque</strong> si vous avez saisi des données bancaires (numéro au dos de la carte)</li>
              <li><strong>Activez le 2FA</strong> sur vos comptes importants</li>
              <li><strong>Signalez</strong> via notre formulaire ou à <a href="https://www.cybermalveillance.gouv.fr" target="_blank" rel="noopener noreferrer" className="underline text-primary-700">cybermalveillance.gouv.fr</a></li>
            </ol>
          </HelpBox>
        </section>

        {/* BLOC 2 — Outils rapides */}
        <section aria-labelledby="outils-heading">
          <h2 id="outils-heading" className="text-2xl font-bold text-slate-900 mb-6">
            Nos outils — accès rapide
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <GuideCard icon="🔍" title="Analyser un message suspect" desc="URL, e-mail, SMS ou numéro de téléphone" href="/analyze" />
            <GuideCard icon="📝" title="Signaler une arnaque" desc="Anonyme, sans inscription, en 3 minutes" href="/report" />
            <GuideCard icon="🤝" title="Trouver de l'aide" desc="Associations et services spécialisés d'aide aux victimes" href="/support" />
            <GuideCard icon="📖" title="Tous nos guides" desc="Guides classés par type d'arnaque" href="/resources" />
          </div>
        </section>

        {/* BLOC 3 — Guides par catégorie */}
        <section aria-labelledby="guides-heading">
          <h2 id="guides-heading" className="text-2xl font-bold text-slate-900 mb-8">
            Identifier une arnaque — guides par type
          </h2>
          <div className="space-y-10">
            {GUIDE_CATEGORIES.map((cat) => (
              <div key={cat.title}>
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <span aria-hidden="true">{cat.icon}</span> {cat.title}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {cat.guides.map((g) => (
                    <GuideCard key={g.title} {...g} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* BLOC 4 — Autorités */}
        <section aria-labelledby="autorites-heading">
          <h2 id="autorites-heading" className="text-2xl font-bold text-slate-900 mb-6">
            Contacter les autorités
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <a
              href="https://www.signal-spam.fr"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 p-5 bg-blue-50 border-2 border-blue-200 rounded-xl hover:border-blue-400 hover:shadow-md transition-all"
            >
              <span className="text-3xl shrink-0" aria-hidden="true">📧</span>
              <div>
                <p className="font-bold text-blue-900">Signal Spam</p>
                <p className="text-sm text-blue-700 mt-0.5">Signaler un spam ou un phishing aux autorités françaises</p>
              </div>
            </a>
            <a
              href="https://www.cybermalveillance.gouv.fr"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 p-5 bg-blue-50 border-2 border-blue-200 rounded-xl hover:border-blue-400 hover:shadow-md transition-all"
            >
              <span className="text-3xl shrink-0" aria-hidden="true">🛡️</span>
              <div>
                <p className="font-bold text-blue-900">Cybermalveillance.gouv.fr</p>
                <p className="text-sm text-blue-700 mt-0.5">Assistance officielle aux victimes de cybercriminalité</p>
              </div>
            </a>
            <div className="flex items-start gap-4 p-5 bg-slate-50 border-2 border-slate-200 rounded-xl">
              <span className="text-3xl shrink-0" aria-hidden="true">📲</span>
              <div>
                <p className="font-bold text-slate-900">SMS frauduleux : tapez 33700</p>
                <p className="text-sm text-slate-600 mt-0.5">Transférez le SMS suspect au 33700 — gratuit, tous opérateurs</p>
              </div>
            </div>
            <div className="flex items-start gap-4 p-5 bg-slate-50 border-2 border-slate-200 rounded-xl">
              <span className="text-3xl shrink-0" aria-hidden="true">📞</span>
              <div>
                <p className="font-bold text-slate-900">Info Escroqueries</p>
                <p className="text-sm text-slate-600 mt-0.5">0 805 805 817 — gratuit, lun-ven 9h–18h30</p>
              </div>
            </div>
          </div>
        </section>

        {/* BLOC 5 — FAQ */}
        <section aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="text-2xl font-bold text-slate-900 mb-6">
            Questions fréquentes
          </h2>
          <FaqAccordion items={FAQ_ITEMS} />
        </section>

        {/* BLOC 6 — Formation */}
        <section aria-labelledby="formation-heading">
          <h2 id="formation-heading" className="text-2xl font-bold text-slate-900 mb-6">
            Formation & prévention
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <GuideCard icon="🎯" title="Quiz — Testez vos connaissances" desc="Sauriez-vous repérer une arnaque ?" href="/quiz" />
            <GuideCard icon="👶" title="Guide pour les débutants" desc="Pas à pas, sans jargon technique" href="/beginners" />
          </div>
        </section>

        {/* CTA final */}
        <section className="p-8 bg-primary-50 border-4 border-primary-200 rounded-xl text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-3">Vous ne trouvez pas votre réponse ?</h2>
          <p className="text-slate-700 mb-6">Écrivez-nous, ou consultez les associations spécialisées qui accompagnent les victimes.</p>
          <LinkButton href="/contact" variant="primary" size="lg">
            Nous contacter
          </LinkButton>
        </section>

      </div>
    </MainLayout>
  );
}
