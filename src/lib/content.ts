/* Content utilities. All content comes from the Kernel Blog API. Sync helpers only. */

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  // Accept both date-only strings ("2026-11-27") and full ISO timestamps.
  const date = new Date(
    iso.length <= 10 ? `${iso}T12:00:00Z` : iso,
  );
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function coverUrl(seed: string, width: number, height: number): string {
  return `https://picsum.photos/seed/${seed}/${width}/${height}`;
}

