'use client';

import { MainLayout, SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import { InfoBox, ExampleCard } from '@/components/AccessibilityHelper';

export default function HowToReportPage(): React.JSX.Element {
  return (
    <MainLayout>
      <div className="py-12 bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Je ne maîtrise pas l&apos;informatique... Comment ça marche ?"
            subtitle="Guide simple étape par étape pour signaler une Escroquerie"
          />

          {/* Section 1: C&apos;est quoi une Escroquerie? */}
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">1️⃣ C&apos;est quoi une Escroquerie en ligne ?</h2>
            <InfoBox variant="help" title="Une Escroquerie c&apos;est...">
              Un message ou un site qui vous demande de faire quelque chose pour vous voler de l'argent ou vos informations personnelles. Par exemple:
            </InfoBox>

            <div className="space-y-3 ml-4">
              <ExampleCard
                title="❌ Email qui dit: Cliquez ici pour débloquer votre compte"
                description="C&apos;est généralement une Escroquerie pour voler vos identifiants"
                example="Cliquez ici pour vérifier votre compte avant blocage définitif !"
              />
              <ExampleCard
                title="❌ SMS: Vous avez gagné un iPhone !"
                description="Personne ne vous donne de cadeaux gratuits par SMS"
                example="Bravo ! Vous avez remporté un iPhone 15 ! Réclamez votre prix ici"
              />
              <ExampleCard
                title="❌ Appel: Bonjour, c&apos;est le support Microsoft"
                description="Microsoft n&apos;appelle jamais pour vous dire que votre ordinateur est infecté"
                example="Bonjour, nous avons détecté un virus sur votre ordinateur..."
              />
            </div>
          </section>

          {/* Section 2: Signes d'alerte */}
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">🚩 Comment reconnaître une Escroquerie ?</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { emoji: '⚡', title: 'Urgence', desc: 'Vous devez agir MAINTENANT ou vous allez perdre quelque chose' },
                { emoji: '🎁', title: 'Gain facile', desc: 'On vous promet de l\'argent, des cadeaux ou des gains sans effort' },
                { emoji: '🔐', title: 'Secret', desc: 'On vous demande de garder ça secret, de ne pas le dire à votre banque' },
                { emoji: '💰', title: 'Argent', desc: 'On vous demande de verser de l\'argent ou des codes bancaires' },
                { emoji: '📱', title: 'Lien bizarre', desc: 'Un lien qui a une adresse étrange ou plein de lettres bizarres' },
                { emoji: '❓', title: 'Info personnelle', desc: 'On vous pose plein de questions sur vous (adresse, téléphone, date naissance)' },
              ].map((item) => (
                <div key={`alert-${item.emoji}`} className="bg-white p-4 rounded-lg border border-slate-200">
                  <div className="text-3xl mb-2">{item.emoji}</div>
                  <h3 className="font-bold text-slate-900">{item.title}</h3>
                  <p className="text-sm text-slate-600 mt-1">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Comment signaler - étapes simples */}
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">📝 Comment signaler étape par étape ?</h2>

            {[
              {
                num: '1',
                title: 'Préparez votre histoire',
                desc: 'Avant de venir sur le site, rassemblez les infos que vous avez:',
                items: ['Le message ou l\'email qu\'on vous a envoyé (gardez-le)', 'La date (c\'est arrivé quand ?)', 'Qui dit-il être ? (Amazon, votre banque, etc.)', 'Combien d\'argent vous a demandé (si applicable)'],
              },
              {
                num: '2',
                title: 'Cliquez sur "Signaler une Escroquerie"',
                desc: 'Allez sur la page principale et cliquez sur le bouton vert.',
                items: [],
              },
              {
                num: '3',
                title: 'Remplissez simplement le formulaire',
                desc: 'Vous verrez un formulaire à remplir. Les champs ont des couleurs:',
                items: ['Vert = obligatoire (vous DEVEZ le remplir)', 'Gris = optionnel (vous pouvez laisser vide)'],
              },
              {
                num: '4',
                title: 'Cliquez sur "Envoyer"',
                desc: 'Une fois que vous avez rempli le formulaire, cliquez en bas.',
                items: ['Votre nom n\'apparaît JAMAIS publiquement', 'C\'est GRATUIT (on ne vous demandera jamais d\'argent)', 'Vous pouvez même rester anonyme'],
              },
            ].map((step) => (
              <div key={step.num} className="mb-6 border-l-4 border-emerald-500 bg-emerald-50 p-4 rounded">
                <div className="text-3xl font-bold text-emerald-600 -ml-10 mb-2">{step.num}</div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-slate-700 mb-3">{step.desc}</p>
                {step.items.length > 0 && (
                  <ul className="space-y-1 text-sm text-slate-700">
                    {step.items.map((item, i) => (
                      <li key={`step-${step.num}-item-${i}`} className="flex gap-2">
                        <span>•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>

          {/* Section 4: Que faire après */}
          <section className="mt-12 mb-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">✅ Après avoir signalé</h2>
            <InfoBox variant="success" title="C'est bon ! Vous avez aidé">
              En signalant, vous aidez à protéger d'autres personnes. Notre équipe va analyser votre signalement.
            </InfoBox>

            <div className="bg-white p-6 rounded-lg border-2 border-slate-200 space-y-3 text-slate-700">
              <p>
                <strong>🛡️ Pour vous protéger maintenant:</strong>
              </p>
              <ul className="space-y-2 ml-4">
                <li>• <strong>NE PAS cliquer</strong> sur les liens dans le message</li>
                <li>• <strong>NE PAS</strong> donner votre mot de passe ou vos codes bancaires</li>
                <li>• <strong>BLOQUER</strong> la personne ou le numéro</li>
                <li>• Si vous avez cliqué, changez vos mots de passe et appelez votre banque</li>
              </ul>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <LinkButton href="/analyze" variant="primary" size="lg">
                🔍 Analyser un message suspect
              </LinkButton>
              <LinkButton href="/report" variant="outline" size="lg">
                📝 Signaler une Escroquerie
              </LinkButton>
            </div>
          </section>

          {/* Questions frequentes rapides */}
          <section className="mt-12 pt-12 border-t-2 border-slate-300">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">❓ Questions rapides</h2>

            {[
              {
                q: 'Vous allez vous servir de mes infos ?',
                a: 'NON. Vos données sont protégées et personne n\'a accès sauf notre équipe qui les analyse.',
              },
              {
                q: 'Est-ce qu\'on peut me tracer ?',
                a: 'NON. C\'est 100% anonyme. Nous ne collectons pas votre adresse IP ou votre localisation.',
              },
              {
                q: 'Je peux signaler un SMS par SMS ?',
                a: 'NON. Signalez-le sur ce site. Pour les SMS malveillants, vous pouvez aussi envoyer le message au 33700 depuis votre téléphone.',
              },
              {
                q: 'Ça coûte combien ?',
                a: 'C\'est GRATUIT. On n\'a pas besoin d\'argent pour vous aider à vous protéger.',
              },
            ].map((item, i) => (
              <div key={item.q} className="mb-4 pb-4 border-b border-slate-200">
                <h3 className="font-bold text-slate-900 mb-2">{item.q}</h3>
                <p className="text-slate-700">{item.a}</p>
              </div>
            ))}
          </section>

          {/* CTA finale */}
          <section className="mt-12 p-6 bg-linear-to-r from-emerald-50 to-emerald-100 border-2 border-emerald-200 rounded-xl text-center">
            <h2 className="text-xl font-bold text-slate-900 mb-3">Prêt à signaler ?</h2>
            <p className="text-slate-700 mb-6">Ça prend 5 minutes et ça aide beaucoup !</p>
            <LinkButton href="/report" variant="primary" size="lg">
              ✅ Signaler une Escroquerie maintenant
            </LinkButton>
          </section>
        </div>
      </div>
    </MainLayout>
  );
}
