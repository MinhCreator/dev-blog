/* Content utilities and API-backed data helpers. */
// Mock data has been removed — all content now comes from the Kernel Blog API.
// Utility functions remain sync; data-fetching functions are async.

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

export function coverUrl(seed: string, width: number, height: number): string {
  return `https://picsum.photos/seed/${seed}/${width}/${height}`;
}

// ---------------------------------------------------------------------------
// Static community notes (unchanged — not user data)
// ---------------------------------------------------------------------------

export const communityNotes = [
  "12,480 developers",
  "2,304 articles published",
  "Open to everyone, funded by readers",
];
