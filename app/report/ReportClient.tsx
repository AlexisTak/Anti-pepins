import Link from 'next/link';
import { MainLayout } from '@/components/layout';

export default function ReportClient() {
  return (
    <MainLayout>
      <section className="container mx-auto max-w-3xl space-y-5 px-4 py-12">
        <h1 className="text-3xl font-bold text-slate-900">Signaler une arnaque</h1>
        <p>Anti-Pépins ne recueille plus les signalements. Choisissez un service adapté à votre situation.</p>
        <ul className="list-disc space-y-3 pl-5">
          <li><a className="text-brand-700 underline" href="https://www.cybermalveillance.gouv.fr/17cyber" referrerPolicy="no-referrer">Obtenir de l’aide avec 17Cyber</a></li>
          <li><a className="text-brand-700 underline" href="https://www.33700.fr/" referrerPolicy="no-referrer">Signaler un SMS ou un appel indésirable au 33700</a></li>
          <li><Link className="text-brand-700 underline" href="/deja-clique">Voir quoi faire si vous avez cliqué ou communiqué des données</Link></li>
        </ul>
        <p>Ces liens ne transmettent aucun contenu d’analyse. Vous choisissez ce que vous communiquez au service consulté.</p>
      </section>
    </MainLayout>
  );
}
