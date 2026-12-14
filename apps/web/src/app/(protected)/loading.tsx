export default function ProtectedContentLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Chargement du contenu">
      <div className="h-10 w-64 animate-pulse rounded-lg bg-slate-200" />
      <div className="h-24 animate-pulse rounded-xl bg-white" />
      <div className="grid gap-5 md:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-64 animate-pulse rounded-xl bg-white" />
        ))}
      </div>
    </div>
  );
}
