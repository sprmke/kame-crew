export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  images?: string[];
  createdAt: number;
};

/** A message this device sent or received, tagged with the request it belongs to. */
type LocalMessage = ChatMessage & { requestId: string };

/**
 * One open chat. `id` never changes, also not when the first reply gives the chat its thread, so
 * requests, uploads and dictation keep hold of the chat they started in.
 */
export type ChatSession = {
  id: string;
  assistantId: string;
  threadId: string | null;
  text: string;
  images: string[];
  messages: LocalMessage[];
  phase: 'idle' | 'waiting' | 'streaming' | 'saving';
  /** True while `messages` holds the whole conversation, so nothing has to load first. */
  hasFullHistory: boolean;
};

export type ChatSessions = {
  chats: Record<string, ChatSession>;
  currentId: string | null;
  nextId: number;
};

type Draft = Pick<ChatSession, 'text' | 'images'>;

export const NO_CHATS: ChatSessions = { chats: {}, currentId: null, nextId: 1 };

/** Changes one chat. A chat that is gone (signed out) stays gone. */
export function updateChat(
  state: ChatSessions,
  id: string,
  change: (chat: ChatSession) => Partial<ChatSession>
): ChatSessions {
  const chat = state.chats[id];
  if (!chat) return state;
  return {
    ...state,
    chats: { ...state.chats, [id]: { ...chat, ...change(chat) } },
  };
}

function addChat(
  state: ChatSessions,
  id: string,
  assistantId: string,
  threadId: string | null
): ChatSessions {
  const chat: ChatSession = {
    id,
    assistantId,
    threadId,
    text: '',
    images: [],
    messages: [],
    phase: 'idle',
    hasFullHistory: threadId === null,
  };
  return { ...state, chats: { ...state.chats, [id]: chat }, currentId: id };
}

export function openThread(
  state: ChatSessions,
  assistantId: string,
  threadId: string
): ChatSessions {
  const open = Object.values(state.chats).find((c) => c.threadId === threadId);
  if (open) return { ...state, currentId: open.id };
  return addChat(state, threadId, assistantId, threadId);
}

const hasDraft = (chat: ChatSession) =>
  chat.text !== '' || chat.images.length > 0;

export function openChat(state: ChatSessions, id: string): ChatSessions {
  return state.chats[id] ? { ...state, currentId: id } : state;
}

/** Chats that hold an unsent message but have no thread yet, newest first. */
export function unsentChats(
  state: ChatSessions,
  assistantId: string
): ChatSession[] {
  return Object.values(state.chats)
    .filter((c) => c.assistantId === assistantId && !c.threadId && hasDraft(c))
    .reverse();
}

/** Opens a blank chat, and reuses one that was never used. */
export function openNewChat(
  state: ChatSessions,
  assistantId: string
): ChatSessions {
  const blank = Object.values(state.chats).find(
    (c) =>
      c.assistantId === assistantId &&
      !c.threadId &&
      c.phase === 'idle' &&
      !c.messages.length &&
      !hasDraft(c)
  );
  if (blank) return openChat(state, blank.id);
  return addChat(
    { ...state, nextId: state.nextId + 1 },
    `new-${state.nextId}`,
    assistantId,
    null
  );
}

/** Picks the chat to show for a companion: one with unfinished work, else the latest. */
export function openLatestChat(
  state: ChatSessions,
  assistantId: string,
  latestThreadId: string | undefined
): ChatSessions {
  const unfinished =
    unsentChats(state, assistantId)[0] ??
    Object.values(state.chats).find(
      (c) => c.assistantId === assistantId && !c.threadId && c.phase !== 'idle'
    );
  if (unfinished) return openChat(state, unfinished.id);
  if (latestThreadId) return openThread(state, assistantId, latestThreadId);
  return openNewChat(state, assistantId);
}

const isSame = (a: ChatMessage, b: ChatMessage) =>
  a.role === b.role && a.createdAt === b.createdAt && a.content === b.content;

export function startSend(
  state: ChatSessions,
  id: string,
  requestId: string,
  message: ChatMessage,
  saved: ChatMessage[]
): ChatSessions {
  return updateChat(state, id, (chat) => {
    const allSaved =
      chat.messages.length > 0 &&
      chat.messages.every((m) => saved.some((s) => isSame(s, m)));
    return {
      phase: 'waiting',
      messages: [...(allSaved ? [] : chat.messages), { ...message, requestId }],
      hasFullHistory: chat.hasFullHistory && !allSaved,
    };
  });
}

/** Shows the reply so far in this request's own bubble. */
export function showReply(
  state: ChatSessions,
  id: string,
  requestId: string,
  reply: ChatMessage,
  phase: 'streaming' | 'saving'
): ChatSessions {
  return updateChat(state, id, (chat) => ({
    phase,
    messages: [
      ...chat.messages.filter(
        (m) => m.requestId !== requestId || m.role === 'user'
      ),
      { ...reply, requestId },
    ],
  }));
}

/** Takes a failed request off the screen and puts its unsent message back in the box. */
export function failSend(
  state: ChatSessions,
  id: string,
  requestId: string,
  unsent: Draft | null
): ChatSessions {
  return updateChat(state, id, (chat) => ({
    phase: 'idle',
    messages: chat.messages.filter((m) => m.requestId !== requestId),
    ...(unsent && {
      text: [unsent.text, chat.text].filter(Boolean).join('\n'),
      images: [...unsent.images, ...chat.images],
    }),
  }));
}

/**
 * The saved conversation in its saved order, plus the local messages the server does not have:
 * each goes before the next local message that is saved, or at the end.
 */
export function visibleMessages(
  saved: ChatMessage[],
  local: ChatMessage[]
): ChatMessage[] {
  const all = [...saved];
  let position = saved.length;
  for (const message of [...local].reverse()) {
    const savedAt = saved.findIndex((s) => isSame(s, message));
    if (savedAt === -1) all.splice(position, 0, message);
    else position = savedAt;
  }
  return all.length === saved.length ? saved : all;
}
