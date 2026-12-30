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

/**
 * An unsaved chat is not in the chat history, so New chat first brings back one that holds an
 * unsent message. A chat that is still sending is never reused.
 */
export function openNewChat(
  state: ChatSessions,
  assistantId: string
): ChatSessions {
  const unsaved = Object.values(state.chats).filter(
    (c) => c.assistantId === assistantId && !c.threadId && c.phase === 'idle'
  );
  const reusable =
    unsaved.findLast((c) => hasDraft(c) && c.id !== state.currentId) ??
    unsaved.find((c) => c.id === state.currentId && !c.messages.length);
  if (reusable) return { ...state, currentId: reusable.id };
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
  const unfinished = Object.values(state.chats).findLast(
    (c) =>
      c.assistantId === assistantId &&
      !c.threadId &&
      (hasDraft(c) || c.phase !== 'idle')
  );
  if (unfinished) return { ...state, currentId: unfinished.id };
  if (latestThreadId) return openThread(state, assistantId, latestThreadId);
  return openNewChat(state, assistantId);
}

export function startSend(
  state: ChatSessions,
  id: string,
  requestId: string,
  message: ChatMessage
): ChatSessions {
  return updateChat(state, id, (chat) => ({
    phase: 'waiting',
    messages: [...chat.messages, { ...message, requestId }],
  }));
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

/** Saved messages plus the local ones the server does not have yet. */
export function visibleMessages(
  saved: ChatMessage[],
  local: ChatMessage[]
): ChatMessage[] {
  const missing = local.filter(
    (m) => !saved.some((s) => s.role === m.role && s.createdAt === m.createdAt)
  );
  if (!missing.length) return saved;
  return [...saved, ...missing].sort((a, b) => a.createdAt - b.createdAt);
}
