import Link from 'next/link';

export default function ApiKeyRequestForm() {
  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="text-xl font-semibold text-slate-900">Demandes de clés fermées</h2>
      <p>Anti-Pépins ne collecte plus de demandes de clés API ni de coordonnées via un formulaire.</p>
      <p>Le SDK fonctionne localement sans clé. L’analyse distante est désactivée par défaut et peut être configurée par l’exploitant d’une instance.</p>
      <Link href="/docs/sdk" className="font-semibold text-brand-700 underline">Consulter la documentation du SDK</Link>
    </section>
  );
}
