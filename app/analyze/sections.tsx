// Sections marketing/SEO de /analyze — aucune n'a besoin d'état ou
// d'interactivité (le <details> du FAQ est nativement géré par le navigateur),
// donc pas de "use client" ici : elles se rendent côté serveur et n'ajoutent
// aucun JS au bundle client. Séparées de AnalyzeForm.tsx pour que la partie
// réellement interactive de la page reste seule à s'hydrater.

import Link from "next/link";
import {
  AlertTriangle, Award, Bot, CheckCircle2, ChevronDown, ClipboardCopy, Clock,
  Database, ExternalLink, FileText, Globe, HelpCircle, Ruler, ScanSearch,
  Search, Shield, XCircle, Zap, BookOpen, Building2, Lock, Users,
  type LucideIcon,
} from "lucide-react";

// ─── Constantes ───────────────────────────────────────────────────────────────

// Valeurs marketing honnêtes : nous n'affichons plus de chiffres inventés
// (précision 98,7 %, analyses du jour, etc.) car ils ne sont ni sourcés ni
// vérifiables. Les sections utilisent désormais des formulations factuelles.
const TRUST_PILLARS = [
  { icon: Search, label: "Analyse instantanée", detail: "URL, email, téléphone, SMS, SIRET" },
  { icon: AlertTriangle, label: "Vérifications locales", detail: "Analyse des indices visibles" },
  { icon: Clock, label: "Résultat en quelques secondes", detail: "Règles + IA optionnelle" },
  { icon: Award, label: "Transparence", detail: "Code source public, RGPD" },
] as const;

// ─── Composants ───────────────────────────────────────────────────────────────

function TrustBadge({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description: string }) {
  return (
    <div className="flex items-start gap-3 p-3 bg-brand-50 rounded-lg border border-brand-200">
      <Icon className="h-5 w-5 text-brand-600 shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <h3 className="text-sm font-bold text-brand-900">{title}</h3>
        <p className="text-xs text-brand-700 mt-0.5">{description}</p>
      </div>
    </div>
  );
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
  return (
    <details className="group border border-slate-200 rounded-xl overflow-hidden">
      <summary className="flex cursor-pointer items-center justify-between gap-4 bg-white p-4 text-left font-semibold text-slate-900 hover:bg-slate-50 transition-colors">
        <span className="text-base">{question}</span>
        <ChevronDown className="h-5 w-5 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="border-t border-slate-200 bg-slate-50 p-4 text-slate-700 leading-relaxed">{answer}</div>
    </details>
  );
}

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-600 via-brand-700 to-brand-800 py-16 sm:py-24">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMTAgNjAgTSAwIDEwIEwgNjAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjA1IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgZmlsbD0idXJsKCNncmlkKSIvPjwvc3ZnPg==')] opacity-20" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full border border-white/20 mb-6">
          <Zap className="h-4 w-4 text-yellow-300" aria-hidden="true" />
          <span className="text-sm font-medium text-white">Analyse gratuite • Sans inscription</span>
        </div>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-tight mb-6">
          Analyse Arnaque Gratuite
          <br />
          <span className="text-brand-200">Détectez Phishing & Scams</span>
        </h1>
        <p className="text-xl text-brand-100 max-w-3xl mx-auto mb-8 leading-relaxed">
          Vérifiez instantanément URLs, emails, SMS et messages suspects grâce à notre moteur de règles et à l&apos;IA optionnelle. Un outil français, gratuit et transparent pour détecter les arnaques.
        </p>
        <div className="flex flex-wrap justify-center gap-4 text-sm text-brand-100">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Code source public</span>
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Sans inscription</span>
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Spécialisé arnaques francophones</span>
        </div>
      </div>
    </section>
  );
}

export function TrustBadgesSection() {
  return (
    <section className="py-12 bg-white border-b border-slate-200" aria-labelledby="trust-badges-heading">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Titre visuellement masqué : les badges portent des h3, sans ce h2 le
            plan du document sauterait de h1 à h3. */}
        <h2 id="trust-badges-heading" className="sr-only">
          Ce que garantit notre analyse
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <TrustBadge icon={Shield} title="100% Gratuit" description="Sans inscription" />
          <TrustBadge icon={Lock} title="Données personnelles" description="Masquez les informations inutiles à l’analyse" />
          <TrustBadge icon={Bot} title="IA Avancée" description="Règles locales et IA facultative" />
          <TrustBadge icon={Database} title="Listes Noires" description="Mises à jour en temps réel" />
        </div>
      </div>
    </section>
  );
}

export function TrustPillarsSection() {
  return (
    <section id="statistiques" tabIndex={-1} className="scroll-mt-24 py-16 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Un outil transparent</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Nous n&apos;affichons pas de chiffres inventés : voici ce que Anti-Pépins garantit concrètement.</p>
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {TRUST_PILLARS.map(({ icon: Icon, label, detail }) => (
            <div
              key={label}
              className="flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-slate-200 shadow-sm"
            >
              <Icon className="h-6 w-6 text-brand-600 mb-2" aria-hidden="true" />
              <dt className="text-sm font-medium text-slate-600">{label}</dt>
              <dd className="text-sm font-bold text-slate-900">{detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function HowItWorksSection() {
  const steps = [
    { icon: ClipboardCopy, title: "1. Copiez", description: "Copiez l'URL, l'email, le SMS ou le message suspect" },
    { icon: Search, title: "2. Collez", description: "Collez le contenu dans notre analyseur et choisissez le type" },
    { icon: Zap, title: "3. Analysez", description: "Notre IA et nos règles expertes examinent en quelques secondes" },
    { icon: CheckCircle2, title: "4. Consultez", description: "Obtenez un score de risque et des recommandations détaillées" },
  ];

  return (
    <section id="comment-ca-marche" tabIndex={-1} className="scroll-mt-24 py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Comment Fonctionne l&apos;Analyse</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Quatre étapes simples pour vérifier si un contenu est frauduleux.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, index) => (
            <div key={index} className="relative p-6 bg-white rounded-2xl border-2 border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="absolute -top-4 -left-4 w-10 h-10 bg-brand-700 rounded-full flex items-center justify-center text-white font-bold shadow-lg">{index + 1}</div>
              <step.icon className="h-8 w-8 text-brand-600 mb-4" aria-hidden="true" />
              <h3 className="text-lg font-bold text-slate-900 mb-2">{step.title}</h3>
              <p className="text-slate-600">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ReliabilitySection() {
  const features = [
    { icon: Bot, title: "IA externe facultative", description: "Analyse sémantique et contextuelle avancée" },
    { icon: Ruler, title: "Règles Expertes", description: "200+ règles de détection anti-arnaque" },
    { icon: Database, title: "Listes Noires", description: "Phishing et arnaques signalées" },
    { icon: Globe, title: "Safe Browsing", description: "Google Safe Browsing API" },
    { icon: Clock, title: "Âge Domaine", description: "Détection domaines récents suspects" },
    { icon: ScanSearch, title: "Typosquatting", description: "Imitations de marques détectées" },
  ];

  return (
    <section id="fiabilite" tabIndex={-1} className="scroll-mt-24 py-16 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Pourquoi Notre Analyse Est Fiable</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-3xl mx-auto">Notre moteur combine IA de pointe et règles expertes pour une détection maximale.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div key={index} className="flex gap-4 p-5 bg-white rounded-xl border border-slate-200 shadow-sm">
              <feature.icon className="h-6 w-6 text-brand-600 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <h3 className="font-bold text-slate-900 mb-1">{feature.title}</h3>
                <p className="text-sm text-slate-600">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function WhatIsCheckedSection() {
  const checks = [
    { category: "URL / Site Web", items: ["Phishing", "Faux site", "Malware", "Domaine récent", "Typosquatting", "Homograph attack", "SSL invalide", "Safe Browsing"] },
    { category: "Email", items: ["Expéditeur usurpé", "Domaine suspect", "Liens frauduleux", "Urgence exagérée", "Demande infos sensibles", "Fautes", "Menaces", "Gain fictif"] },
    { category: "SMS / Message", items: ["Numéro surtaxé", "Arnaque colis", "Faux support", "Arnaque sentimentale", "Faux emploi", "Investissement", "Crypto-arnaque", "Brouteur"] },
    { category: "SIRET / SIREN", items: ["Validité Luhn", "Registre SIRENE", "Statut actif", "Correspondance nom", "Usurpation", "Date création"] },
  ];

  return (
    <section id="ce-qui-est-verifie" tabIndex={-1} className="scroll-mt-24 py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Quels Éléments Sont Vérifiés</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Notre analyseur examine des dizaines de signaux pour chaque type.</p>
        <div className="grid md:grid-cols-2 gap-6">
          {checks.map((check, index) => (
            <div key={index} className="p-6 bg-slate-50 rounded-2xl border-2 border-slate-200">
              <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-brand-600" />
                {check.category}
              </h3>
              <ul className="grid grid-cols-2 gap-2">
                {check.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="text-brand-600">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ScamExamplesSection() {
  const examples = [
    { type: "Phishing Bancaire", description: "Email prétendant venir de votre banque demandant de mettre à jour vos informations.", signs: ["Expéditeur suspect", "Urgence : compte bloqué sous 24h", "Lien vers domaine récent", "Demande RIB, carte bancaire"] },
    { type: "Arnaque au Colis", description: "SMS annonçant un colis bloqué avec des frais à payer.", signs: ["Numéro mobile", "Message : colis FR12345 bloqué", "Lien : laposte-colis[.]net", "Demande : 2,99€ de frais"] },
    { type: "Faux Support Technique", description: "Pop-up prétendant que votre PC est infecté.", signs: ["Message : 12 virus détectés", "Numéro surtaxé", "Technique : peur + urgence", "Objectif : accès + paiement"] },
    { type: "Arnaque Sentimentale", description: "Personne rencontrée en ligne demandant de l'argent.", signs: ["Photos trop parfaites", "Histoire : militaire, médecin", "Demande : frais visa, hôpital", "Refuse de rencontrer"] },
  ];

  return (
    <section id="exemples-arnaques" tabIndex={-1} className="scroll-mt-24 py-16 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Exemples d&apos;Arnaques Courantes</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Reconnaissez les signes avant-coureurs.</p>
        <div className="grid md:grid-cols-2 gap-6">
          {examples.map((example, index) => (
            <div key={index} className="p-6 bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="h-6 w-6 text-red-600" />
                <h3 className="text-xl font-bold text-slate-900">{example.type}</h3>
              </div>
              <p className="text-slate-700 mb-4">{example.description}</p>
              <h4 className="font-bold text-slate-900 mb-2 text-sm uppercase">Signes d&apos;alerte :</h4>
              <ul className="space-y-1">
                {example.signs.map((sign, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                    <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                    {sign}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FAQSection() {
  const faqs = [
    { q: "Comment fonctionne l'analyse d'arnaque ?", a: "L’analyseur applique des règles locales aux liens et messages. Si des services complémentaires sont configurés, ils peuvent ajouter des indices. Aucun résultat ne garantit qu’un contenu est fiable." },
    { q: "L'analyse est-elle gratuite ?", a: "Oui, l'analyse est gratuite, sans inscription. Anti-Pépins est porté par l'association Biscuits IA." },
    { q: "Mes données sont-elles conservées ?", a: "Anti-Pépins ne conserve pas d’historique des analyses. Des services tiers peuvent traiter certaines données si les vérifications correspondantes sont activées. Masquez les données personnelles inutiles et consultez la politique de confidentialité." },
    { q: "Que faire si arnaque détectée ?", a: "Suivez nos recommandations : ne cliquez pas, ne répondez pas, bloquez l'expéditeur, signalez sur Pharos.gouv.fr. Pour SMS, transférez au 33700." },
    { q: "Comment signaler une arnaque ?", a: "Anti-Pépins ne collecte pas de signalements. Utilisez PHAROS pour les contenus illicites en ligne et le 33700 pour les SMS indésirables." },
    { q: "Peut-on analyser des images ?", a: "Uniquement lorsque l’analyse d’images est activée. Sinon, recopiez le texte visible sans information personnelle inutile." },
    { q: "Comment vérifier un SIRET ?", a: "Validité format Luhn, registre SIRENE officiel, statut actif/inactif, correspondance du nom pour détecter usurpations." },
    { q: "Qu'est-ce que le phishing ?", a: "Technique frauduleuse où escrocs se font passer pour organisme de confiance pour voler infos personnelles et bancaires." },
    { q: "Reconnaître un email frauduleux ?", a: "Urgence exagérée, fautes, expéditeur suspect, liens inconnus, demande infos sensibles, ton menaçant." },
    { q: "Analyser un numéro de téléphone ?", a: "Oui, identification type (fixe, mobile, surtaxé), pays, et vérification listes noires." },
    { q: "Protéger ses proches ?", a: "Partagez l'outil, apprenez signes d'alerte, vérifiez ensemble les messages suspects." },
    { q: "Qu'est-ce que le typosquatting ?", a: "Domaines proches de marques connues (ex: 'goog1e.com') pour piéger fautes de frappe." },
    { q: "Fiable à 100% ?", a: "Aucun outil n'est infaillible. Nous combinons IA et règles pour maximiser détection. Gardez esprit critique." },
    { q: "Après avoir cliqué ?", a: "Changez mots de passe, contactez banque si infos saisies, scannez avec antivirus, surveillez comptes, signalez." },
    { q: "Safe Browsing comment ?", a: "API Google Safe Browsing référence millions de sites dangereux. Nous consultons pour phishing, malwares." },
    { q: "Intégrer l'API ?", a: "Oui, API pour développeurs et pros. Page API pour clé et documentation avec SDK JavaScript." },
    { q: "Attaque homographes ?", a: "Caractères Unicode similaires (cyrillique, grec) pour créer URLs trompeuses imitant sites légitimes." },
    { q: "Vérifier âge domaine ?", a: "Protocole RDAP (WHOIS) pour date création. Domaine < 30 jours souvent suspect." },
    { q: "Score de risque ?", a: "0-100 : 0–15 aucun signal détecté, 16–29 faible, 30–50 suspect, 51–75 dangereux, 76–100 critique. Une analyse incomplète peut rester sans verdict." },
    { q: "Pourquoi Anti-Pépins ?", a: "IA avancée, règles expertes, listes noires, vérifications officielles, français, gratuit, spécialisé francophone." },
  ];

  return (
    <section id="faq" tabIndex={-1} className="scroll-mt-24 py-16 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Questions Fréquentes</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Toutes les réponses pour bien utiliser notre outil.</p>
        <div className="space-y-4">
          {faqs.map((faq, i) => <FAQItem key={i} question={faq.q} answer={faq.a} />)}
        </div>
      </div>
    </section>
  );
}

export function InternalLinksSection() {
  return (
    <section className="py-16 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Nos Autres Outils Gratuits</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Complétez votre protection.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <a href="https://www.internet-signalement.gouv.fr/PharosS1/" className="group p-6 bg-slate-50 rounded-2xl border-2 border-slate-200 hover:border-brand-300 hover:bg-brand-50 transition-colors">
            <FileText className="h-8 w-8 text-brand-600 mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold text-slate-900 mb-2">Signaler une Arnaque</h3>
            <p className="text-sm text-slate-600">Utilisez la plateforme officielle PHAROS.</p>
          </a>
          <a href="/deja-clique" className="group p-6 bg-slate-50 rounded-2xl border-2 border-slate-200 hover:border-brand-300 hover:bg-brand-50 transition-colors">
            <AlertTriangle className="h-8 w-8 text-orange-600 mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold text-slate-900 mb-2">Déjà Cliqué ?</h3>
            <p className="text-sm text-slate-600">Guide d&apos;urgence étape par étape.</p>
          </a>
          <Link href="/quiz" className="group p-6 bg-slate-50 rounded-2xl border-2 border-slate-200 hover:border-brand-300 hover:bg-brand-50 transition-colors">
            <HelpCircle className="h-8 w-8 text-brand-600 mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold text-slate-900 mb-2">Quiz Anti-Arnaque</h3>
            <p className="text-sm text-slate-600">Testez vos connaissances.</p>
          </Link>
          <a href="/beginners" className="group p-6 bg-slate-50 rounded-2xl border-2 border-slate-200 hover:border-brand-300 hover:bg-brand-50 transition-colors">
            <BookOpen className="h-8 w-8 text-brand-600 mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold text-slate-900 mb-2">Guides Débutants</h3>
            <p className="text-sm text-slate-600">Comprendre et se protéger.</p>
          </a>
        </div>
      </div>
    </section>
  );
}

export function TechnologiesSection() {
  const technologies = [
    { name: "IA externe facultative", description: "Analyse du texte ou des captures selon la configuration", icon: Bot },
    { name: "Google Safe Browsing", description: "Base de données de millions de sites dangereux", icon: Shield },
    { name: "RDAP/WHOIS", description: "Protocole d'interrogation des registres de domaines", icon: Database },
    { name: "API SIRENE", description: "Registre officiel des entreprises françaises", icon: Building2 },
    { name: "RNA", description: "Répertoire National des Associations", icon: Users },
    { name: "Règles métier", description: "200+ règles de détection anti-arnaque", icon: Ruler },
  ];

  return (
    <section id="technologies" tabIndex={-1} className="scroll-mt-24 py-16 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Nos Technologies</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Une stack technologique de pointe pour une détection maximale.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {technologies.map((tech, index) => (
            <div key={index} className="flex gap-4 p-5 bg-slate-50 rounded-xl border border-slate-200">
              <tech.icon className="h-6 w-6 text-brand-600 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <h3 className="font-bold text-slate-900 mb-1">{tech.name}</h3>
                <p className="text-sm text-slate-600">{tech.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ComparisonSection() {
  const comparisons = [
    { feature: "Analyse IA avancée", antiPepins: true, virusTotal: false, scamAdvisor: true, phishTank: false },
    { feature: "Détection phishing", antiPepins: true, virusTotal: true, scamAdvisor: true, phishTank: true },
    { feature: "Vérification SIRET", antiPepins: true, virusTotal: false, scamAdvisor: false, phishTank: false },
    { feature: "Analyse SMS/Messages", antiPepins: true, virusTotal: false, scamAdvisor: false, phishTank: false },
    { feature: "Listes noires FR", antiPepins: true, virusTotal: true, scamAdvisor: false, phishTank: true },
    { feature: "Typosquatting", antiPepins: true, virusTotal: true, scamAdvisor: true, phishTank: false },
    { feature: "Homograph attack", antiPepins: true, virusTotal: false, scamAdvisor: false, phishTank: false },
    { feature: "Gratuit", antiPepins: true, virusTotal: true, scamAdvisor: true, phishTank: true },
    { feature: "Confidentiel", antiPepins: true, virusTotal: false, scamAdvisor: false, phishTank: false },
    { feature: "Français", antiPepins: true, virusTotal: false, scamAdvisor: false, phishTank: false },
  ];

  return (
    <section id="comparaison" tabIndex={-1} className="scroll-mt-24 py-16 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Comparaison</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Pourquoi Anti-Pépins est adapté aux arnaques francophones.</p>
        <div className="overflow-x-auto rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700" role="region" aria-label="Tableau comparatif des outils" tabIndex={0}>
          <table className="w-full bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <thead className="bg-slate-100">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-bold text-slate-700">Fonctionnalité</th>
                <th className="px-6 py-4 text-center text-sm font-bold text-brand-700 bg-brand-50">Anti-Pépins</th>
                <th className="px-6 py-4 text-center text-sm font-bold text-slate-500">VirusTotal</th>
                <th className="px-6 py-4 text-center text-sm font-bold text-slate-500">ScamAdviser</th>
                <th className="px-6 py-4 text-center text-sm font-bold text-slate-500">PhishTank</th>
              </tr>
            </thead>
            <tbody>
              {comparisons.map((row, index) => (
                <tr key={index} className={index % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                  <td className="px-6 py-3 text-sm font-medium text-slate-700">{row.feature}</td>
                  <td className="px-6 py-3 text-center bg-brand-50/50">
                    {row.antiPepins ? <CheckCircle2 className="h-5 w-5 text-emerald-600 mx-auto" /> : <XCircle className="h-5 w-5 text-slate-300 mx-auto" />}
                  </td>
                  <td className="px-6 py-3 text-center">
                    {row.virusTotal ? <CheckCircle2 className="h-5 w-5 text-emerald-600 mx-auto" /> : <XCircle className="h-5 w-5 text-slate-300 mx-auto" />}
                  </td>
                  <td className="px-6 py-3 text-center">
                    {row.scamAdvisor ? <CheckCircle2 className="h-5 w-5 text-emerald-600 mx-auto" /> : <XCircle className="h-5 w-5 text-slate-300 mx-auto" />}
                  </td>
                  <td className="px-6 py-3 text-center">
                    {row.phishTank ? <CheckCircle2 className="h-5 w-5 text-emerald-600 mx-auto" /> : <XCircle className="h-5 w-5 text-slate-300 mx-auto" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-slate-500 text-center mt-6">
          Comparaison basée sur les fonctionnalités disponibles publiquement en {new Date().getFullYear()}.
        </p>
      </div>
    </section>
  );
}

export function CTASection() {
  return (
    <section className="py-16 bg-gradient-to-r from-brand-600 to-brand-700">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl font-bold text-white mb-4">Prêt à Vérifier un Contenu Suspect ?</h2>
        <p className="text-xl text-brand-100 mb-8">Rejoignez des milliers d&apos;utilisateurs protégés quotidiennement.</p>
        <div className="flex flex-wrap justify-center gap-4">
          <a href="#analyze-form" className="inline-flex items-center gap-2 px-8 py-4 bg-white text-brand-700 font-bold rounded-xl hover:bg-brand-50 transition-colors shadow-lg">
            <Search className="h-5 w-5" />
            Analyse Gratuite
          </a>
          <a href="/api-sdk/demande" className="inline-flex items-center gap-2 px-8 py-4 bg-brand-800 text-white font-bold rounded-xl hover:bg-brand-900 transition-colors border-2 border-white/20">
            <ExternalLink className="h-5 w-5" />
            API Développeurs
          </a>
        </div>
      </div>
    </section>
  );
}
