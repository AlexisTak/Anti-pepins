export default function Loading(): React.JSX.Element {
  return (
    <main className="min-h-[80vh] flex flex-col items-center justify-center bg-slate-50" aria-busy="true" aria-label="Chargement de l'analyseur">
      <div className="text-center space-y-6">
        {/* Spinner principal */}
        <div className="relative">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-8 w-8 animate-pulse rounded-full bg-brand-100" />
          </div>
        </div>

        {/* Texte de chargement */}
        <div className="space-y-2">
          <p className="text-lg font-bold text-slate-900">Chargement de l&apos;analyseur...</p>
          <p className="text-sm text-slate-500">Préparation de votre outil anti-arnaque</p>
        </div>

        {/* Barre de progression animée */}
        <div className="w-48 h-1.5 bg-slate-200 rounded-full overflow-hidden mx-auto">
          <div className="h-full bg-brand-600 rounded-full animate-[progress_2s_ease-in-out_infinite]" style={{ width: '60%' }} />
        </div>

        {/* Points de chargement */}
        <div className="flex items-center justify-center gap-1.5 pt-2">
          <span className="h-2 w-2 bg-brand-400 rounded-full animate-[bounce_1.4s_ease-in-out_infinite]" />
          <span className="h-2 w-2 bg-brand-400 rounded-full animate-[bounce_1.4s_ease-in-out_0.2s_infinite]" />
          <span className="h-2 w-2 bg-brand-400 rounded-full animate-[bounce_1.4s_ease-in-out_0.4s_infinite]" />
        </div>
      </div>

      <style>{`
        @keyframes progress {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(0); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </main>
  );
}
