export function restoreUnsentText(current: string, sent: string): string {
  if (!current) return sent;
  // A late dictation result can refill the box with the sent text.
  if (current.startsWith(sent)) return current;
  return `${sent}\n${current}`;
}
