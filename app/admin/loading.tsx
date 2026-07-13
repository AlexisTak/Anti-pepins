export default function Loading(): React.JSX.Element {
  return (
    <main
      className="min-h-[60vh] flex items-center justify-center"
      aria-busy="true"
      aria-label="Chargement du panneau d'administration"
    >
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
    </main>
  );
}
