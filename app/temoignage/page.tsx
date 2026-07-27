import type { Metadata } from 'next';
import { MainLayout } from '@/components/layout';
import { LinkButton } from '@/components/ds/primitives';
import { TemoignageForm } from '@/components/TemoignageForm';
import { TestimonialsList } from './TestimonialsList';

export const metadata: Metadata = {
  title: 'Témoignages de victimes d\'arnaques',
  description:
    "Ils ont été visés par un faux conseiller bancaire, un colis fantôme ou une arnaque sentimentale. Lisez leurs récits, comprenez les pièges, partagez le vôtre.",
  openGraph: {
    title: 'Témoignages — Anti-Pépins',
    description:
      "Des personnes racontent comment elles ont été confrontées à une arnaque ou une escroquerie en ligne, et ce qu'elles ont fait pour y faire face.",
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/temoignage',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Témoignages — Anti-Pépins',
    description:
      "Des personnes racontent comment elles ont été confrontées à une arnaque ou une escroquerie en ligne, et ce qu'elles ont fait pour y faire face.",
  },
  alternates: { canonical: '/temoignage' },
};

interface Testimonial {
  id: number;
  name: string;
  age: number;
  city: string;
  scamType: string;
  date: string;
  content: string;
  outcome: string;
}

const TESTIMONIALS: Testimonial[] = [
  {
    id: 1,
    name: 'Marie',
    age: 45,
    city: 'Lyon',
    scamType: 'Phishing',
    date: '2024-01-15',
    content:
      "J'ai reçu un email qui semblait provenir de ma banque, me demandant de mettre à jour mes informations. Le lien m'a mené à un faux site qui imitait parfaitement celui de ma banque. J'ai saisi mes identifiants et quelques heures plus tard, on a tenté de faire un virement depuis mon compte.",
    outcome:
      "J'ai pu bloquer le virement en appelant rapidement ma banque. J'ai signalé l'arnaque sur Anti-Pépins pour prévenir d'autres personnes.",
  },
  {
    id: 2,
    name: 'Jean-Pierre',
    age: 62,
    city: 'Bordeaux',
    scamType: 'Arnaque sentimentale',
    date: '2024-02-20',
    content:
      "Sur un site de rencontre, j'ai fait la connaissance d'une personne charmante. Après plusieurs semaines de conversation, elle m'a demandé de l'argent pour un billet d'avion afin de venir me voir. J'ai failli envoyer 800€ avant que ma fille ne me mette en garde.",
    outcome:
      "En cherchant sur internet, j'ai découvert que les photos utilisées appartenaient à une mannequin russe. J'ai compris que j'étais tombé dans un piège classique.",
  },
  {
    id: 3,
    name: 'Sophie',
    age: 28,
    city: 'Paris',
    scamType: 'Faux site e-commerce',
    date: '2024-03-10',
    content:
      "J'ai commandé des chaussures sur un site qui proposait des prix défiant toute concurrence (70% de réduction). Le site avait l'air professionnel avec de vrais avis clients. Après avoir payé 120€ par carte bancaire, je n'ai jamais rien reçu.",
    outcome:
      "Le site a disparu quelques semaines plus tard. J'ai porté plainte et signalé le site à ma banque qui m'a remboursée.",
  },
  {
    id: 4,
    name: 'Ahmed',
    age: 35,
    city: 'Marseille',
    scamType: 'Investissement',
    date: '2024-04-05',
    content:
      "Un soi-disant conseiller financier m'a contacté sur LinkedIn pour me proposer un investissement en cryptomonnaie avec des rendements garantis de 20% par mois. J'ai investi 2000€ au début, et les gains affichaient bien sur leur plateforme.",
    outcome:
      "Quand j'ai voulu retirer mon argent, on m'a demandé de payer des 'frais de sortie'. C'est là que j'ai compris que c'était une arnaque. La plateforme a fermé peu après.",
  },
  {
    id: 5,
    name: 'Isabelle',
    age: 52,
    city: 'Toulouse',
    scamType: 'Faux support technique',
    date: '2024-05-12',
    content:
      "J'ai reçu un appel de quelqu'un qui prétendait être de Microsoft. Il m'a dit que mon ordinateur était infecté et qu'il fallait intervenir rapidement. Il m'a demandé de télécharger un logiciel pour qu'il puisse prendre le contrôle de mon PC à distance.",
    outcome:
      "J'ai raccroché et j'ai appelé un vrai technicien informatique qui m'a confirmé que c'était une arnaque classique. Mon ordinateur n'avait aucun problème.",
  },
  {
    id: 6,
    name: 'Thomas',
    age: 31,
    city: 'Nantes',
    scamType: 'SMS de livraison',
    date: '2024-06-18',
    content:
      "J'ai reçu un SMS me disant qu'un colis était en attente de livraison avec un lien pour renseigner mes coordonnées. Le lien ressemblait à celui de La Poste. J'ai failli cliquer mais quelque chose m'a mis la puce à l'oreille.",
    outcome:
      "En vérifiant l'URL de plus près, j'ai vu que ce n'était pas le vrai site de La Poste. J'ai signalé le numéro et le lien sur Anti-Pépins.",
  },
  {
    id: 7,
    name: 'Catherine',
    age: 67,
    city: 'Strasbourg',
    scamType: 'Loterie',
    date: '2024-07-22',
    content:
      "J'ai reçu un email m'annonçant que j'avais gagné 500 000€ à une loterie internationale. Pour récupérer mes gains, il fallait payer des 'frais de dossier' de 350€. J'étais tellement excitée que j'ai failli envoyer l'argent.",
    outcome:
      "Mon fils m'a expliqué que c'était une arnaque classique. On ne gagne pas à une loterie sans avoir acheté de billet !",
  },
  {
    id: 8,
    name: 'Lucas',
    age: 24,
    city: 'Lille',
    scamType: 'Emploi',
    date: '2024-08-30',
    content:
      "J'ai répondu à une annonce pour un travail à domicile bien rémunéré. On m'a demandé de payer un 'kit de démarrage' de 150€ avant de commencer. L'entreprise avait un site web professionnel et un contrat qui semblait officiel.",
    outcome:
      "Après avoir payé, je n'ai plus jamais eu de nouvelles. Le site a disparu et le numéro de SIRET était faux.",
  },
  {
    id: 9,
    name: 'Nathalie',
    age: 41,
    city: 'Nice',
    scamType: 'Usurpation identite',
    date: '2024-09-14',
    content:
      "Quelqu'un a créé un faux profil Facebook avec mes photos et mon nom. Cette personne contactait mes amis en leur demandant de l'argent pour une urgence médicale. Plusieurs personnes ont cru que c'était vraiment moi.",
    outcome:
      "J'ai signalé le faux profil à Facebook et j'ai prévenu tous mes amis. Il faut être vigilant et toujours vérifier par un autre moyen avant d'envoyer de l'argent.",
  },
];

export default function TestimonialsPage(): React.JSX.Element {
  return (
    <MainLayout>
      {/* Hero */}
      <section className="bg-slate-50 py-16 lg:py-24" aria-labelledby="testimonials-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1
              id="testimonials-heading"
              className="mb-6 text-4xl font-bold leading-tight text-slate-900 lg:text-5xl"
            >
              Témoignages de victimes
            </h1>
            <p className="mx-auto max-w-2xl text-lg leading-relaxed text-slate-600">
              Ces personnes ont accepté de partager leur expérience pour aider
              les autres à reconnaître et éviter les arnaques. Leur courage
              fait la différence.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-12" aria-labelledby="list-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="list-heading" className="sr-only">Liste des témoignages</h2>
          <p className="mb-6 text-center text-sm text-slate-500">
            Nous nous engageons à protéger la vie privée de chacun. Certains
            témoignages ont été récupérés sur des forums publics uniquement
            pour illustrer les situations rencontrées.
          </p>
          <TestimonialsList testimonials={TESTIMONIALS} />
        </div>
      </section>

      <section className="bg-white py-16" aria-labelledby="form-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <TemoignageForm />
        </div>
      </section>

      <section className="bg-brand-600 py-20" aria-labelledby="cta-heading">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 id="cta-heading" className="mb-4 text-3xl font-bold text-white">
            Vous avez une question&nbsp;?
          </h2>
          <p className="mb-8 text-lg leading-relaxed text-brand-100">
            Si vous avez besoin d&apos;aide ou de conseils, n&apos;hésitez
            pas à nous contacter.
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <LinkButton href="/report" variant="inverse" size="lg">
              Signaler une arnaque
            </LinkButton>
            <LinkButton href="/contact" variant="outline-inverse" size="lg">
              Nous contacter
            </LinkButton>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
