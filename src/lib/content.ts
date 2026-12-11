/* Content utilities and API-backed data helpers. */
// Mock data has been removed — all content now comes from the Kernel Blog API.
// Utility functions remain sync; data-fetching functions are async.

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

// ---------------------------------------------------------------------------
// Static community notes (unchanged — not user data)
// ---------------------------------------------------------------------------

export const communityNotes = [
  "Field notes, not hot takes",
  "No growth team, no engagement tricks",
  "Open to everyone, funded by readers",
];
