export function restoreUnsentText(current: string, sent: string): string {
  if (!current) return sent;
  if (!sent) return current;
  return `${sent}\n${current}`;
}

export type ChatDraft = { text: string; images: string[] };
export type ChatDrafts = Record<string, ChatDraft>;

export const EMPTY_DRAFT: ChatDraft = { text: '', images: [] };

/** One key per companion and chat; a chat that is not saved yet has no thread id. */
export function chatKeyOf(assistantId?: string, threadId?: string | null) {
  return `${assistantId}:${threadId ?? 'new'}`;
}

export function hasDraft(drafts: ChatDrafts, key: string): boolean {
  return Boolean(drafts[key]?.text || drafts[key]?.images.length);
}

/** Puts an unsent message in front of whatever the chat's box holds by now. */
export function restoreDraft(
  drafts: ChatDrafts,
  key: string,
  unsent: ChatDraft
): ChatDrafts {
  const current = drafts[key] ?? EMPTY_DRAFT;
  return {
    ...drafts,
    [key]: {
      text: restoreUnsentText(current.text, unsent.text),
      images: [...unsent.images, ...current.images],
    },
  };
}

/** A new chat gets its thread id on the first reply; its draft goes with it. */
export function moveDraft(
  drafts: ChatDrafts,
  from: string,
  to: string
): ChatDrafts {
  const { [from]: draft = EMPTY_DRAFT, ...rest } = drafts;
  return { ...rest, [to]: draft };
}
