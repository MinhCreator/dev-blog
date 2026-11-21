export function formatCompactNumber(value: number): string {
  if (value >= 1000) {
    const thousands = value / 1000;
    const rounded =
      thousands >= 10 ? Math.round(thousands) : Number(thousands.toFixed(1));
    return `${rounded}k`;
  }

  return String(value);
}

export function pluralize(count: number, singular: string, plural?: string) {
  return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;
}
