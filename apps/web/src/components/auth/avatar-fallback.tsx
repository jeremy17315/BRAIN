export function AvatarFallback({ name }: { name: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || 'B';
  return (
    <span
      className="flex size-9 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-800"
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}
