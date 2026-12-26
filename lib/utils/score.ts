export function formatScore(value: number | null | undefined): string {
  return value == null ? "–" : value.toFixed(2);
}

/** Signed difference between two scores, e.g. "+0.42". */
export function formatDifference(value: number | null): string {
  if (value === null) return "–";
  const rounded = Math.abs(value).toFixed(2);
  if (rounded === "0.00") return "±0.00";
  return `${value < 0 ? "−" : "+"}${rounded}`;
}
