export function ServiceStatusLoading() {
  return (
    <div className="grid gap-4 md:grid-cols-3" role="status" aria-label="Vérification des services">
      {['Frontend', 'API', 'Base de données'].map((label) => (
        <div
          key={label}
          className="h-48 animate-pulse rounded-xl bg-white/70 ring-1 ring-slate-200"
        >
          <span className="sr-only">Vérification : {label}</span>
        </div>
      ))}
    </div>
  );
}
