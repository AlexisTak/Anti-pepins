'use client';

import { MainLayout, SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import { Timeline, HelpBox } from '@/components/FormComponents';

export default function ResourcesPage(): React.JSX.Element {
  return (
    <MainLayout>
      <div className="py-12 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="🆘 Ressources et assistance"
            subtitle="Accédez rapidement aux outils et contactez-nous"
          />

          {/* Accès rapide */}
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Accès rapide</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { icon: '🔍', title: 'Analyser un message', desc: 'Vérifiez si ce message est une Escroquerie', link: '/analyze' },
                { icon: '📝', title: 'Signaler une Escroquerie', desc: 'Aidez la communauté en signalant', link: '/report' },
                { icon: '📞', title: 'Nous contacter', desc: 'Posez vos questions', link: '/contact' },
                { icon: '📖', title: 'Lire les guides', desc: 'Apprenez à vous protéger', link: '/blog' },
              ].map((item) => (
                <LinkButton key={item.link} href={item.link} variant="outline" size="lg" className="!flex flex-col items-start h-auto p-6">
                  <span className="text-3xl mb-2">{item.icon}</span>
                  <span className="font-bold text-lg">{item.title}</span>
                  <span className="text-sm text-slate-600 mt-1">{item.desc}</span>
                </LinkButton>
              ))}
            </div>
          </section>

          {/* Assistance immédiate */}
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">⚡ Assistance immédiate</h2>
            <Timeline
              items={[
                {
                  icon: '💬',
                  title: 'Chat en direct',
                  description: 'Parlez avec un bénévole dès maintenant (disponible sur toutes les pages)',
                },
                {
                  icon: '📲',
                  title: 'Signaler un SMS frauduleux',
                  description: 'Envoyez le SMS au 33700 (gratuit, tous les opérateurs)',
                },
                {
                  icon: '📞',
                  title: 'Info Escroqueries',
                  description: '0 805 805 817 • Lun-ven 9h-18h30',
                },
                {
                  icon: '🛡️',
                  title: 'Cybermalveillance.gouv.fr',
                  description: 'Assistance officielle aux victimes de cybercriminalité',
                },
              ]}
            />
          </section>

          {/* Conseils d'urgence */}
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">🚨 Si vous avez cliqué sur un lien suspect</h2>
            <div className="space-y-4">
              <HelpBox title="Actions immédiates" variant="warning">
                <ol className="space-y-2 list-decimal list-inside">
                  <li><strong>Changez vos mots de passe</strong> (notamment votre email et votre banque)</li>
                  <li><strong>Prévenez votre banque</strong> — ils peuvent surveiller votre compte</li>
                  <li><strong>Activez l'authentification 2FA</strong> sur vos comptes importants</li>
                  <li><strong>Surveillez votre compte</strong> pendant les 3 mois à venir</li>
                  <li><strong>Conservez les preuves</strong> (captures d'écran, liens) pour signaler aux autorités</li>
                </ol>
              </HelpBox>
            </div>
          </section>

          {/* FAQ */}
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">❓ Questions fréquentes</h2>
            <div className="space-y-4">
              {[
                {
                  q: 'Mon ordinateur a un virus, que faire ?',
                  a: 'Débranchez-le d\'Internet, contactez un informaticien professionnel. Ne téléchargez rien.',
                },
                {
                  q: 'On me demande de verser de l\'argent, est-ce normal ?',
                  a: 'NON. Les services légitimes ne demandent jamais d\'argent par virement urgent. C\'est une Escroquerie.',
                },
                {
                  q: 'Combien de temps avant qu\'on me rembourse ?',
                  a: 'Malheureusement, les Escroqueries ne sont presque jamais récupérables. Déposez plainte auprès de la gendarmerie.',
                },
                {
                  q: 'Comment empêcher les Escroquerieurs de m\'appeler ?',
                  a: 'Bloquez le numéro (appuyez sur le numéro → Bloquer). Ne répondez plus aux numéros inconnus.',
                },
              ].map((item, i) => (
                <details key={i} className="p-4 bg-white border-2 border-slate-200 rounded-lg group cursor-pointer">
                  <summary className="font-bold text-slate-900 flex items-center gap-2 group-open:text-emerald-600">
                    <span className="text-xl">▶️</span> {item.q}
                  </summary>
                  <p className="mt-3 ml-8 text-slate-700">{item.a}</p>
                </details>
              ))}
            </div>
          </section>

          {/* CTA */}
          <section className="mt-12 p-8 bg-gradient-to-r from-emerald-50 to-emerald-100 border-4 border-emerald-300 rounded-xl text-center">
            <h2 className="text-2xl font-bold text-slate-900 mb-3">Besoin de plus d'aide ?</h2>
            <p className="text-slate-700 mb-6">Notre équipe est là pour vous aider 24h/24, 7j/7 via le chat.</p>
            <LinkButton href="/contact" variant="primary" size="lg">
              📧 Nous contacter
            </LinkButton>
          </section>
        </div>
      </div>
    </MainLayout>
  );
}
