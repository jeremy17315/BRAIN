export type RawSearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function readSearchParams(
  searchParams: RawSearchParams,
): Promise<Record<string, string | undefined>> {
  const raw = await searchParams;
  return Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
}
