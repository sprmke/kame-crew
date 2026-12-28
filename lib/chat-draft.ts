export function restoreUnsentText(current: string, sent: string): string {
  if (!current) return sent;
  if (!sent) return current;
  return `${sent}\n${current}`;
}
